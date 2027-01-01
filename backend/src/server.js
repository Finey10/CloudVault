import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import {
  getSettings,
  updateSettings,
  getAllMetadata,
  recordUploadMetadata,
  recordDownloadMetadata,
  deleteFileMetadata,
} from './metadataStore.js';
import { classifyFile, computeAnalytics } from './classification.js';
import { getDemoSampleFiles } from './sampleData.js';
import {
  listBucketObjects,
  uploadObjectToStandard,
  getObjectForDownload,
  deleteObjectFromBucket,
  fetchBucketLifecycleRules,
} from './s3Service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIST_DIR = path.resolve(__dirname, '../../frontend/dist');

const app = express();
const PORT = Number(process.env.PORT) || 5050;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5174';
const ALLOWED_ORIGINS = new Set(
  [FRONTEND_ORIGIN, process.env.RENDER_EXTERNAL_URL].filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / server tools (no Origin header) or configured frontend origins
      if (!origin || ALLOWED_ORIGINS.has(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  })
);
app.use(express.json());

// Store uploaded file temporarily in memory (max 50 MB for safe mini-project usage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
});

async function loadClassifiedFiles() {
  const settings = await getSettings();
  const metadataStore = await getAllMetadata();

  if (settings.demoMode) {
    const demoFiles = getDemoSampleFiles().map((item) => {
      const meta = metadataStore.files[item.key];
      const merged = meta
        ? {
            ...item,
            downloadCount: meta.downloadCount ?? item.downloadCount,
            lastAccessedAt: meta.lastAccessedAt ?? item.lastAccessedAt,
            recentDownloadTimestamps:
              meta.recentDownloadTimestamps?.length
                ? meta.recentDownloadTimestamps
                : item.recentDownloadTimestamps,
          }
        : item;
      return classifyFile(merged, settings);
    });
    return { settings, files: demoFiles, source: 'demo' };
  }

  const s3Objects = await listBucketObjects(settings);
  const files = s3Objects.map((obj) => {
    const meta = metadataStore.files[obj.key] || {};
    const merged = {
      key: obj.key,
      sizeBytes: obj.sizeBytes,
      storageClass: obj.storageClass, // Actual storage class returned by S3
      uploadedAt: obj.uploadedAt,
      lastAccessedAt: meta.lastAccessedAt || obj.uploadedAt,
      downloadCount: meta.downloadCount || 0,
      recentDownloadTimestamps: meta.recentDownloadTimestamps || [],
      contentType: meta.contentType || 'application/octet-stream',
      isDemo: false,
    };
    return classifyFile(merged, settings);
  });

  return { settings, files, source: 'aws-s3' };
}

app.get('/api/health', async (_req, res) => {
  const settings = await getSettings();
  res.json({
    status: 'ok',
    service: 'CloudVault API',
    mode: settings.demoMode ? 'demo' : 'aws-s3',
    region: settings.awsRegion,
    bucketConfigured: Boolean(settings.s3BucketName),
  });
});

// 1. Upload file to S3 Standard
app.post('/api/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select a file to upload.' });
    }
    const settings = await getSettings();
    if (settings.demoMode) {
      return res.status(400).json({
        error:
          'Demonstration Mode is active. Turn off Demonstration Mode in Settings to upload files directly to your AWS S3 bucket.',
      });
    }

    const uploaded = await uploadObjectToStandard(settings, {
      originalName: req.file.originalname,
      buffer: req.file.buffer,
      contentType: req.file.mimetype,
    });

    const meta = await recordUploadMetadata(uploaded.key, {
      contentType: req.file.mimetype,
      sizeBytes: req.file.size,
      uploadedAt: new Date().toISOString(),
    });

    return res.status(201).json({
      message: 'File uploaded to Amazon S3 Standard successfully.',
      file: {
        key: uploaded.key,
        storageClass: uploaded.storageClass,
        sizeBytes: req.file.size,
        uploadedAt: meta.uploadedAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// 2. List files from configured S3 bucket + enrichment
app.get('/api/files', async (_req, res, next) => {
  try {
    const { settings, files, source } = await loadClassifiedFiles();
    res.json({
      source,
      bucketName: settings.s3BucketName,
      region: settings.awsRegion,
      files,
    });
  } catch (err) {
    next(err);
  }
});

// 3. Download file & track access count
app.get('/api/download/:key(*)', async (req, res, next) => {
  try {
    const rawKey = decodeURIComponent(req.params.key || '');
    const settings = await getSettings();

    if (settings.demoMode) {
      const demoFile = getDemoSampleFiles().find((f) => f.key === rawKey);
      if (!demoFile) {
        return res.status(404).json({ error: 'Sample file not found.' });
      }
      if (demoFile.storageClass === 'GLACIER') {
        return res.status(409).json({
          code: 'GLACIER_RESTORE_REQUIRED',
          error:
            'This sample file is in S3 Glacier Flexible Retrieval. In AWS S3, Glacier objects must be restored (temporary copy initiated via RestoreObject) before downloading.',
        });
      }
      await recordDownloadMetadata(rawKey);
      const fileName = rawKey.split('/').pop();
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.send(
        `CloudVault Demonstration Sample File\nKey: ${rawKey}\nStorage Class: ${demoFile.storageClass}\nNote: Switch off Demonstration Mode to download real S3 objects.`
      );
    }

    const s3Object = await getObjectForDownload(settings, rawKey);
    await recordDownloadMetadata(s3Object.key);

    const fileName = s3Object.key.split('/').pop();
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Type', s3Object.contentType || 'application/octet-stream');
    if (s3Object.contentLength) {
      res.setHeader('Content-Length', s3Object.contentLength);
    }

    s3Object.body.pipe(res);
  } catch (err) {
    next(err);
  }
});

// 4. Delete file from S3 bucket
app.delete('/api/files/:key(*)', async (req, res, next) => {
  try {
    const rawKey = decodeURIComponent(req.params.key || '');
    const settings = await getSettings();

    if (settings.demoMode) {
      return res.status(400).json({
        error:
          'Demonstration Mode is read-only for sample files. Disable Demonstration Mode in Settings to delete real S3 objects.',
      });
    }

    const result = await deleteObjectFromBucket(settings, rawKey);
    await deleteFileMetadata(result.deletedKey);
    res.json({
      message: `Deleted "${result.deletedKey}" from S3 bucket.`,
      deletedKey: result.deletedKey,
    });
  } catch (err) {
    next(err);
  }
});

// 5. Analytics & cost estimates
app.get('/api/analytics', async (_req, res, next) => {
  try {
    const { settings, files, source } = await loadClassifiedFiles();
    const analytics = computeAnalytics(files, settings);
    const lifecycle = settings.demoMode
      ? {
          configured: true,
          rules: [
            {
              ID: 'CloudVault-Standard-To-Glacier-90d',
              Status: 'Enabled',
              Filter: { Prefix: settings.s3Prefix || '' },
              Transitions: [
                {
                  Days: settings.archivingAgeThresholdDays,
                  StorageClass: 'GLACIER',
                },
              ],
            },
          ],
          note: 'Sample lifecycle view (Demonstration Mode).',
        }
      : await fetchBucketLifecycleRules(settings);

    res.json({
      source,
      bucketName: settings.s3BucketName,
      region: settings.awsRegion,
      settings,
      lifecycle,
      ...analytics,
    });
  } catch (err) {
    next(err);
  }
});

// 6. Get & update settings
app.get('/api/settings', async (_req, res, next) => {
  try {
    const settings = await getSettings();
    res.json(settings);
  } catch (err) {
    next(err);
  }
});

app.put('/api/settings', async (req, res, next) => {
  try {
    const allowedKeys = [
      'awsRegion',
      's3BucketName',
      's3Prefix',
      'archivingAgeThresholdDays',
      'inactiveDaysThreshold',
      'frequentAccessThreshold',
      'frequentAccessWindowDays',
      'estimatedStandardPricePerGb',
      'estimatedGlacierPricePerGb',
      'demoMode',
    ];
    const patch = {};
    for (const key of allowedKeys) {
      if (req.body[key] !== undefined) {
        patch[key] = req.body[key];
      }
    }
    const updated = await updateSettings(patch);
    res.json({
      message: 'Settings saved successfully.',
      settings: updated,
    });
  } catch (err) {
    next(err);
  }
});

// Serve built React frontend in production (e.g. Render single Web Service)
if (fs.existsSync(path.join(FRONTEND_DIST_DIR, 'index.html'))) {
  app.use(express.static(FRONTEND_DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    return res.sendFile(path.join(FRONTEND_DIST_DIR, 'index.html'));
  });
}

// Centralized error handler
app.use((err, _req, res, _next) => {
  const status = err.statusCode || err.$metadata?.httpStatusCode || 500;
  let message = err.message || 'Internal server error';

  if (err.name === 'CredentialsProviderError' || message.includes('Could not load credentials')) {
    message =
      'AWS credentials were not found. Run `aws configure` on this machine (or enable Demonstration Mode in Settings to preview sample data).';
  } else if (err.name === 'NoSuchBucket') {
    message = 'Configured S3 bucket does not exist or is in another account/region.';
  } else if (err.name === 'AccessDenied') {
    message = 'AWS IAM permissions denied this S3 operation. Check your IAM policy in AWS_SETUP.md.';
  }

  res.status(status).json({
    error: message,
    code: err.code || err.name || 'SERVER_ERROR',
  });
});

app.listen(PORT, () => {
  console.log(`CloudVault backend listening on http://localhost:${PORT}`);
});

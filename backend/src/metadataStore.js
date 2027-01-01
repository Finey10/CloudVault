import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const METADATA_PATH = path.join(DATA_DIR, 'metadata.json');
const SETTINGS_PATH = path.join(DATA_DIR, 'settings.json');

const DEFAULT_SETTINGS = {
  awsRegion: process.env.AWS_REGION || 'ap-south-1',
  s3BucketName: process.env.S3_BUCKET_NAME || '',
  s3Prefix: process.env.S3_UPLOAD_PREFIX ?? 'uploads/',
  archivingAgeThresholdDays: Number(process.env.ARCHIVING_AGE_THRESHOLD_DAYS) || 90,
  inactiveDaysThreshold: Number(process.env.INACTIVE_DAYS_THRESHOLD) || 30,
  frequentAccessThreshold: Number(process.env.FREQUENT_ACCESS_THRESHOLD) || 3,
  frequentAccessWindowDays: 14,
  estimatedStandardPricePerGb: Number(process.env.ESTIMATED_STANDARD_PRICE_PER_GB) || 0.025,
  estimatedGlacierPricePerGb: Number(process.env.ESTIMATED_GLACIER_PRICE_PER_GB) || 0.0045,
  demoMode: false,
};

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readJsonFile(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return fallback;
    }
    throw err;
  }
}

async function writeJsonFile(filePath, data) {
  await ensureDataDir();
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export async function getSettings() {
  const saved = await readJsonFile(SETTINGS_PATH, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
  };
}

export async function updateSettings(patch) {
  const current = await getSettings();
  const next = {
    ...current,
    ...patch,
  };

  // Sanitize numeric values
  next.archivingAgeThresholdDays = Math.max(1, Math.min(3650, Number(next.archivingAgeThresholdDays) || 90));
  next.inactiveDaysThreshold = Math.max(1, Math.min(3650, Number(next.inactiveDaysThreshold) || 30));
  next.frequentAccessThreshold = Math.max(1, Math.min(1000, Number(next.frequentAccessThreshold) || 3));
  next.frequentAccessWindowDays = Math.max(1, Math.min(365, Number(next.frequentAccessWindowDays) || 14));
  next.estimatedStandardPricePerGb = Math.max(0, Number(next.estimatedStandardPricePerGb) || 0);
  next.estimatedGlacierPricePerGb = Math.max(0, Number(next.estimatedGlacierPricePerGb) || 0);
  next.awsRegion = String(next.awsRegion || 'ap-south-1').trim();
  next.s3BucketName = String(next.s3BucketName || '').trim();
  next.s3Prefix = String(next.s3Prefix ?? '').replace(/^\/+/, '');
  next.demoMode = Boolean(next.demoMode);

  await writeJsonFile(SETTINGS_PATH, next);
  return next;
}

export async function getAllMetadata() {
  return readJsonFile(METADATA_PATH, { files: {} });
}

export async function recordUploadMetadata(key, { contentType, sizeBytes, uploadedAt }) {
  const store = await getAllMetadata();
  const now = uploadedAt || new Date().toISOString();
  store.files[key] = {
    key,
    contentType: contentType || 'application/octet-stream',
    sizeBytes: Number(sizeBytes) || 0,
    uploadedAt: now,
    lastAccessedAt: now,
    downloadCount: 0,
    recentDownloadTimestamps: [],
  };
  await writeJsonFile(METADATA_PATH, store);
  return store.files[key];
}

export async function recordDownloadMetadata(key) {
  const store = await getAllMetadata();
  const now = new Date().toISOString();
  const existing = store.files[key] || {
    key,
    contentType: 'application/octet-stream',
    uploadedAt: now,
    downloadCount: 0,
    recentDownloadTimestamps: [],
  };

  // Keep download timestamps from the last 90 days to keep metadata file small
  const cutoffMs = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const recent = (existing.recentDownloadTimestamps || []).filter(
    (ts) => new Date(ts).getTime() >= cutoffMs
  );
  recent.push(now);

  store.files[key] = {
    ...existing,
    lastAccessedAt: now,
    downloadCount: (existing.downloadCount || 0) + 1,
    recentDownloadTimestamps: recent,
  };

  await writeJsonFile(METADATA_PATH, store);
  return store.files[key];
}

export async function deleteFileMetadata(key) {
  const store = await getAllMetadata();
  if (store.files[key]) {
    delete store.files[key];
    await writeJsonFile(METADATA_PATH, store);
  }
}

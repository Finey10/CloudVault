import {
  S3Client,
  ListObjectsV2Command,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  GetBucketLifecycleConfigurationCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

/**
 * Creates an S3Client using the standard AWS SDK v3 default credential provider chain
 * (e.g., ~/.aws/credentials from `aws configure`, environment variables, SSO, or IAM role).
 * Never stores or exposes AWS secret keys in frontend code.
 */
export function createS3Client(region) {
  return new S3Client({
    region: region || 'ap-south-1',
  });
}

export function assertBucketConfigured(settings) {
  if (!settings.s3BucketName) {
    const err = new Error(
      'S3 bucket name is not configured. Set S3_BUCKET_NAME in .env or configure it on the Settings page.'
    );
    err.statusCode = 400;
    throw err;
  }
}

export function sanitizeFileName(originalName) {
  const base = String(originalName || 'file')
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    .trim();
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    const err = new Error('Invalid file name.');
    err.statusCode = 400;
    throw err;
  }
  return cleaned;
}

export function buildObjectKey(originalName, prefix = '') {
  const cleanName = sanitizeFileName(originalName);
  const cleanPrefix = String(prefix || '').replace(/^\/+/, '');
  if (!cleanPrefix) return cleanName;
  const normalizedPrefix = cleanPrefix.endsWith('/') ? cleanPrefix : `${cleanPrefix}/`;
  return `${normalizedPrefix}${cleanName}`;
}

/**
 * Validates that an object key is safe and scoped inside the configured prefix (if any).
 */
export function validateObjectKey(key, settings) {
  const normalized = String(key || '').replace(/^\/+/, '');
  if (!normalized || normalized.includes('..') || normalized.includes('\\')) {
    const err = new Error('Invalid S3 object key.');
    err.statusCode = 400;
    throw err;
  }
  const cleanPrefix = String(settings.s3Prefix || '').replace(/^\/+/, '');
  if (cleanPrefix && !normalized.startsWith(cleanPrefix)) {
    const err = new Error(`Access denied: object key must reside under configured prefix "${cleanPrefix}".`);
    err.statusCode = 403;
    throw err;
  }
  return normalized;
}

export async function listBucketObjects(settings) {
  assertBucketConfigured(settings);
  const client = createS3Client(settings.awsRegion);
  const prefix = String(settings.s3Prefix || '').replace(/^\/+/, '');

  const objects = [];
  let continuationToken;

  do {
    const cmd = new ListObjectsV2Command({
      Bucket: settings.s3BucketName,
      Prefix: prefix || undefined,
      ContinuationToken: continuationToken,
    });
    const res = await client.send(cmd);
    for (const item of res.Contents || []) {
      // Skip folder placeholder keys ending with '/'
      if (item.Key && !item.Key.endsWith('/')) {
        objects.push({
          key: item.Key,
          sizeBytes: item.Size || 0,
          // S3 omits StorageClass when STANDARD in some responses; default accurately to STANDARD
          storageClass: item.StorageClass || 'STANDARD',
          uploadedAt: item.LastModified ? item.LastModified.toISOString() : new Date().toISOString(),
        });
      }
    }
    continuationToken = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (continuationToken);

  return objects;
}

export async function uploadObjectToStandard(settings, { originalName, buffer, contentType }) {
  assertBucketConfigured(settings);
  const client = createS3Client(settings.awsRegion);
  const key = buildObjectKey(originalName, settings.s3Prefix);

  const cmd = new PutObjectCommand({
    Bucket: settings.s3BucketName,
    Key: key,
    Body: buffer,
    ContentType: contentType || 'application/octet-stream',
    StorageClass: 'STANDARD',
    ServerSideEncryption: 'AES256',
    Metadata: {
      'managed-by': 'cloudvault',
    },
  });

  await client.send(cmd);
  return { key, storageClass: 'STANDARD' };
}

/**
 * Verifies object existence and bucket ownership using HeadObject before download/delete.
 */
export async function verifyObjectInBucket(settings, rawKey) {
  assertBucketConfigured(settings);
  const key = validateObjectKey(rawKey, settings);
  const client = createS3Client(settings.awsRegion);

  try {
    const head = await client.send(
      new HeadObjectCommand({
        Bucket: settings.s3BucketName,
        Key: key,
      })
    );
    return {
      key,
      storageClass: head.StorageClass || 'STANDARD',
      contentType: head.ContentType || 'application/octet-stream',
      contentLength: head.ContentLength || 0,
      restoreStatus: head.Restore || null,
      lastModified: head.LastModified ? head.LastModified.toISOString() : null,
    };
  } catch (err) {
    if (err.name === 'NotFound' || err.$metadata?.httpStatusCode === 404) {
      const notFound = new Error(`Object "${key}" was not found in bucket "${settings.s3BucketName}".`);
      notFound.statusCode = 404;
      throw notFound;
    }
    throw err;
  }
}

export async function getObjectForDownload(settings, rawKey) {
  const meta = await verifyObjectInBucket(settings, rawKey);

  // Check if object is in Glacier and not yet restored
  const isArchived = meta.storageClass === 'GLACIER' || meta.storageClass === 'DEEP_ARCHIVE';
  const isRestored = meta.restoreStatus && meta.restoreStatus.includes('ongoing-request="false"');

  if (isArchived && !isRestored) {
    const err = new Error(
      `Object "${meta.key}" is currently stored in ${meta.storageClass} and cannot be downloaded directly until a Glacier restore is initiated and completed in AWS S3.`
    );
    err.statusCode = 409;
    err.code = 'GLACIER_RESTORE_REQUIRED';
    throw err;
  }

  const client = createS3Client(settings.awsRegion);
  const res = await client.send(
    new GetObjectCommand({
      Bucket: settings.s3BucketName,
      Key: meta.key,
    })
  );

  return {
    key: meta.key,
    body: res.Body,
    contentType: res.ContentType || meta.contentType,
    contentLength: res.ContentLength ?? meta.contentLength,
  };
}

export async function generatePresignedDownloadUrl(settings, rawKey, expiresInSeconds = 60) {
  const meta = await verifyObjectInBucket(settings, rawKey);
  const client = createS3Client(settings.awsRegion);
  const cmd = new GetObjectCommand({
    Bucket: settings.s3BucketName,
    Key: meta.key,
    ResponseContentDisposition: `attachment; filename="${meta.key.split('/').pop()}"`,
  });
  return getSignedUrl(client, cmd, { expiresIn: expiresInSeconds });
}

export async function deleteObjectFromBucket(settings, rawKey) {
  const meta = await verifyObjectInBucket(settings, rawKey);
  const client = createS3Client(settings.awsRegion);

  await client.send(
    new DeleteObjectCommand({
      Bucket: settings.s3BucketName,
      Key: meta.key,
    })
  );

  return { deletedKey: meta.key };
}

export async function fetchBucketLifecycleRules(settings) {
  if (!settings.s3BucketName) {
    return { configured: false, rules: [], note: 'Bucket not configured yet.' };
  }
  const client = createS3Client(settings.awsRegion);
  try {
    const res = await client.send(
      new GetBucketLifecycleConfigurationCommand({
        Bucket: settings.s3BucketName,
      })
    );
    return {
      configured: true,
      rules: res.Rules || [],
    };
  } catch (err) {
    if (err.name === 'NoSuchLifecycleConfiguration' || err.$metadata?.httpStatusCode === 404) {
      return {
        configured: false,
        rules: [],
        note: 'No S3 Lifecycle configuration found on this bucket yet. Follow AWS_SETUP.md or apply lifecycle.json.',
      };
    }
    return {
      configured: false,
      rules: [],
      error: err.message,
    };
  }
}

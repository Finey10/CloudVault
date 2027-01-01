import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyFile, computeAnalytics } from '../src/classification.js';

const BASE_SETTINGS = {
  archivingAgeThresholdDays: 90,
  inactiveDaysThreshold: 30,
  frequentAccessThreshold: 3,
  frequentAccessWindowDays: 14,
  estimatedStandardPricePerGb: 0.025,
  estimatedGlacierPricePerGb: 0.0045,
};

test('classifies recently downloaded file as Frequently Accessed', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  const file = {
    key: 'uploads/notes.pdf',
    sizeBytes: 1024 * 1024 * 10,
    storageClass: 'STANDARD',
    uploadedAt: '2026-12-20T00:00:00Z',
    lastAccessedAt: '2026-12-31T00:00:00Z',
    downloadCount: 4,
    recentDownloadTimestamps: [
      '2026-12-28T00:00:00Z',
      '2026-12-29T00:00:00Z',
      '2026-12-30T00:00:00Z',
      '2026-12-31T00:00:00Z',
    ],
  };

  const result = classifyFile(file, BASE_SETTINGS, now);
  assert.equal(result.classification, 'Frequently Accessed');
  assert.equal(result.isFrequentlyAccessed, true);
  assert.equal(result.targetStorageClass, 'STANDARD');
});

test('classifies old standard object >= 90 days as Archive Eligible', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  const file = {
    key: 'uploads/backup.zip',
    sizeBytes: 2 * 1024 ** 3, // 2 GB
    storageClass: 'STANDARD',
    uploadedAt: '2026-09-01T00:00:00Z', // 122 days old
    lastAccessedAt: '2026-09-05T00:00:00Z',
    downloadCount: 0,
    recentDownloadTimestamps: [],
  };

  const result = classifyFile(file, BASE_SETTINGS, now);
  assert.equal(result.classification, 'Archive Eligible');
  assert.equal(result.isArchiveEligible, true);
  assert.equal(result.lifecycleEligibleBySize, true);
  assert.equal(result.targetStorageClass, 'GLACIER');
});

test('flags objects under 128 KB as not lifecycle-size-eligible', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  const file = {
    key: 'uploads/tiny.txt',
    sizeBytes: 1024, // 1 KB
    storageClass: 'STANDARD',
    uploadedAt: '2026-09-01T00:00:00Z',
    lastAccessedAt: '2026-09-01T00:00:00Z',
    downloadCount: 0,
    recentDownloadTimestamps: [],
  };

  const result = classifyFile(file, BASE_SETTINGS, now);
  assert.equal(result.isArchiveEligible, true);
  assert.equal(result.lifecycleEligibleBySize, false);
});

test('computes estimated savings for Glacier objects vs Standard baseline', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  const glacierFile = classifyFile(
    {
      key: 'uploads/archive.tar.gz',
      sizeBytes: 100 * 1024 ** 3, // 100 GB
      storageClass: 'GLACIER',
      uploadedAt: '2026-05-01T00:00:00Z',
      lastAccessedAt: '2026-05-01T00:00:00Z',
      downloadCount: 0,
      recentDownloadTimestamps: [],
    },
    BASE_SETTINGS,
    now
  );

  const analytics = computeAnalytics([glacierFile], BASE_SETTINGS);
  assert.equal(analytics.summary.glacierFilesCount, 1);
  assert.equal(analytics.summary.standardBaselineCostUsd, 2.5);
  assert.equal(analytics.summary.estimatedMonthlyCostUsd, 0.45);
  assert.equal(analytics.summary.estimatedMonthlySavingsUsd, 2.05);
});

const BYTES_PER_GB = 1024 ** 3;
// AWS S3 skips Lifecycle transitions to Glacier/IA for very small objects (< 128 KB) by default
export const MIN_S3_LIFECYCLE_ELIGIBLE_BYTES = 128 * 1024;

export function inferFileType(key, contentType) {
  if (contentType && contentType !== 'application/octet-stream') {
    const sub = contentType.split('/')[1];
    if (sub) return sub.toUpperCase().slice(0, 12);
  }
  const parts = String(key).split('.');
  if (parts.length > 1) {
    return parts.pop().toUpperCase().slice(0, 10);
  }
  return 'FILE';
}

export function daysBetween(isoDate, nowMs = Date.now()) {
  if (!isoDate) return 0;
  const time = new Date(isoDate).getTime();
  if (Number.isNaN(time)) return 0;
  return Math.max(0, Math.floor((nowMs - time) / (1000 * 60 * 60 * 24)));
}

/**
 * Simple, transparent rule-based classification:
 * 1. Frequently Accessed: downloaded >= frequentAccessThreshold times within frequentAccessWindowDays
 * 2. Archive Eligible: age >= archivingAgeThresholdDays (when still in STANDARD)
 * 3. Inactive: not accessed for >= inactiveDaysThreshold days
 * 4. Active: recently uploaded or accessed
 */
export function classifyFile(file, settings, nowMs = Date.now()) {
  const uploadAgeDays = daysBetween(file.uploadedAt, nowMs);
  const lastAccessAgeDays = daysBetween(file.lastAccessedAt || file.uploadedAt, nowMs);
  const windowMs = (settings.frequentAccessWindowDays || 14) * 24 * 60 * 60 * 1000;

  const recentDownloads = (file.recentDownloadTimestamps || []).filter(
    (ts) => nowMs - new Date(ts).getTime() <= windowMs
  ).length;

  const effectiveRecentDownloads =
    recentDownloads > 0
      ? recentDownloads
      : lastAccessAgeDays <= (settings.frequentAccessWindowDays || 14)
        ? Number(file.downloadCount || 0)
        : 0;

  const isFrequentlyAccessed =
    effectiveRecentDownloads >= (settings.frequentAccessThreshold || 3);

  const isArchiveEligible =
    file.storageClass === 'STANDARD' &&
    uploadAgeDays >= (settings.archivingAgeThresholdDays || 90);

  const isInactive =
    lastAccessAgeDays >= (settings.inactiveDaysThreshold || 30);

  let classification = 'Active';
  let classificationReason = 'Recently uploaded or accessed.';

  if (isFrequentlyAccessed) {
    classification = 'Frequently Accessed';
    classificationReason = `Downloaded ${effectiveRecentDownloads} time(s) in the last ${settings.frequentAccessWindowDays || 14} days.`;
  } else if (isArchiveEligible) {
    classification = 'Archive Eligible';
    classificationReason = `File is ${uploadAgeDays} days old (>= ${settings.archivingAgeThresholdDays}d lifecycle threshold) and still in S3 Standard.`;
  } else if (isInactive) {
    classification = 'Inactive';
    classificationReason = `Not accessed for ${lastAccessAgeDays} days (>= ${settings.inactiveDaysThreshold}d inactive threshold).`;
  } else if (file.storageClass === 'GLACIER' || file.storageClass === 'DEEP_ARCHIVE') {
    classification = 'Archived';
    classificationReason = `Transitioned to ${file.storageClass} via S3 Lifecycle policy.`;
  }

  const sizeGb = (file.sizeBytes || 0) / BYTES_PER_GB;
  const stdRate = Number(settings.estimatedStandardPricePerGb ?? 0.025);
  const glacierRate = Number(settings.estimatedGlacierPricePerGb ?? 0.0045);

  const isGlacier = file.storageClass === 'GLACIER' || file.storageClass === 'DEEP_ARCHIVE';
  const estimatedMonthlyCostUsd = sizeGb * (isGlacier ? glacierRate : stdRate);
  const standardEquivalentCostUsd = sizeGb * stdRate;
  const estimatedMonthlySavingsUsd = Math.max(0, standardEquivalentCostUsd - estimatedMonthlyCostUsd);

  const lifecycleEligibleBySize = (file.sizeBytes || 0) >= MIN_S3_LIFECYCLE_ELIGIBLE_BYTES;

  return {
    ...file,
    fileName: file.key.split('/').pop() || file.key,
    fileType: inferFileType(file.key, file.contentType),
    ageDays: uploadAgeDays,
    daysSinceLastAccess: lastAccessAgeDays,
    recentDownloads: effectiveRecentDownloads,
    classification,
    classificationReason,
    isFrequentlyAccessed,
    isInactive,
    isArchiveEligible,
    lifecycleEligibleBySize,
    targetStorageClass:
      file.storageClass === 'GLACIER'
        ? 'GLACIER'
        : isFrequentlyAccessed
          ? 'STANDARD'
          : 'GLACIER',
    estimatedMonthlyCostUsd: Number(estimatedMonthlyCostUsd.toFixed(6)),
    standardEquivalentCostUsd: Number(standardEquivalentCostUsd.toFixed(6)),
    estimatedMonthlySavingsUsd: Number(estimatedMonthlySavingsUsd.toFixed(6)),
  };
}

export function computeAnalytics(classifiedFiles, settings) {
  let totalSizeBytes = 0;
  let standardSizeBytes = 0;
  let glacierSizeBytes = 0;
  let otherSizeBytes = 0;

  let standardFilesCount = 0;
  let glacierFilesCount = 0;
  let activeFilesCount = 0;
  let frequentlyAccessedCount = 0;
  let inactiveFilesCount = 0;
  let archiveEligibleCount = 0;

  let estimatedMonthlyCostUsd = 0;
  let standardBaselineCostUsd = 0;
  let potentialAdditionalSavingsUsd = 0;

  const stdRate = Number(settings.estimatedStandardPricePerGb ?? 0.025);
  const glacierRate = Number(settings.estimatedGlacierPricePerGb ?? 0.0045);

  for (const file of classifiedFiles) {
    const size = Number(file.sizeBytes || 0);
    totalSizeBytes += size;
    estimatedMonthlyCostUsd += file.estimatedMonthlyCostUsd || 0;
    standardBaselineCostUsd += file.standardEquivalentCostUsd || 0;

    if (file.storageClass === 'GLACIER' || file.storageClass === 'DEEP_ARCHIVE') {
      glacierSizeBytes += size;
      glacierFilesCount += 1;
    } else if (file.storageClass === 'STANDARD') {
      standardSizeBytes += size;
      standardFilesCount += 1;
    } else {
      otherSizeBytes += size;
    }

    if (file.classification === 'Active') activeFilesCount += 1;
    if (file.isFrequentlyAccessed) frequentlyAccessedCount += 1;
    if (file.isInactive) inactiveFilesCount += 1;
    if (file.isArchiveEligible) {
      archiveEligibleCount += 1;
      if (file.lifecycleEligibleBySize) {
        const sizeGb = size / BYTES_PER_GB;
        potentialAdditionalSavingsUsd += Math.max(0, sizeGb * (stdRate - glacierRate));
      }
    }
  }

  const estimatedMonthlySavingsUsd = Math.max(0, standardBaselineCostUsd - estimatedMonthlyCostUsd);

  const storageDistribution = [
    { name: 'S3 Standard', value: Number((standardSizeBytes / BYTES_PER_GB).toFixed(4)), bytes: standardSizeBytes, count: standardFilesCount, color: '#1d4ed8' },
    { name: 'S3 Glacier Flexible', value: Number((glacierSizeBytes / BYTES_PER_GB).toFixed(4)), bytes: glacierSizeBytes, count: glacierFilesCount, color: '#0ea5e9' },
  ];
  if (otherSizeBytes > 0) {
    storageDistribution.push({
      name: 'Other S3 Classes',
      value: Number((otherSizeBytes / BYTES_PER_GB).toFixed(4)),
      bytes: otherSizeBytes,
      count: classifiedFiles.length - standardFilesCount - glacierFilesCount,
      color: '#64748b',
    });
  }

  const standardVsGlacier = [
    {
      tier: 'S3 Standard',
      files: standardFilesCount,
      bytes: standardSizeBytes,
      sizeMb: Number((standardSizeBytes / (1024 ** 2)).toFixed(3)),
      sizeGb: Number((standardSizeBytes / BYTES_PER_GB).toFixed(6)),
      estimatedCostUsd: Number(((standardSizeBytes / BYTES_PER_GB) * stdRate).toFixed(6)),
    },
    {
      tier: 'S3 Glacier Flexible',
      files: glacierFilesCount,
      bytes: glacierSizeBytes,
      sizeMb: Number((glacierSizeBytes / (1024 ** 2)).toFixed(3)),
      sizeGb: Number((glacierSizeBytes / BYTES_PER_GB).toFixed(6)),
      estimatedCostUsd: Number(((glacierSizeBytes / BYTES_PER_GB) * glacierRate).toFixed(6)),
    },
  ];

  const projectedAfterLifecycleCost = Math.max(
    0,
    estimatedMonthlyCostUsd - potentialAdditionalSavingsUsd
  );

  const costComparison = [
    {
      scenario: 'All in Standard',
      monthlyCostUsd: Number(standardBaselineCostUsd.toFixed(6)),
    },
    {
      scenario: 'Current S3 Mix',
      monthlyCostUsd: Number(estimatedMonthlyCostUsd.toFixed(6)),
    },
    {
      scenario: 'After Lifecycle',
      monthlyCostUsd: Number(projectedAfterLifecycleCost.toFixed(6)),
    },
  ];

  const topAccessedFiles = [...classifiedFiles]
    .sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0))
    .slice(0, 6)
    .map((f) => ({
      name: f.fileName.length > 18 ? `${f.fileName.slice(0, 15)}...` : f.fileName,
      fullName: f.fileName,
      downloads: f.downloadCount || 0,
      storageClass: f.storageClass,
    }));

  return {
    summary: {
      totalFiles: classifiedFiles.length,
      totalSizeBytes,
      standardSizeBytes,
      glacierSizeBytes,
      otherSizeBytes,
      standardFilesCount,
      glacierFilesCount,
      activeFilesCount,
      frequentlyAccessedCount,
      inactiveFilesCount,
      archiveEligibleCount,
      estimatedMonthlyCostUsd: Number(estimatedMonthlyCostUsd.toFixed(4)),
      standardBaselineCostUsd: Number(standardBaselineCostUsd.toFixed(4)),
      estimatedMonthlySavingsUsd: Number(estimatedMonthlySavingsUsd.toFixed(4)),
      potentialAdditionalSavingsUsd: Number(potentialAdditionalSavingsUsd.toFixed(4)),
      savingsPercent:
        standardBaselineCostUsd > 0
          ? Number(((estimatedMonthlySavingsUsd / standardBaselineCostUsd) * 100).toFixed(1))
          : 0,
    },
    charts: {
      storageDistribution,
      standardVsGlacier,
      costComparison,
      topAccessedFiles,
    },
  };
}

/**
 * Clearly labelled sample data for Demonstration Mode ONLY.
 * Real AWS mode never fakes S3 storage classes or lifecycle transitions.
 */
export function getDemoSampleFiles() {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  return [
    {
      key: 'uploads/lecture-notes-cloud-computing.pdf',
      sizeBytes: 48 * 1024 * 1024, // 48 MB
      storageClass: 'STANDARD',
      uploadedAt: new Date(now - 5 * dayMs).toISOString(),
      lastAccessedAt: new Date(now - 1 * dayMs).toISOString(),
      downloadCount: 7,
      recentDownloadTimestamps: [
        new Date(now - 4 * dayMs).toISOString(),
        new Date(now - 3 * dayMs).toISOString(),
        new Date(now - 2 * dayMs).toISOString(),
        new Date(now - 1 * dayMs).toISOString(),
      ],
      contentType: 'application/pdf',
      isDemo: true,
    },
    {
      key: 'uploads/project-architecture-diagram.png',
      sizeBytes: 12 * 1024 * 1024, // 12 MB
      storageClass: 'STANDARD',
      uploadedAt: new Date(now - 10 * dayMs).toISOString(),
      lastAccessedAt: new Date(now - 2 * dayMs).toISOString(),
      downloadCount: 2,
      recentDownloadTimestamps: [new Date(now - 2 * dayMs).toISOString()],
      contentType: 'image/png',
      isDemo: true,
    },
    {
      key: 'uploads/dataset-raw-logs-q3.csv',
      sizeBytes: 18.5 * 1024 ** 3, // 18.5 GB
      storageClass: 'STANDARD',
      uploadedAt: new Date(now - 45 * dayMs).toISOString(),
      lastAccessedAt: new Date(now - 38 * dayMs).toISOString(),
      downloadCount: 1,
      recentDownloadTimestamps: [],
      contentType: 'text/csv',
      isDemo: true,
    },
    {
      key: 'uploads/legacy-backup-2026-09.zip',
      sizeBytes: 34.2 * 1024 ** 3, // 34.2 GB
      storageClass: 'STANDARD',
      uploadedAt: new Date(now - 102 * dayMs).toISOString(),
      lastAccessedAt: new Date(now - 95 * dayMs).toISOString(),
      downloadCount: 0,
      recentDownloadTimestamps: [],
      contentType: 'application/zip',
      isDemo: true,
    },
    {
      key: 'uploads/compliance-archive-2025.tar.gz',
      sizeBytes: 62.0 * 1024 ** 3, // 62.0 GB
      storageClass: 'GLACIER',
      uploadedAt: new Date(now - 210 * dayMs).toISOString(),
      lastAccessedAt: new Date(now - 200 * dayMs).toISOString(),
      downloadCount: 1,
      recentDownloadTimestamps: [],
      contentType: 'application/gzip',
      isDemo: true,
    },
    {
      key: 'uploads/sensor-telemetry-2025-h1.parquet',
      sizeBytes: 45.0 * 1024 ** 3, // 45.0 GB
      storageClass: 'GLACIER',
      uploadedAt: new Date(now - 145 * dayMs).toISOString(),
      lastAccessedAt: new Date(now - 140 * dayMs).toISOString(),
      downloadCount: 0,
      recentDownloadTimestamps: [],
      contentType: 'application/octet-stream',
      isDemo: true,
    },
  ];
}

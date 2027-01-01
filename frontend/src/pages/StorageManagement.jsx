import { StorageClassBadge } from '../components/StorageBadge';
import LifecycleNotice from '../components/LifecycleNotice';
import { formatBytes } from '../utils/format';

function FileGroupCard({ index, title, description, files, emptyText, accentColor }) {
  return (
    <div className="tech-panel p-5 flex flex-col">
      <div className="pb-4 border-b border-zinc-800">
        <div className="flex items-center justify-between">
          <span className="tech-label">Group // {index}</span>
          <span
            className={`font-mono text-xs font-semibold px-2 py-0.5 border border-zinc-700 ${accentColor}`}
          >
            {files.length}
          </span>
        </div>
        <h3 className="font-display text-base font-bold text-white uppercase mt-1">{title}</h3>
        <p className="text-xs text-zinc-400 mt-1">{description}</p>
      </div>

      {files.length === 0 ? (
        <div className="my-4 py-8 text-center font-mono text-xs text-zinc-500 border border-dashed border-zinc-800 bg-[#08090c]">
          {emptyText}
        </div>
      ) : (
        <div className="mt-4 space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {files.map((file) => (
            <div
              key={file.key}
              className="p-3.5 border border-zinc-800 bg-[#08090c] hover:border-zinc-600 transition"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs font-semibold text-white truncate">
                  {file.fileName}
                </p>
                <StorageClassBadge storageClass={file.storageClass} />
              </div>
              <p className="text-xs text-zinc-400 mt-1.5">{file.classificationReason}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-zinc-900 font-mono text-[10px] text-zinc-500">
                <span>
                  {formatBytes(file.sizeBytes)} · AGE: {file.ageDays}D · DL: {file.downloadCount}
                </span>
                <span className="text-zinc-200">TARGET: {file.targetStorageClass}</span>
              </div>
              {!file.lifecycleEligibleBySize && file.isArchiveEligible && (
                <p className="font-mono text-[10px] text-amber-400 mt-1.5">
                  NOTE: &lt; 128 KB OBJECT EXCLUDED BY S3 LIFECYCLE SIZE FILTER.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function StorageManagement({ files, analytics, settings }) {
  const frequentlyAccessed = files.filter((f) => f.isFrequentlyAccessed);
  const inactiveFiles = files.filter((f) => f.isInactive && !f.isArchiveEligible);
  const archiveEligible = files.filter((f) => f.isArchiveEligible);
  const lifecycle = analytics?.lifecycle;

  return (
    <div className="space-y-6">
      <LifecycleNotice archivingDays={settings?.archivingAgeThresholdDays || 90} />

      <div className="tech-panel p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-zinc-800">
          <div>
            <span className="tech-label">AWS Bucket Policy</span>
            <h3 className="font-display text-lg font-bold text-white uppercase mt-0.5">
              Configured S3 Lifecycle Rule &amp; Target Class
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Frequently accessed objects belong in S3 Standard; aging eligible objects transition
              to S3 Glacier Flexible Retrieval.
            </p>
          </div>
          <div>
            {lifecycle?.configured ? (
              <span className="inline-flex items-center gap-2 px-3 py-1 border border-emerald-500/40 bg-emerald-950/30 font-mono text-[11px] uppercase text-emerald-300">
                <span className="w-1.5 h-1.5 bg-emerald-400" />
                Lifecycle Rule Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-3 py-1 border border-amber-500/40 bg-amber-950/30 font-mono text-[11px] uppercase text-amber-300">
                <span className="w-1.5 h-1.5 bg-amber-400" />
                Not Detected on Bucket
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-[1px] bg-zinc-800 border border-zinc-800 mt-5">
          <div className="bg-[#08090c] p-4">
            <p className="tech-label">Initial Class</p>
            <p className="font-mono text-sm font-semibold text-white mt-1.5">S3_STANDARD</p>
          </div>
          <div className="bg-[#08090c] p-4">
            <p className="tech-label">Target Class</p>
            <p className="font-mono text-sm font-semibold text-sky-400 mt-1.5">S3_GLACIER</p>
          </div>
          <div className="bg-[#08090c] p-4">
            <p className="tech-label">Age Threshold</p>
            <p className="font-mono text-sm font-semibold text-white mt-1.5">
              {settings?.archivingAgeThresholdDays || 90} DAYS
            </p>
          </div>
          <div className="bg-[#08090c] p-4">
            <p className="tech-label">Auto-Expiration</p>
            <p className="font-mono text-sm font-semibold text-emerald-400 mt-1.5">
              DISABLED (SAFE)
            </p>
          </div>
        </div>

        {lifecycle?.note && (
          <p className="font-mono text-[11px] text-zinc-500 mt-3">{lifecycle.note}</p>
        )}

        <div className="mt-5 p-4 border border-zinc-800 bg-[#08090c] text-xs space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-white font-semibold">
            Glacier Restoration Mechanics
          </p>
          <p className="text-zinc-400 leading-relaxed">
            Objects in <span className="font-mono text-zinc-200">GLACIER</span> cannot be streamed
            immediately. To retrieve an archived file, initiate an S3{' '}
            <span className="font-mono text-zinc-200">RestoreObject</span> request (Expedited 1–5
            min, Standard 3–5 hrs, or Bulk 5–12 hrs) to stage a temporary readable copy.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <FileGroupCard
          index="01"
          title="Frequently Accessed"
          description={`>= ${settings?.frequentAccessThreshold || 3} downloads in ${
            settings?.frequentAccessWindowDays || 14
          }d — retain in S3 Standard`}
          files={frequentlyAccessed}
          emptyText="NO FREQUENTLY ACCESSED FILES."
          accentColor="text-emerald-300"
        />

        <FileGroupCard
          index="02"
          title="Inactive Files"
          description={`No access for >= ${settings?.inactiveDaysThreshold || 30} days`}
          files={inactiveFiles}
          emptyText="NO INACTIVE FILES DETECTED."
          accentColor="text-amber-300"
        />

        <FileGroupCard
          index="03"
          title="Archive-Eligible"
          description={`Age >= ${settings?.archivingAgeThresholdDays || 90}d in S3 Standard`}
          files={archiveEligible}
          emptyText="NO ARCHIVE-ELIGIBLE FILES."
          accentColor="text-rose-300"
        />
      </div>
    </div>
  );
}

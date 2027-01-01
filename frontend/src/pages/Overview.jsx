import { ArrowRight, ArrowUpRight } from 'lucide-react';
import StatCard from '../components/StatCard';
import LifecycleNotice from '../components/LifecycleNotice';
import WireframeCubes from '../components/WireframeCubes';
import { StorageClassBadge, ClassificationBadge } from '../components/StorageBadge';
import { formatBytes, formatCurrency, formatDate } from '../utils/format';

export default function Overview({ analytics, files, settings, onNavigate }) {
  const s = analytics?.summary || {};
  const recentFiles = files.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Architectural Hero Strip */}
      <div className="border border-zinc-800 bg-[#0d0f14] p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <span className="tech-label">Intelligent Cloud Storage Engine</span>
          <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white uppercase leading-tight">
            Automated S3 Tiering &amp; Glacier Archival
          </h3>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Tracks object access frequency in real time, keeps hot files in{' '}
            <span className="text-zinc-200 font-mono">S3 Standard</span>, and delegates
            age-based archival to <span className="text-zinc-200 font-mono">S3 Glacier</span> via
            AWS Lifecycle Rules.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button onClick={() => onNavigate('files')} className="tech-btn-secondary">
              Browse Objects
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => onNavigate('management')} className="tech-btn-secondary">
              Inspect Lifecycle
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <WireframeCubes />
      </div>

      <LifecycleNotice archivingDays={settings?.archivingAgeThresholdDays || 90} />

      {/* 4x2 Structural Hairline Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[1px] bg-zinc-800 border border-zinc-800">
        <StatCard
          index="01"
          title="Total Files"
          value={s.totalFiles ?? 0}
          subtitle={`${s.frequentlyAccessedCount ?? 0} frequently accessed`}
          accent="white"
        />
        <StatCard
          index="02"
          title="Total Storage Used"
          value={formatBytes(s.totalSizeBytes)}
          subtitle="Across all S3 tiers"
          accent="blue"
        />
        <StatCard
          index="03"
          title="Standard Storage"
          value={formatBytes(s.standardSizeBytes)}
          subtitle={`${s.standardFilesCount ?? 0} object(s) in STANDARD`}
          accent="blue"
        />
        <StatCard
          index="04"
          title="Glacier Storage"
          value={formatBytes(s.glacierSizeBytes)}
          subtitle={`${s.glacierFilesCount ?? 0} object(s) in GLACIER`}
          accent="amber"
        />
        <StatCard
          index="05"
          title="Active Files"
          value={s.activeFilesCount ?? 0}
          subtitle="Recently uploaded or accessed"
          accent="emerald"
        />
        <StatCard
          index="06"
          title="Archive-Eligible"
          value={s.archiveEligibleCount ?? 0}
          subtitle={`Age >= ${settings?.archivingAgeThresholdDays || 90}d in Standard`}
          accent="amber"
        />
        <StatCard
          index="07"
          title="Est. Monthly Cost"
          value={formatCurrency(s.estimatedMonthlyCostUsd)}
          subtitle="Estimate from configured rates"
          accent="default"
        />
        <StatCard
          index="08"
          title="Est. Monthly Savings"
          value={formatCurrency(s.estimatedMonthlySavingsUsd)}
          subtitle={`${s.savingsPercent ?? 0}% vs. all Standard (est.)`}
          accent="emerald"
        />
      </div>

      {/* Bottom Technical Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 tech-panel p-6">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div>
              <span className="tech-label">Bucket Inventory</span>
              <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
                Recent Objects
              </h3>
            </div>
            <button
              onClick={() => onNavigate('files')}
              className="font-mono text-xs uppercase tracking-wider text-zinc-300 hover:text-white inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentFiles.length === 0 ? (
            <div className="py-12 text-center font-mono text-xs text-zinc-500">
              NO OBJECTS IN BUCKET. UPLOAD A FILE TO S3 STANDARD OR ENABLE DEMO_SAMPLE IN SETTINGS.
            </div>
          ) : (
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left font-mono text-[10px] uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <th className="py-3 pr-4">Object</th>
                    <th className="py-3 pr-4">Size</th>
                    <th className="py-3 pr-4">Uploaded</th>
                    <th className="py-3 pr-4">Actual S3 Class</th>
                    <th className="py-3">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {recentFiles.map((file) => (
                    <tr key={file.key} className="hover:bg-[#131720] transition-colors">
                      <td className="py-3 pr-4 font-mono text-zinc-100 max-w-[220px] truncate">
                        {file.fileName}
                      </td>
                      <td className="py-3 pr-4 font-mono text-zinc-400 tabular-nums">
                        {formatBytes(file.sizeBytes)}
                      </td>
                      <td className="py-3 pr-4 font-mono text-zinc-400">
                        {formatDate(file.uploadedAt)}
                      </td>
                      <td className="py-3 pr-4">
                        <StorageClassBadge storageClass={file.storageClass} />
                      </td>
                      <td className="py-3">
                        <ClassificationBadge classification={file.classification} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="tech-panel p-6 flex flex-col justify-between space-y-6">
          <div>
            <span className="tech-label">Cost Spec Sheet</span>
            <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
              Optimization Snapshot
            </h3>
            <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
              Estimated monthly charges compared against holding 100% of bucket volume in S3
              Standard.
            </p>

            <div className="mt-5 divide-y divide-zinc-800 font-mono text-xs border-y border-zinc-800">
              <div className="flex items-center justify-between py-3">
                <span className="text-zinc-400">BASELINE // ALL STANDARD</span>
                <span className="text-zinc-100 tabular-nums">
                  {formatCurrency(s.standardBaselineCostUsd)}/mo
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-zinc-400">CURRENT // S3 MIX</span>
                <span className="text-sky-400 tabular-nums">
                  {formatCurrency(s.estimatedMonthlyCostUsd)}/mo
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-zinc-400">POTENTIAL // EXTRA SAVED</span>
                <span className="text-emerald-400 tabular-nums">
                  {formatCurrency(s.potentialAdditionalSavingsUsd)}/mo
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigate('analytics')}
            className="tech-btn-secondary w-full justify-center"
          >
            Open Cost Analytics
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

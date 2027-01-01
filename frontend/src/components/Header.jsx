import { ArrowUpRight, RefreshCw } from 'lucide-react';

const PAGE_TITLES = {
  overview: {
    code: 'SYS // 01',
    title: 'Storage Overview',
    subtitle: 'Amazon S3 Standard & Glacier Flexible Retrieval telemetry',
  },
  files: {
    code: 'SYS // 02',
    title: 'File Manager',
    subtitle: 'Object inventory, access tracking & actual S3 storage classes',
  },
  management: {
    code: 'SYS // 03',
    title: 'Storage Lifecycle',
    subtitle: 'Rule-based classification & asynchronous S3 Glacier transitions',
  },
  analytics: {
    code: 'SYS // 04',
    title: 'Storage Analytics',
    subtitle: 'Tier distribution, estimated monthly cost comparison & access metrics',
  },
  settings: {
    code: 'SYS // 05',
    title: 'Configuration',
    subtitle: 'Lifecycle age thresholds, estimated S3 rates & AWS bucket target',
  },
};

export default function Header({
  activePage,
  settings,
  loading,
  onRefresh,
  onOpenUpload,
}) {
  const info = PAGE_TITLES[activePage] || PAGE_TITLES.overview;

  return (
    <header className="bg-[#08090c]/95 backdrop-blur-xs border-b border-zinc-800/90 px-8 py-5 sticky top-0 z-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
            {info.code}
          </span>
          <h2 className="font-display text-xl font-bold text-white tracking-tight uppercase mt-0.5">
            {info.title}
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">{info.subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-2 border border-zinc-800 bg-[#0d0f14] font-mono text-[11px] uppercase tracking-wider">
            <span
              className={`w-1.5 h-1.5 ${
                settings?.demoMode ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
            />
            <span className="text-zinc-300">
              {settings?.demoMode
                ? 'Demo Sample Data'
                : `AWS // ${settings?.awsRegion || 'ap-south-1'}`}
            </span>
          </div>

          <button onClick={onRefresh} disabled={loading} className="tech-btn-secondary">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </button>

          <button onClick={onOpenUpload} className="tech-btn-primary">
            Upload to S3
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}

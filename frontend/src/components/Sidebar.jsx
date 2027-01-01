const NAV_ITEMS = [
  { id: 'overview', index: '01', label: 'Overview' },
  { id: 'files', index: '02', label: 'File Manager' },
  { id: 'management', index: '03', label: 'Storage Lifecycle' },
  { id: 'analytics', index: '04', label: 'Analytics' },
  { id: 'settings', index: '05', label: 'Settings' },
];

export default function Sidebar({ activePage, onNavigate, settings }) {
  return (
    <aside className="w-64 shrink-0 bg-[#08090c] text-zinc-200 flex flex-col min-h-screen border-r border-zinc-800/90">
      <div className="px-6 py-6 border-b border-zinc-800/90">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border border-zinc-600 flex items-center justify-center bg-[#0d0f14]">
            <div className="w-3.5 h-3.5 border border-white rotate-45" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold tracking-tight text-white uppercase leading-none">
              CloudVault
            </h1>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500 mt-1.5">
              S3 Tier Controller
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 py-4">
        <p className="px-6 pb-2 tech-label">Navigation</p>
        <div className="divide-y divide-zinc-900">
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-6 py-3.5 text-left font-mono text-xs uppercase tracking-wider transition-colors ${
                  active
                    ? 'bg-white text-black font-semibold'
                    : 'text-zinc-400 hover:bg-[#0f1218] hover:text-zinc-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className={active ? 'text-zinc-600' : 'text-zinc-600'}>
                    {item.index}
                  </span>
                  <span>{item.label}</span>
                </span>
                {active && <span className="text-[10px]">●</span>}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="border-t border-zinc-800/90 p-5 bg-[#0a0c10] font-mono text-[11px] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-zinc-500 uppercase">Status</span>
          <span className={settings?.demoMode ? 'text-amber-400' : 'text-emerald-400'}>
            {settings?.demoMode ? 'DEMO_SAMPLE' : 'S3_LIVE'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-zinc-500 uppercase">Region</span>
          <span className="text-zinc-200">{settings?.awsRegion || 'ap-south-1'}</span>
        </div>
        <div className="pt-2 border-t border-zinc-800/80">
          <span className="text-zinc-500 uppercase block text-[10px]">Target Bucket</span>
          <span className="text-zinc-200 break-all block mt-0.5">
            {settings?.s3BucketName || 'UNCONFIGURED'}
          </span>
        </div>
      </div>
    </aside>
  );
}

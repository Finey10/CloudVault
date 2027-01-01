export default function StatCard({ index = '01', title, value, subtitle, accent = 'default' }) {
  const accentBar = {
    default: 'bg-zinc-600',
    blue: 'bg-sky-400',
    emerald: 'bg-emerald-400',
    amber: 'bg-amber-400',
    white: 'bg-white',
  };

  return (
    <div className="bg-[#0d0f14] p-5 flex flex-col justify-between min-h-[128px] hover:bg-[#12151c] transition-colors">
      <div className="flex items-center justify-between gap-2">
        <span className="tech-label">{title}</span>
        <span className="font-mono text-[10px] text-zinc-600">[{index}]</span>
      </div>

      <div className="mt-3">
        <p className="font-display text-2xl font-bold text-white tracking-tight tabular-nums">
          {value}
        </p>
        {subtitle && (
          <div className="flex items-center gap-2 mt-2">
            <span className={`w-3 h-[2px] shrink-0 ${accentBar[accent] || accentBar.default}`} />
            <p className="font-mono text-[11px] text-zinc-400 truncate">{subtitle}</p>
          </div>
        )}
      </div>
    </div>
  );
}

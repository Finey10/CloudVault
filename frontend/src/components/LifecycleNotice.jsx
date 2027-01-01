export default function LifecycleNotice({ archivingDays = 90 }) {
  return (
    <div className="border border-zinc-800 bg-[#0d0f14] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 border-l-2 border-l-white">
      <div className="space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-white font-semibold">
          Lifecycle Automation // Executed Asynchronously by AWS S3
        </p>
        <p className="text-xs text-zinc-400 leading-relaxed max-w-4xl">
          New objects land in <span className="text-zinc-200 font-mono">STANDARD</span>. Transition
          to <span className="text-zinc-200 font-mono">GLACIER</span> after{' '}
          <span className="text-zinc-200 font-mono">{archivingDays}d</span> is executed by Amazon S3
          Lifecycle Rules (&gt;128 KB, zero auto-expiration). CloudVault always reports the actual{' '}
          <span className="text-zinc-200 font-mono">StorageClass</span> returned by S3.
        </p>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 border border-zinc-700 text-zinc-300">
        Rule: {archivingDays}D → GLACIER
      </span>
    </div>
  );
}

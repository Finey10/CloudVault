export function StorageClassBadge({ storageClass }) {
  const map = {
    STANDARD: {
      label: 'S3_STANDARD',
      classes: 'border-sky-500/40 text-sky-300 bg-sky-950/30',
    },
    GLACIER: {
      label: 'S3_GLACIER',
      classes: 'border-amber-500/40 text-amber-300 bg-amber-950/30',
    },
    DEEP_ARCHIVE: {
      label: 'DEEP_ARCHIVE',
      classes: 'border-zinc-600 text-zinc-300 bg-zinc-900',
    },
    STANDARD_IA: {
      label: 'STANDARD_IA',
      classes: 'border-indigo-500/40 text-indigo-300 bg-indigo-950/30',
    },
  };

  const style = map[storageClass] || {
    label: storageClass || 'STANDARD',
    classes: 'border-zinc-700 text-zinc-300 bg-zinc-900',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider border ${style.classes}`}
    >
      {style.label}
    </span>
  );
}

export function ClassificationBadge({ classification }) {
  const map = {
    'Frequently Accessed': 'border-emerald-500/40 text-emerald-300 bg-emerald-950/30',
    Active: 'border-zinc-600 text-zinc-200 bg-zinc-900',
    Inactive: 'border-amber-500/40 text-amber-300 bg-amber-950/20',
    'Archive Eligible': 'border-rose-500/50 text-rose-300 bg-rose-950/30',
    Archived: 'border-sky-500/40 text-sky-300 bg-sky-950/20',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider border ${
        map[classification] || 'border-zinc-700 text-zinc-300 bg-zinc-900'
      }`}
    >
      {classification}
    </span>
  );
}

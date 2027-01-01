import { X } from 'lucide-react';

export default function ConfirmModal({ isOpen, file, deleting, onCancel, onConfirm }) {
  if (!isOpen || !file) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
      <div className="bg-[#0d0f14] border border-zinc-700 w-full max-w-md">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <span className="tech-label text-rose-400">Destructive Action // DeleteObject</span>
            <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
              Confirm Object Deletion
            </h3>
          </div>
          <button
            onClick={onCancel}
            className="p-1.5 text-zinc-400 hover:text-white border border-transparent hover:border-zinc-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-zinc-300 leading-relaxed">
            Permanently remove <span className="font-mono text-white">{file.fileName}</span> from
            your configured Amazon S3 bucket? This cannot be undone.
          </p>
          <p className="font-mono text-[11px] bg-[#08090c] border border-zinc-800 px-3 py-2 text-zinc-400 break-all">
            KEY: {file.key}
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onCancel} className="tech-btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={onConfirm}
              className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 text-white font-mono text-xs font-semibold uppercase tracking-wider hover:bg-rose-500 transition disabled:opacity-40"
            >
              {deleting ? 'Deleting...' : 'Delete From S3'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

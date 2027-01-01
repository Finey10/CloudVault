import { useState } from 'react';
import { Upload, X, ArrowUpRight } from 'lucide-react';
import { formatBytes } from '../utils/format';

export default function UploadModal({ isOpen, onClose, onUploaded, demoMode }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedFile) {
      setError('Select a file before uploading.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      await onUploaded(selectedFile);
      setSelectedFile(null);
      onClose();
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
      <div className="bg-[#0d0f14] border border-zinc-700 w-full max-w-md">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <span className="tech-label block">Object Put // StorageClass: STANDARD</span>
            <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
              Upload to S3 Standard
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white border border-transparent hover:border-zinc-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {demoMode && (
            <div className="p-3 border border-amber-500/40 bg-amber-950/20 font-mono text-xs text-amber-300">
              DEMO_SAMPLE mode is active. Switch off Demo Mode in Settings to upload objects to
              your AWS S3 bucket.
            </div>
          )}

          <label className="block border border-dashed border-zinc-700 hover:border-white p-6 text-center cursor-pointer transition bg-[#08090c]">
            <input
              type="file"
              className="hidden"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] || null);
                setError('');
              }}
            />
            <Upload className="w-6 h-6 text-zinc-300 mx-auto mb-2" />
            {selectedFile ? (
              <div>
                <p className="font-mono text-xs font-semibold text-white truncate">
                  {selectedFile.name}
                </p>
                <p className="font-mono text-[11px] text-zinc-400 mt-1">
                  {formatBytes(selectedFile.size)}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-200">
                  Select File From Disk
                </p>
                <p className="font-mono text-[11px] text-zinc-500 mt-1">
                  Target: S3 Standard (max 50 MB)
                </p>
              </div>
            )}
          </label>

          {error && (
            <div className="p-3 border border-rose-500/40 bg-rose-950/20 font-mono text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="tech-btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || demoMode}
              className="tech-btn-primary"
            >
              {uploading ? 'Uploading...' : 'Execute PutObject'}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

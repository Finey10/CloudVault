import { useMemo, useState } from 'react';
import { Search, Download, Trash2 } from 'lucide-react';
import { StorageClassBadge, ClassificationBadge } from '../components/StorageBadge';
import ConfirmModal from '../components/ConfirmModal';
import { formatBytes, formatDate, formatDateTime } from '../utils/format';

export default function FileManager({ files, onDownload, onDelete, demoMode }) {
  const [search, setSearch] = useState('');
  const [storageFilter, setStorageFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      const matchesQuery =
        !q ||
        f.fileName.toLowerCase().includes(q) ||
        f.key.toLowerCase().includes(q) ||
        f.fileType.toLowerCase().includes(q);
      const matchesStorage = storageFilter === 'ALL' || f.storageClass === storageFilter;
      const matchesClass = classFilter === 'ALL' || f.classification === classFilter;
      return matchesQuery && matchesStorage && matchesClass;
    });
  }, [files, search, storageFilter, classFilter]);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDelete(deleteTarget.key);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="tech-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="SEARCH BY KEY, FILE NAME, OR TYPE..."
            className="w-full pl-10 pr-4 py-2 bg-[#08090c] border border-zinc-800 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={storageFilter}
            onChange={(e) => setStorageFilter(e.target.value)}
            className="px-3 py-2 bg-[#08090c] border border-zinc-800 font-mono text-xs text-zinc-200 focus:outline-none focus:border-white"
          >
            <option value="ALL">CLASS: ALL</option>
            <option value="STANDARD">CLASS: S3_STANDARD</option>
            <option value="GLACIER">CLASS: S3_GLACIER</option>
          </select>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 bg-[#08090c] border border-zinc-800 font-mono text-xs text-zinc-200 focus:outline-none focus:border-white"
          >
            <option value="ALL">STATUS: ALL</option>
            <option value="Frequently Accessed">STATUS: FREQUENT</option>
            <option value="Active">STATUS: ACTIVE</option>
            <option value="Inactive">STATUS: INACTIVE</option>
            <option value="Archive Eligible">STATUS: ARCHIVE_ELIGIBLE</option>
            <option value="Archived">STATUS: ARCHIVED</option>
          </select>
        </div>
      </div>

      <div className="tech-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#0a0c10] border-b border-zinc-800 text-left font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-5 py-3.5">Object Key</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5">Size</th>
                <th className="px-4 py-3.5">Uploaded</th>
                <th className="px-4 py-3.5">Last Accessed</th>
                <th className="px-4 py-3.5 text-center">Downloads</th>
                <th className="px-4 py-3.5">Actual S3 Class</th>
                <th className="px-4 py-3.5">Classification</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {filteredFiles.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-6 py-12 text-center font-mono text-xs text-zinc-500"
                  >
                    NO MATCHING OBJECTS FOUND.
                  </td>
                </tr>
              ) : (
                filteredFiles.map((file) => (
                  <tr key={file.key} className="hover:bg-[#131720] transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-mono font-medium text-zinc-100 max-w-[230px] truncate">
                        {file.fileName}
                      </p>
                      <p className="font-mono text-[10px] text-zinc-500 max-w-[230px] truncate">
                        {file.key}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-1.5 py-0.5 border border-zinc-800 bg-[#08090c] font-mono text-[10px] text-zinc-300">
                        {file.fileType}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-300 tabular-nums whitespace-nowrap">
                      {formatBytes(file.sizeBytes)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-400 whitespace-nowrap">
                      {formatDate(file.uploadedAt)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-400 whitespace-nowrap">
                      {formatDateTime(file.lastAccessedAt)}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-semibold text-white tabular-nums">
                      {file.downloadCount}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StorageClassBadge storageClass={file.storageClass} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <ClassificationBadge classification={file.classification} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => onDownload(file)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-zinc-700 hover:border-white hover:bg-white hover:text-black font-mono text-[11px] uppercase tracking-wider text-zinc-200 transition"
                        >
                          <Download className="w-3 h-3" />
                          Get
                        </button>
                        <button
                          onClick={() => setDeleteTarget(file)}
                          disabled={demoMode}
                          title={
                            demoMode
                              ? 'Disable Demonstration Mode to delete real S3 files'
                              : 'Delete file'
                          }
                          className="p-1.5 border border-zinc-800 text-zinc-400 hover:text-rose-400 hover:border-rose-500/50 transition disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        file={deleteTarget}
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

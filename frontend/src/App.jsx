import { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import UploadModal from './components/UploadModal';
import Overview from './pages/Overview';
import FileManager from './pages/FileManager';
import StorageManagement from './pages/StorageManagement';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import { api } from './api/client';

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [files, setFiles] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const settingsData = await api.getSettings();
      setSettings(settingsData);

      const [filesRes, analyticsRes] = await Promise.all([
        api.getFiles(),
        api.getAnalytics(),
      ]);
      setFiles(filesRes.files || []);
      setAnalytics(analyticsRes);
    } catch (err) {
      setError(err.message || 'Unable to connect to CloudVault backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  }

  async function handleUpload(file) {
    await api.uploadFile(file);
    showToast(`UPLOADED // ${file.name} -> S3_STANDARD`);
    await loadData();
  }

  async function handleDownload(file) {
    setError('');
    try {
      await api.downloadFile(file.key, file.fileName);
      showToast(`DOWNLOADED // ${file.fileName} (ACCESS COUNT UPDATED)`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Download failed.');
    }
  }

  async function handleDelete(key) {
    setError('');
    try {
      await api.deleteFile(key);
      showToast(`DELETED // ${key}`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Delete failed.');
    }
  }

  async function handleSaveSettings(nextSettings) {
    const res = await api.updateSettings(nextSettings);
    setSettings(res.settings);
    showToast('SETTINGS // SAVED');
    await loadData();
  }

  return (
    <div className="min-h-screen flex bg-[#08090c] text-zinc-100">
      <Sidebar activePage={activePage} onNavigate={setActivePage} settings={settings} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activePage={activePage}
          settings={settings}
          loading={loading}
          onRefresh={loadData}
          onOpenUpload={() => setUploadOpen(true)}
        />

        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {toast && (
            <div className="px-4 py-3 border border-zinc-600 bg-white text-black font-mono text-xs font-semibold uppercase tracking-wider">
              {toast}
            </div>
          )}

          {error && (
            <div className="p-4 border border-rose-500/50 bg-rose-950/20 flex items-start gap-3 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-mono uppercase font-semibold text-rose-300">
                  Connection / Operation Error
                </p>
                <p>{error}</p>
                {activePage !== 'settings' && (
                  <button
                    onClick={() => setActivePage('settings')}
                    className="font-mono text-[11px] uppercase underline text-white"
                  >
                    Open Settings
                  </button>
                )}
              </div>
            </div>
          )}

          {activePage === 'overview' && (
            <Overview
              analytics={analytics}
              files={files}
              settings={settings}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'files' && (
            <FileManager
              files={files}
              onDownload={handleDownload}
              onDelete={handleDelete}
              demoMode={Boolean(settings?.demoMode)}
            />
          )}

          {activePage === 'management' && (
            <StorageManagement files={files} analytics={analytics} settings={settings} />
          )}

          {activePage === 'analytics' && (
            <Analytics analytics={analytics} settings={settings} />
          )}

          {activePage === 'settings' && (
            <Settings settings={settings} onSave={handleSaveSettings} />
          )}
        </main>
      </div>

      <UploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={handleUpload}
        demoMode={Boolean(settings?.demoMode)}
      />
    </div>
  );
}

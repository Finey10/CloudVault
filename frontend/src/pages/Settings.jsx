import { useEffect, useState } from 'react';
import { Save, CheckCircle2 } from 'lucide-react';

export default function Settings({ settings, onSave }) {
  const [form, setForm] = useState({
    awsRegion: 'ap-south-1',
    s3BucketName: '',
    s3Prefix: 'uploads/',
    archivingAgeThresholdDays: 90,
    inactiveDaysThreshold: 30,
    frequentAccessThreshold: 3,
    estimatedStandardPricePerGb: 0.025,
    estimatedGlacierPricePerGb: 0.0045,
    demoMode: false,
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (settings) {
      setForm({
        awsRegion: settings.awsRegion ?? 'ap-south-1',
        s3BucketName: settings.s3BucketName ?? '',
        s3Prefix: settings.s3Prefix ?? 'uploads/',
        archivingAgeThresholdDays: settings.archivingAgeThresholdDays ?? 90,
        inactiveDaysThreshold: settings.inactiveDaysThreshold ?? 30,
        frequentAccessThreshold: settings.frequentAccessThreshold ?? 3,
        estimatedStandardPricePerGb: settings.estimatedStandardPricePerGb ?? 0.025,
        estimatedGlacierPricePerGb: settings.estimatedGlacierPricePerGb ?? 0.0045,
        demoMode: Boolean(settings.demoMode),
      });
    }
  }, [settings]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');
    try {
      await onSave(form);
      setSavedMsg('CONFIGURATION SAVED.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    'w-full px-3.5 py-2.5 bg-[#08090c] border border-zinc-800 font-mono text-xs text-white focus:outline-none focus:border-white';

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div className="tech-panel p-6 space-y-5">
        <div className="pb-4 border-b border-zinc-800">
          <span className="tech-label">Config // 01</span>
          <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
            AWS S3 Bucket Target
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Credentials load via the local AWS SDK credential provider chain (aws configure).
            Never enter secret keys here.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block tech-label mb-2">AWS Region</label>
            <input
              type="text"
              value={form.awsRegion}
              onChange={(e) => setForm({ ...form, awsRegion: e.target.value })}
              placeholder="ap-south-1"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block tech-label mb-2">S3 Bucket Name</label>
            <input
              type="text"
              value={form.s3BucketName}
              onChange={(e) => setForm({ ...form, s3BucketName: e.target.value })}
              placeholder="cloudvault-storage-fin"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block tech-label mb-2">Upload Prefix</label>
            <input
              type="text"
              value={form.s3Prefix}
              onChange={(e) => setForm({ ...form, s3Prefix: e.target.value })}
              placeholder="uploads/"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div className="tech-panel p-6 space-y-5">
        <div className="pb-4 border-b border-zinc-800">
          <span className="tech-label">Config // 02</span>
          <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
            Lifecycle Thresholds &amp; Cost Estimates
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Adjust rule-based classification thresholds and estimated monthly $/GB pricing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block tech-label mb-2">Archive Age (Days)</label>
            <input
              type="number"
              min={1}
              max={3650}
              value={form.archivingAgeThresholdDays}
              onChange={(e) =>
                setForm({ ...form, archivingAgeThresholdDays: Number(e.target.value) })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block tech-label mb-2">Inactive Age (Days)</label>
            <input
              type="number"
              min={1}
              max={3650}
              value={form.inactiveDaysThreshold}
              onChange={(e) =>
                setForm({ ...form, inactiveDaysThreshold: Number(e.target.value) })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block tech-label mb-2">Frequent Downloads</label>
            <input
              type="number"
              min={1}
              max={1000}
              value={form.frequentAccessThreshold}
              onChange={(e) =>
                setForm({ ...form, frequentAccessThreshold: Number(e.target.value) })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block tech-label mb-2">Est. Standard ($/GB)</label>
            <input
              type="number"
              step="0.0001"
              min={0}
              value={form.estimatedStandardPricePerGb}
              onChange={(e) =>
                setForm({ ...form, estimatedStandardPricePerGb: Number(e.target.value) })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block tech-label mb-2">Est. Glacier ($/GB)</label>
            <input
              type="number"
              step="0.0001"
              min={0}
              value={form.estimatedGlacierPricePerGb}
              onChange={(e) =>
                setForm({ ...form, estimatedGlacierPricePerGb: Number(e.target.value) })
              }
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div className="tech-panel p-6 flex items-start justify-between gap-4 border-l-2 border-l-amber-400">
        <div>
          <span className="tech-label text-amber-400">Mode // Sample Preview</span>
          <h3 className="font-display text-sm font-bold text-white uppercase mt-0.5">
            Demonstration Mode (Sample Data Only)
          </h3>
          <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
            Previews sample Standard &amp; Glacier objects for offline presentations. CloudVault
            never fakes real AWS lifecycle transitions.
          </p>
        </div>

        <label className="inline-flex items-center cursor-pointer shrink-0 pt-1">
          <input
            type="checkbox"
            checked={form.demoMode}
            onChange={(e) => setForm({ ...form, demoMode: e.target.checked })}
            className="w-5 h-5 accent-white bg-[#08090c] border border-zinc-700"
          />
        </label>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 p-3.5 border border-emerald-500/40 bg-emerald-950/20 font-mono text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {savedMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 border border-rose-500/40 bg-rose-950/20 font-mono text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="tech-btn-primary">
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : 'Save Configuration'}
        </button>
      </div>
    </form>
  );
}

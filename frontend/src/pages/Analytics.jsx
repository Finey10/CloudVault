import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { formatBytes, formatCurrency } from '../utils/format';

const CHART_COLORS = ['#38bdf8', '#f59e0b', '#a1a1aa'];

function DarkTooltip({ active, payload, label, valueFormatter }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-[#0d0f14] border border-zinc-600 px-3 py-2 font-mono text-[11px] text-zinc-100 shadow-lg">
      {label && <p className="text-zinc-400 uppercase tracking-wider mb-1">{label}</p>}
      <div className="space-y-0.5">
        {payload.map((entry, idx) => {
          const [formattedVal, formattedName] = valueFormatter
            ? valueFormatter(entry.value, entry.name, entry)
            : [entry.value, entry.name];
          return (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span className="text-zinc-300 flex items-center gap-1.5">
                <span
                  className="w-2 h-2 inline-block"
                  style={{ backgroundColor: entry.color || entry.payload?.chartColor || '#38bdf8' }}
                />
                {formattedName}
              </span>
              <span className="text-white font-semibold tabular-nums">{formattedVal}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Analytics({ analytics, settings }) {
  const charts = analytics?.charts || {};
  const totalBytes = analytics?.summary?.totalSizeBytes || 0;

  const distribution = (charts.storageDistribution || [])
    .filter((d) => d.bytes > 0)
    .map((item, idx) => ({ ...item, chartColor: CHART_COLORS[idx % CHART_COLORS.length] }));

  // Pick readable unit dynamically so KB/MB uploads still show clear bars
  let sizeUnit = 'GB';
  let divisor = 1024 ** 3;
  if (totalBytes > 0 && totalBytes < 1024 ** 2) {
    sizeUnit = 'KB';
    divisor = 1024;
  } else if (totalBytes >= 1024 ** 2 && totalBytes < 1024 ** 3) {
    sizeUnit = 'MB';
    divisor = 1024 ** 2;
  }

  const stdVsGlacier = (charts.standardVsGlacier || []).map((row) => ({
    ...row,
    displaySize: Number(((row.bytes || 0) / divisor).toFixed(2)),
  }));

  const costComparison = charts.costComparison || [];
  const hasAnyCost = costComparison.some((c) => c.monthlyCostUsd > 0);
  const topAccessed = (charts.topAccessedFiles || []).filter((f) => f.downloads > 0);

  return (
    <div className="space-y-6">
      <div className="border border-zinc-800 bg-[#0d0f14] px-5 py-3.5 font-mono text-xs text-zinc-400">
        COST ESTIMATE NOTICE // Calculations use configured rates ($
        {settings?.estimatedStandardPricePerGb ?? 0.025}/GB Standard, $
        {settings?.estimatedGlacierPricePerGb ?? 0.0045}/GB Glacier). Figures are estimates, not
        live AWS billing invoices.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 01: Storage Distribution */}
        <div className="tech-panel p-6">
          <span className="tech-label">Chart // 01</span>
          <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
            Storage Distribution by Class
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5 mb-4">
            Volume split across Amazon S3 classes
          </p>

          {distribution.length === 0 ? (
            <div className="h-64 flex items-center justify-center font-mono text-xs text-zinc-500 border border-dashed border-zinc-800">
              NO STORAGE DATA AVAILABLE.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distribution}
                    dataKey="bytes"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                    stroke="#08090c"
                    strokeWidth={2}
                  >
                    {distribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.chartColor} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={
                      <DarkTooltip
                        valueFormatter={(val, _name, entry) => [
                          `${formatBytes(val)} (${entry.payload.count} ${
                            entry.payload.count === 1 ? 'file' : 'files'
                          })`,
                          entry.payload.name,
                        ]}
                      />
                    }
                  />
                  <Legend
                    wrapperStyle={{ fontFamily: 'IBM Plex Mono', fontSize: '11px', color: '#e4e4e7' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 02: Standard vs Glacier Usage */}
        <div className="tech-panel p-6">
          <span className="tech-label">Chart // 02</span>
          <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
            S3 Standard vs. Glacier Usage
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5 mb-4">
            Object count and volume ({sizeUnit}) per tier
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stdVsGlacier}>
                <CartesianGrid strokeDasharray="2 3" stroke="#27272a" />
                <XAxis dataKey="tier" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: '#e4e4e7', fontSize: 11 }}
                  tickFormatter={(v) => `${v} ${sizeUnit}`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  allowDecimals={false}
                  tick={{ fill: '#38bdf8', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                  content={<DarkTooltip />}
                />
                <Legend wrapperStyle={{ fontFamily: 'IBM Plex Mono', fontSize: '11px' }} />
                <Bar
                  yAxisId="left"
                  dataKey="displaySize"
                  name={`Storage (${sizeUnit})`}
                  fill="#ffffff"
                />
                <Bar yAxisId="right" dataKey="files" name="File Count" fill="#38bdf8" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 03: Estimated Monthly Cost Comparison */}
        <div className="tech-panel p-6">
          <span className="tech-label">Chart // 03</span>
          <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
            Estimated Monthly Cost Comparison
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5 mb-4">
            All-Standard baseline vs. Current mix vs. Projected after archiving
          </p>
          {!hasAnyCost ? (
            <div className="h-64 flex items-center justify-center font-mono text-xs text-zinc-500 border border-dashed border-zinc-800">
              NO STORAGE VOLUME TO ESTIMATE COST YET.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={costComparison}>
                  <CartesianGrid strokeDasharray="2 3" stroke="#27272a" />
                  <XAxis dataKey="scenario" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
                  <YAxis
                    tick={{ fill: '#a1a1aa', fontSize: 10 }}
                    tickFormatter={(v) => formatCurrency(v)}
                    width={68}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                    content={
                      <DarkTooltip
                        valueFormatter={(val) => [formatCurrency(val), 'Est. Monthly Cost']}
                      />
                    }
                  />
                  <Bar dataKey="monthlyCostUsd" name="Est. Cost (USD)" fill="#34d399" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 04: File Access Statistics */}
        <div className="tech-panel p-6">
          <span className="tech-label">Chart // 04</span>
          <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
            File Access Statistics
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5 mb-4">
            Top downloaded objects tracked by backend
          </p>
          {topAccessed.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-center px-6 font-mono text-xs text-zinc-500 border border-dashed border-zinc-800">
              NO DOWNLOADS RECORDED YET. DOWNLOAD FILES IN FILE MANAGER TO POPULATE ACCESS METRICS.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topAccessed} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="2 3" stroke="#27272a" />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: '#a1a1aa', fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    tick={{ fill: '#e4e4e7', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                    content={<DarkTooltip />}
                  />
                  <Bar dataKey="downloads" name="Downloads" fill="#38bdf8" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

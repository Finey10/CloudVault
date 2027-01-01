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

const TOOLTIP_STYLE = {
  backgroundColor: '#0d0f14',
  border: '1px solid #3f3f46',
  borderRadius: '0px',
  fontFamily: 'IBM Plex Mono, monospace',
  fontSize: '11px',
  color: '#f4f4f5',
};

export default function Analytics({ analytics, settings }) {
  const charts = analytics?.charts || {};
  const distribution = (charts.storageDistribution || [])
    .filter((d) => d.bytes > 0)
    .map((item, idx) => ({ ...item, chartColor: CHART_COLORS[idx % CHART_COLORS.length] }));
  const stdVsGlacier = charts.standardVsGlacier || [];
  const costComparison = charts.costComparison || [];
  const topAccessed = charts.topAccessedFiles || [];

  return (
    <div className="space-y-6">
      <div className="border border-zinc-800 bg-[#0d0f14] px-5 py-3.5 font-mono text-xs text-zinc-400">
        COST ESTIMATE NOTICE // Calculations use configured rates ($
        {settings?.estimatedStandardPricePerGb ?? 0.025}/GB Standard, $
        {settings?.estimatedGlacierPricePerGb ?? 0.0045}/GB Glacier). Figures are estimates, not
        live AWS billing invoices.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val, _name, props) => [
                      `${formatBytes(val)} (${props.payload.count} files)`,
                      props.payload.name,
                    ]}
                  />
                  <Legend wrapperStyle={{ fontFamily: 'IBM Plex Mono', fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="tech-panel p-6">
          <span className="tech-label">Chart // 02</span>
          <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
            S3 Standard vs. Glacier Usage
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5 mb-4">
            Object count and volume (GB) per tier
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stdVsGlacier}>
                <CartesianGrid strokeDasharray="2 3" stroke="#27272a" />
                <XAxis dataKey="tier" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
                <YAxis tick={{ fill: '#a1a1aa', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontFamily: 'IBM Plex Mono', fontSize: '11px' }} />
                <Bar dataKey="sizeGb" name="Storage (GB)" fill="#ffffff" />
                <Bar dataKey="files" name="File Count" fill="#38bdf8" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="tech-panel p-6">
          <span className="tech-label">Chart // 03</span>
          <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
            Estimated Monthly Cost Comparison
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5 mb-4">
            All-Standard baseline vs. Current mix vs. Projected after archiving
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costComparison}>
                <CartesianGrid strokeDasharray="2 3" stroke="#27272a" />
                <XAxis dataKey="scenario" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
                <YAxis tick={{ fill: '#a1a1aa', fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(val) => [formatCurrency(val), 'Est. Monthly Cost']}
                />
                <Bar dataKey="monthlyCostUsd" name="Est. Cost (USD)" fill="#34d399" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="tech-panel p-6">
          <span className="tech-label">Chart // 04</span>
          <h3 className="font-display text-base font-bold text-white uppercase mt-0.5">
            File Access Statistics
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5 mb-4">
            Top downloaded objects tracked by backend
          </p>
          {topAccessed.length === 0 ? (
            <div className="h-64 flex items-center justify-center font-mono text-xs text-zinc-500 border border-dashed border-zinc-800">
              DOWNLOAD FILES TO POPULATE ACCESS METRICS.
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
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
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

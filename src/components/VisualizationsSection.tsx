import React, { useMemo, useState } from 'react';
import { BarChart3, Upload } from 'lucide-react';
import type { DatasetProfile, NavSection, ParsedDataset } from '../types/analytics';
import { parseDateCandidate, parseNumericCandidate } from '../utils/datasetProfiler';

interface VisualizationsSectionProps {
  dataset: ParsedDataset | null;
  profile: DatasetProfile | null;
  onNavigate: (section: NavSection) => void;
}

const CHART_PALETTE = [
  '#2563EB', // Royal Blue
  '#0EA5E9', // Sky Blue
  '#1E40AF', // Deep Blue
  '#38BDF8', // Light Cyan Blue
  '#6366F1', // Indigo
  '#64748B', // Slate
  '#94A3B8', // Muted Slate
];

function formatCompact(num: number): string {
  if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 10_000) return `${(num / 1_000).toFixed(1)}K`;
  if (Number.isInteger(num)) return String(num);
  return num.toFixed(2).replace(/\.?0+$/, '');
}

function getHeatmapColor(r: number): { bg: string; text: string } {
  const abs = Math.abs(r);
  if (r >= 0) {
    if (abs > 0.75) return { bg: '#1D4ED8', text: '#FFFFFF' };
    if (abs > 0.5) return { bg: '#3B82F6', text: '#FFFFFF' };
    if (abs > 0.25) return { bg: '#93C5FD', text: '#0F172A' };
    return { bg: '#EFF6FF', text: '#1E293B' };
  }
  if (abs > 0.75) return { bg: '#B45309', text: '#FFFFFF' };
  if (abs > 0.5) return { bg: '#F59E0B', text: '#0F172A' };
  if (abs > 0.25) return { bg: '#FDE68A', text: '#0F172A' };
  return { bg: '#FFFBEB', text: '#1E293B' };
}

export const VisualizationsSection: React.FC<VisualizationsSectionProps> = ({
  dataset,
  profile,
  onNavigate,
}) => {
  const categoricalCols = useMemo(
    () =>
      profile?.columns.filter(
        (c) => c.dataType === 'categorical' || (c.uniqueCount > 1 && c.uniqueCount <= 25)
      ) ?? [],
    [profile]
  );

  const numericCols = useMemo(
    () => profile?.columns.filter((c) => c.dataType === 'numerical') ?? [],
    [profile]
  );

  const dateCols = useMemo(
    () => profile?.columns.filter((c) => c.dataType === 'date') ?? [],
    [profile]
  );

  const [barCol, setBarCol] = useState<string>('');
  const [pieCol, setPieCol] = useState<string>('');
  const [histCol, setHistCol] = useState<string>('');
  const [lineYCol, setLineYCol] = useState<string>('');
  const [lineDateCol, setLineDateCol] = useState<string>('');

  const [hoverBarIdx, setHoverBarIdx] = useState<number | null>(null);
  const [hoverPieIdx, setHoverPieIdx] = useState<number | null>(null);
  const [hoverHistIdx, setHoverHistIdx] = useState<number | null>(null);
  const [hoverLineIdx, setHoverLineIdx] = useState<number | null>(null);
  const [hoverHeatCell, setHoverHeatCell] = useState<{ i: number; j: number; r: number } | null>(
    null
  );

  const activeBarCol =
    categoricalCols.find((c) => c.name === barCol)?.name ??
    categoricalCols[0]?.name ??
    profile?.columns[0]?.name ??
    '';

  const activePieCol =
    categoricalCols.find((c) => c.name === pieCol)?.name ??
    categoricalCols[1]?.name ??
    categoricalCols[0]?.name ??
    profile?.columns[0]?.name ??
    '';

  const activeHistCol =
    numericCols.find((c) => c.name === histCol)?.name ?? numericCols[0]?.name ?? '';

  const activeLineYCol =
    numericCols.find((c) => c.name === lineYCol)?.name ??
    numericCols[1]?.name ??
    numericCols[0]?.name ??
    '';

  const activeLineDateCol =
    dateCols.find((c) => c.name === lineDateCol)?.name ?? dateCols[0]?.name ?? '';

  // 1. Bar chart data
  const barData = useMemo(() => {
    if (!profile || !activeBarCol) return [];
    const col = profile.columns.find((c) => c.name === activeBarCol);
    return col ? col.topValues.slice(0, 8) : [];
  }, [profile, activeBarCol]);

  // 2. Pie chart data
  const pieData = useMemo(() => {
    if (!profile || !activePieCol) return [];
    const col = profile.columns.find((c) => c.name === activePieCol);
    if (!col || col.topValues.length === 0) return [];
    const top = col.topValues.slice(0, 5);
    const coveredPct = top.reduce((sum, item) => sum + item.percentage, 0);
    const result = top.map((item, idx) => ({
      label: item.value,
      count: item.count,
      percentage: item.percentage,
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
    }));
    if (coveredPct < 99.5 && col.nonNullCount > 0) {
      const coveredCount = top.reduce((sum, item) => sum + item.count, 0);
      const otherCount = Math.max(0, col.nonNullCount - coveredCount);
      if (otherCount > 0) {
        result.push({
          label: 'Other',
          count: otherCount,
          percentage: Math.max(0, 100 - coveredPct),
          color: '#CBD5E1',
        });
      }
    }
    return result;
  }, [profile, activePieCol]);

  // 3. Histogram data
  const histogram = useMemo(() => {
    if (!dataset || !profile || !activeHistCol) return null;
    const colProfile = profile.columns.find((c) => c.name === activeHistCol);
    if (!colProfile?.numericStats) return null;

    const vals: number[] = [];
    for (let r = 0; r < dataset.rows.length; r++) {
      const num = parseNumericCandidate(dataset.rows[r][activeHistCol]);
      if (num !== null) vals.push(num);
    }
    if (vals.length === 0) return null;

    const min = colProfile.numericStats.min;
    const max = colProfile.numericStats.max;
    const binCount = Math.min(14, Math.max(5, Math.ceil(Math.log2(vals.length) + 1)));
    const span = max - min || 1;
    const binWidth = span / binCount;

    const bins = Array.from({ length: binCount }, (_, idx) => ({
      start: min + idx * binWidth,
      end: min + (idx + 1) * binWidth,
      count: 0,
    }));

    for (let i = 0; i < vals.length; i++) {
      let bIdx = Math.floor((vals[i] - min) / binWidth);
      if (bIdx >= binCount) bIdx = binCount - 1;
      if (bIdx < 0) bIdx = 0;
      bins[bIdx].count++;
    }

    const maxBinCount = Math.max(...bins.map((b) => b.count), 1);
    return {
      bins,
      maxBinCount,
      mean: colProfile.numericStats.mean,
      median: colProfile.numericStats.median,
    };
  }, [dataset, profile, activeHistCol]);

  // 4. Line chart data (chronological aggregation if date column exists, else row-sequence bucketed trend)
  const lineSeries = useMemo(() => {
    if (!dataset || !activeLineYCol) return { points: [], mode: 'sequence' as const };

    if (activeLineDateCol) {
      const bucketMap = new Map<string, { sum: number; count: number; ts: number }>();
      for (let r = 0; r < dataset.rows.length; r++) {
        const ts = parseDateCandidate(dataset.rows[r][activeLineDateCol]);
        const y = parseNumericCandidate(dataset.rows[r][activeLineYCol]);
        if (ts !== null && y !== null) {
          const iso = new Date(ts).toISOString();
          const key = iso.slice(0, 7); // Monthly bucket YYYY-MM
          const existing = bucketMap.get(key);
          if (existing) {
            existing.sum += y;
            existing.count += 1;
          } else {
            bucketMap.set(key, { sum: y, count: 1, ts });
          }
        }
      }

      let entries = Array.from(bucketMap.entries()).sort((a, b) => a[1].ts - b[1].ts);
      // If all rows fall into 1-2 months, group by exact day instead
      if (entries.length <= 2) {
        const dayMap = new Map<string, { sum: number; count: number; ts: number }>();
        for (let r = 0; r < dataset.rows.length; r++) {
          const ts = parseDateCandidate(dataset.rows[r][activeLineDateCol]);
          const y = parseNumericCandidate(dataset.rows[r][activeLineYCol]);
          if (ts !== null && y !== null) {
            const key = new Date(ts).toISOString().slice(0, 10);
            const existing = dayMap.get(key);
            if (existing) {
              existing.sum += y;
              existing.count += 1;
            } else {
              dayMap.set(key, { sum: y, count: 1, ts });
            }
          }
        }
        entries = Array.from(dayMap.entries()).sort((a, b) => a[1].ts - b[1].ts).slice(0, 30);
      } else {
        entries = entries.slice(0, 36);
      }

      if (entries.length >= 2) {
        return {
          mode: 'date' as const,
          points: entries.map(([label, d]) => ({
            label,
            value: d.sum / d.count,
            count: d.count,
          })),
        };
      }
    }

    // Fallback: Row sequence bucketed averages (up to 24 segments)
    const validVals: number[] = [];
    for (let r = 0; r < dataset.rows.length; r++) {
      const y = parseNumericCandidate(dataset.rows[r][activeLineYCol]);
      if (y !== null) validVals.push(y);
    }
    if (validVals.length === 0) return { points: [], mode: 'sequence' as const };

    const segments = Math.min(20, validVals.length);
    const chunkSize = Math.ceil(validVals.length / segments);
    const points: { label: string; value: number; count: number }[] = [];
    for (let i = 0; i < validVals.length; i += chunkSize) {
      const slice = validVals.slice(i, i + chunkSize);
      const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
      points.push({
        label: `Rows ${i + 1}-${i + slice.length}`,
        value: avg,
        count: slice.length,
      });
    }
    return { points, mode: 'sequence' as const };
  }, [dataset, activeLineYCol, activeLineDateCol]);

  // 5. Missing values sorted descending
  const missingChartCols = useMemo(() => {
    if (!profile) return [];
    return [...profile.columns]
      .sort((a, b) => b.missingPercentage - a.missingPercentage)
      .slice(0, 12);
  }, [profile]);

  if (!dataset || !profile) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4">
          <BarChart3 className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">No Visualizations Available</h3>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          Upload a CSV or Excel dataset to explore interactive bar, pie, line, distribution, missing-value, and correlation charts.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Upload Dataset
        </button>
      </div>
    );
  }

  // Pie SVG arc math
  const pieSegments = (() => {
    let cumAngle = -Math.PI / 2;
    const totalPct = pieData.reduce((s, d) => s + d.percentage, 0) || 100;
    return pieData.map((d) => {
      const angle = (d.percentage / totalPct) * Math.PI * 2;
      const startAngle = cumAngle;
      const endAngle = cumAngle + angle;
      cumAngle = endAngle;
      const rOuter = 82;
      const rInner = 46;
      const cx = 100;
      const cy = 100;

      // Full circle edge case
      if (angle >= Math.PI * 1.999) {
        return {
          ...d,
          path: `M ${cx} ${cy - rOuter} A ${rOuter} ${rOuter} 0 1 1 ${cx - 0.01} ${
            cy - rOuter
          } Z`,
        };
      }

      const x1 = cx + rOuter * Math.cos(startAngle);
      const y1 = cy + rOuter * Math.sin(startAngle);
      const x2 = cx + rOuter * Math.cos(endAngle);
      const y2 = cy + rOuter * Math.sin(endAngle);
      const x3 = cx + rInner * Math.cos(endAngle);
      const y3 = cy + rInner * Math.sin(endAngle);
      const x4 = cx + rInner * Math.cos(startAngle);
      const y4 = cy + rInner * Math.sin(startAngle);
      const largeArc = angle > Math.PI ? 1 : 0;

      const path = `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 ${largeArc} 0 ${x4} ${y4} Z`;
      return { ...d, path };
    });
  })();

  // Line chart SVG coords
  const lineChartCoords = (() => {
    const pts = lineSeries.points;
    if (pts.length === 0) return null;
    const width = 560;
    const height = 220;
    const padL = 52;
    const padR = 20;
    const padT = 20;
    const padB = 34;

    const vals = pts.map((p) => p.value);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    const range = maxVal - minVal || Math.abs(maxVal) || 1;
    const yMin = minVal - range * 0.1;
    const yMax = maxVal + range * 0.1;

    const mapped = pts.map((p, idx) => {
      const x =
        pts.length === 1
          ? (padL + width - padR) / 2
          : padL + (idx / (pts.length - 1)) * (width - padL - padR);
      const y = padT + (1 - (p.value - yMin) / (yMax - yMin || 1)) * (height - padT - padB);
      return { ...p, x, y };
    });

    const polyline = mapped.map((m) => `${m.x},${m.y}`).join(' ');
    const areaPath =
      mapped.length > 0
        ? `M ${mapped[0].x} ${height - padB} ` +
          mapped.map((m) => `L ${m.x} ${m.y}`).join(' ') +
          ` L ${mapped[mapped.length - 1].x} ${height - padB} Z`
        : '';

    return { width, height, padL, padR, padT, padB, yMin, yMax, mapped, polyline, areaPath };
  })();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
          Interactive Data Visualizations
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Live charts computed directly from the {profile.totalRows.toLocaleString()} rows in {profile.fileName}.
        </p>
      </div>

      {/* Row 1: Bar Chart + Pie Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Bar Chart · Category Frequency
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Top values by row count
              </p>
            </div>
            <select
              value={activeBarCol}
              onChange={(e) => {
                setBarCol(e.target.value);
                setHoverBarIdx(null);
              }}
              aria-label="Select column for bar chart"
              className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-[180px]"
            >
              {(categoricalCols.length > 0 ? categoricalCols : profile.columns).map((col) => (
                <option key={col.name} value={col.name}>
                  {col.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4">
            {barData.length === 0 ? (
              <p className="text-sm text-slate-500 py-16 text-center">
                No frequency data available for this column.
              </p>
            ) : (
              <div className="space-y-2.5">
                {(() => {
                  const maxCount = Math.max(...barData.map((d) => d.count), 1);
                  return barData.map((item, idx) => {
                    const widthPct = (item.count / maxCount) * 100;
                    const isHovered = hoverBarIdx === idx;
                    return (
                      <div
                        key={item.value}
                        onMouseEnter={() => setHoverBarIdx(idx)}
                        onMouseLeave={() => setHoverBarIdx(null)}
                        className="group"
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span
                            className="text-slate-700 font-medium truncate max-w-[65%]"
                            title={item.value}
                          >
                            {item.value}
                          </span>
                          <span className="font-mono tabular-nums text-slate-600">
                            {item.count.toLocaleString()} ({item.percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-5 bg-slate-100 rounded overflow-hidden">
                          <div
                            className={`h-full rounded transition-colors ${
                              isHovered ? 'bg-blue-700' : 'bg-blue-600'
                            }`}
                            style={{ width: `${Math.max(2, widthPct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Pie / Donut Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Pie Chart · Proportional Share
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Composition breakdown across categories
              </p>
            </div>
            <select
              value={activePieCol}
              onChange={(e) => {
                setPieCol(e.target.value);
                setHoverPieIdx(null);
              }}
              aria-label="Select column for pie chart"
              className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-[180px]"
            >
              {(categoricalCols.length > 0 ? categoricalCols : profile.columns).map((col) => (
                <option key={col.name} value={col.name}>
                  {col.name}
                </option>
              ))}
            </select>
          </div>

          {pieSegments.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              No categorical distribution available.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
              <div className="relative flex items-center justify-center">
                <svg viewBox="0 0 200 200" className="w-48 h-48">
                  {pieSegments.map((seg, idx) => (
                    <path
                      key={seg.label}
                      d={seg.path}
                      fill={seg.color}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      opacity={hoverPieIdx === null || hoverPieIdx === idx ? 1 : 0.45}
                      onMouseEnter={() => setHoverPieIdx(idx)}
                      onMouseLeave={() => setHoverPieIdx(null)}
                      className="transition-opacity cursor-pointer"
                    />
                  ))}
                  <text
                    x="100"
                    y="96"
                    textAnchor="middle"
                    className="fill-slate-900 text-sm font-semibold font-mono"
                  >
                    {hoverPieIdx !== null
                      ? `${pieSegments[hoverPieIdx].percentage.toFixed(1)}%`
                      : `${pieSegments.length}`}
                  </text>
                  <text
                    x="100"
                    y="113"
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px]"
                  >
                    {hoverPieIdx !== null ? 'Share' : 'Segments'}
                  </text>
                </svg>
              </div>

              <div className="space-y-2">
                {pieSegments.map((seg, idx) => (
                  <div
                    key={seg.label}
                    onMouseEnter={() => setHoverPieIdx(idx)}
                    onMouseLeave={() => setHoverPieIdx(null)}
                    className={`flex items-center justify-between gap-2 text-xs px-2 py-1 rounded cursor-pointer transition-colors ${
                      hoverPieIdx === idx ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="text-slate-700 truncate" title={seg.label}>
                        {seg.label}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-slate-600 shrink-0">
                      {seg.percentage.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Line Chart + Distribution Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Line Chart · {lineSeries.mode === 'date' ? 'Temporal Trend' : 'Series Trend'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {lineSeries.mode === 'date'
                  ? `Mean ${activeLineYCol} across ${activeLineDateCol}`
                  : `Mean ${activeLineYCol} across sequential row buckets`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {dateCols.length > 0 && (
                <select
                  value={activeLineDateCol}
                  onChange={(e) => {
                    setLineDateCol(e.target.value);
                    setHoverLineIdx(null);
                  }}
                  aria-label="Select date column for line chart"
                  className="px-2 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 max-w-[130px]"
                >
                  {dateCols.map((col) => (
                    <option key={col.name} value={col.name}>
                      {col.name}
                    </option>
                  ))}
                </select>
              )}
              {numericCols.length > 0 && (
                <select
                  value={activeLineYCol}
                  onChange={(e) => {
                    setLineYCol(e.target.value);
                    setHoverLineIdx(null);
                  }}
                  aria-label="Select metric for line chart"
                  className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 max-w-[160px]"
                >
                  {numericCols.map((col) => (
                    <option key={col.name} value={col.name}>
                      {col.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="mt-4">
            {!lineChartCoords ? (
              <p className="text-sm text-slate-500 py-16 text-center">
                No numerical column available to plot trend line.
              </p>
            ) : (
              <div>
                <svg
                  viewBox={`0 0 ${lineChartCoords.width} ${lineChartCoords.height}`}
                  className="w-full h-56 overflow-visible"
                >
                  {/* Grid lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const y =
                      lineChartCoords.padT +
                      frac *
                        (lineChartCoords.height -
                          lineChartCoords.padT -
                          lineChartCoords.padB);
                    const val =
                      lineChartCoords.yMax -
                      frac * (lineChartCoords.yMax - lineChartCoords.yMin);
                    return (
                      <g key={frac}>
                        <line
                          x1={lineChartCoords.padL}
                          x2={lineChartCoords.width - lineChartCoords.padR}
                          y1={y}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={lineChartCoords.padL - 8}
                          y={y + 3}
                          textAnchor="end"
                          className="fill-slate-500 text-[10px] font-mono tabular-nums"
                        >
                          {formatCompact(val)}
                        </text>
                      </g>
                    );
                  })}

                  <path d={lineChartCoords.areaPath} fill="#DBEAFE" opacity={0.55} />
                  <polyline
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth={2.25}
                    points={lineChartCoords.polyline}
                  />

                  {lineChartCoords.mapped.map((pt, idx) => (
                    <g key={pt.label}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={hoverLineIdx === idx ? 5.5 : 3.5}
                        fill={hoverLineIdx === idx ? '#1D4ED8' : '#FFFFFF'}
                        stroke="#2563EB"
                        strokeWidth={2}
                        onMouseEnter={() => setHoverLineIdx(idx)}
                        onMouseLeave={() => setHoverLineIdx(null)}
                        className="cursor-pointer"
                      />
                    </g>
                  ))}

                  {/* First, Mid, Last X labels */}
                  {lineChartCoords.mapped.length > 0 && (
                    <>
                      <text
                        x={lineChartCoords.mapped[0].x}
                        y={lineChartCoords.height - 10}
                        textAnchor="start"
                        className="fill-slate-500 text-[10px] font-mono"
                      >
                        {lineChartCoords.mapped[0].label}
                      </text>
                      {lineChartCoords.mapped.length > 2 && (
                        <text
                          x={
                            lineChartCoords.mapped[
                              Math.floor(lineChartCoords.mapped.length / 2)
                            ].x
                          }
                          y={lineChartCoords.height - 10}
                          textAnchor="middle"
                          className="fill-slate-500 text-[10px] font-mono"
                        >
                          {
                            lineChartCoords.mapped[
                              Math.floor(lineChartCoords.mapped.length / 2)
                            ].label
                          }
                        </text>
                      )}
                      {lineChartCoords.mapped.length > 1 && (
                        <text
                          x={
                            lineChartCoords.mapped[lineChartCoords.mapped.length - 1].x
                          }
                          y={lineChartCoords.height - 10}
                          textAnchor="end"
                          className="fill-slate-500 text-[10px] font-mono"
                        >
                          {
                            lineChartCoords.mapped[lineChartCoords.mapped.length - 1]
                              .label
                          }
                        </text>
                      )}
                    </>
                  )}
                </svg>
                <div className="h-5 text-xs text-slate-600 font-mono tabular-nums mt-1">
                  {hoverLineIdx !== null && lineChartCoords.mapped[hoverLineIdx] ? (
                    <span>
                      {lineChartCoords.mapped[hoverLineIdx].label}: Mean{' '}
                      <strong className="text-blue-700">
                        {formatCompact(lineChartCoords.mapped[hoverLineIdx].value)}
                      </strong>{' '}
                      ({lineChartCoords.mapped[hoverLineIdx].count} rows)
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      Hover points to inspect exact period averages
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Distribution Histogram */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Distribution Chart · Value Histogram
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Frequency across numeric bins
              </p>
            </div>
            {numericCols.length > 0 && (
              <select
                value={activeHistCol}
                onChange={(e) => {
                  setHistCol(e.target.value);
                  setHoverHistIdx(null);
                }}
                aria-label="Select numerical column for histogram"
                className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 max-w-[180px]"
              >
                {numericCols.map((col) => (
                  <option key={col.name} value={col.name}>
                    {col.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="mt-4">
            {!histogram ? (
              <p className="text-sm text-slate-500 py-16 text-center">
                No numerical column available for distribution histogram.
              </p>
            ) : (
              <div>
                <div className="h-48 flex items-end gap-1.5 pt-4 pb-2 border-b border-slate-200">
                  {histogram.bins.map((bin, idx) => {
                    const heightPct = (bin.count / histogram.maxBinCount) * 100;
                    const isHovered = hoverHistIdx === idx;
                    return (
                      <div
                        key={idx}
                        onMouseEnter={() => setHoverHistIdx(idx)}
                        onMouseLeave={() => setHoverHistIdx(null)}
                        className="flex-1 h-full flex items-end cursor-pointer"
                      >
                        <div
                          className={`w-full rounded-t transition-colors ${
                            isHovered ? 'bg-blue-700' : 'bg-blue-500'
                          }`}
                          style={{ height: `${Math.max(3, heightPct)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-500 mt-1.5">
                  <span>{formatCompact(histogram.bins[0].start)}</span>
                  <span>
                    Mean: {formatCompact(histogram.mean)} · Median:{' '}
                    {formatCompact(histogram.median)}
                  </span>
                  <span>
                    {formatCompact(histogram.bins[histogram.bins.length - 1].end)}
                  </span>
                </div>
                <div className="h-5 text-xs text-slate-600 font-mono tabular-nums mt-2">
                  {hoverHistIdx !== null && histogram.bins[hoverHistIdx] ? (
                    <span>
                      Range [{formatCompact(histogram.bins[hoverHistIdx].start)},{' '}
                      {formatCompact(histogram.bins[hoverHistIdx].end)}):{' '}
                      <strong className="text-blue-700">
                        {histogram.bins[hoverHistIdx].count.toLocaleString()} rows
                      </strong>
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      Hover bars to inspect bin range and row count
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Missing Values + Correlation Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Missing Value Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="pb-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Missing-Value Chart
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Missing cell percentage per column ({profile.totalMissingCells.toLocaleString()} total missing)
            </p>
          </div>
          <div className="mt-4 space-y-2.5">
            {missingChartCols.map((col) => (
              <div key={col.name} className="text-xs">
                <div className="flex justify-between gap-2 mb-1">
                  <span className="text-slate-700 font-medium truncate max-w-[60%]">
                    {col.name}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {col.missingCount.toLocaleString()} ({col.missingPercentage.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-3 bg-slate-100 rounded overflow-hidden">
                  <div
                    className={`h-full rounded ${
                      col.missingPercentage > 20
                        ? 'bg-red-500'
                        : col.missingPercentage > 0
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{
                      width:
                        col.missingPercentage > 0
                          ? `${Math.max(3, col.missingPercentage)}%`
                          : '2%',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Correlation Heatmap */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Correlation Heatmap (Pearson r)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pairwise linear correlation across numerical columns
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="inline-block w-3 h-3 rounded-sm bg-amber-500" />
              <span>Negative (-1)</span>
              <span className="inline-block w-3 h-3 rounded-sm bg-blue-700 ml-2" />
              <span>Positive (+1)</span>
            </div>
          </div>

          {profile.correlationMatrix.columns.length < 2 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              At least two varying numerical columns are required to compute a correlation matrix.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="border-collapse text-[11px] font-mono tabular-nums">
                <thead>
                  <tr>
                    <th className="p-1.5" />
                    {profile.correlationMatrix.columns.map((col) => (
                      <th
                        key={col}
                        className="p-1.5 text-slate-600 font-medium text-center max-w-[74px] truncate"
                        title={col}
                      >
                        {col.slice(0, 9)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {profile.correlationMatrix.columns.map((rowCol, i) => (
                    <tr key={rowCol}>
                      <td
                        className="p-1.5 pr-2 text-right text-slate-600 font-medium max-w-[95px] truncate"
                        title={rowCol}
                      >
                        {rowCol.slice(0, 12)}
                      </td>
                      {profile.correlationMatrix.matrix[i].map((rVal, j) => {
                        const colors = getHeatmapColor(rVal);
                        return (
                          <td
                            key={`${i}-${j}`}
                            onMouseEnter={() => setHoverHeatCell({ i, j, r: rVal })}
                            onMouseLeave={() => setHoverHeatCell(null)}
                            style={{ backgroundColor: colors.bg, color: colors.text }}
                            className="p-2 text-center border border-white rounded-sm min-w-[48px] cursor-pointer"
                          >
                            {rVal.toFixed(2)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="h-5 text-xs text-slate-600 font-mono tabular-nums mt-3">
                {hoverHeatCell ? (
                  <span>
                    {profile.correlationMatrix.columns[hoverHeatCell.i]} ×{' '}
                    {profile.correlationMatrix.columns[hoverHeatCell.j]}:{' '}
                    <strong className="text-blue-700">
                      r = {hoverHeatCell.r.toFixed(3)}
                    </strong>
                  </span>
                ) : (
                  <span className="text-slate-400">
                    Hover any matrix cell to inspect exact pair correlation
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

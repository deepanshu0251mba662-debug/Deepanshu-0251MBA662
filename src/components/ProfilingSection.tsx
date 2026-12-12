import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Info,
  Search,
  Upload,
} from 'lucide-react';
import type {
  ColumnDataType,
  ColumnProfile,
  DatasetProfile,
  NavSection,
} from '../types/analytics';

interface ProfilingSectionProps {
  profile: DatasetProfile | null;
  onNavigate: (section: NavSection) => void;
}

type TypeFilter = 'all' | ColumnDataType;

function formatNum(val: number): string {
  if (Math.abs(val) >= 1000000) return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (Math.abs(val) >= 100) return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (Number.isInteger(val)) return val.toLocaleString();
  return val.toFixed(3).replace(/\.?0+$/, '');
}

export const ProfilingSection: React.FC<ProfilingSectionProps> = ({
  profile,
  onNavigate,
}) => {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedColumnName, setSelectedColumnName] = useState<string | null>(null);

  const filteredColumns = useMemo(() => {
    if (!profile) return [];
    const q = searchQuery.trim().toLowerCase();
    return profile.columns.filter((col) => {
      if (typeFilter !== 'all' && col.dataType !== typeFilter) return false;
      if (q && !col.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [profile, typeFilter, searchQuery]);

  const activeColumn: ColumnProfile | null = useMemo(() => {
    if (!profile || profile.columns.length === 0) return null;
    if (selectedColumnName) {
      const found = profile.columns.find((c) => c.name === selectedColumnName);
      if (found) return found;
    }
    return filteredColumns[0] ?? profile.columns[0];
  }, [profile, selectedColumnName, filteredColumns]);

  const totalOutliers = useMemo(() => {
    if (!profile) return 0;
    return profile.columns.reduce((sum, c) => sum + (c.outliers?.count ?? 0), 0);
  }, [profile]);

  if (!profile) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4">
          <Database className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">No Dataset Profiled Yet</h3>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          Upload a CSV or Excel dataset to inspect column types, missing values, duplicates, IQR outliers, and statistical summaries.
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Automatic Dataset Profiling
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Full-dataset statistical audit across {profile.totalRows.toLocaleString()} rows and{' '}
            {profile.totalColumns.toLocaleString()} columns in {profile.fileName}.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>{profile.typeBreakdown.numerical} numerical</span>
          <span aria-hidden="true">·</span>
          <span>{profile.typeBreakdown.categorical} categorical</span>
          <span aria-hidden="true">·</span>
          <span>{profile.typeBreakdown.date} date</span>
          <span aria-hidden="true">·</span>
          <span>{profile.typeBreakdown.text} text</span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Rows</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {profile.totalRows.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Columns</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {profile.totalColumns.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Completeness</p>
          <p className="text-2xl font-semibold text-blue-700 tabular-nums mt-1">
            {profile.completenessPercentage.toFixed(1)}%
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Missing Cells</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {profile.totalMissingCells.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Duplicate Rows</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {profile.duplicateRows.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">IQR Outliers</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {totalOutliers.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Column Explorer + Detail Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Column Summary Table */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {(['all', 'numerical', 'categorical', 'date', 'text'] as TypeFilter[]).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      typeFilter === t
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t}
                  </button>
                )
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter columns..."
                className="pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 w-full sm:w-48"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Column</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3 text-right">Missing</th>
                  <th className="py-2.5 px-3 text-right">Unique</th>
                  <th className="py-2.5 px-3 text-right">Outliers</th>
                  <th className="py-2.5 px-4">Key Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredColumns.map((col) => {
                  const isSelected = activeColumn?.name === col.name;
                  return (
                    <tr
                      key={col.name}
                      onClick={() => setSelectedColumnName(col.name)}
                      className={`cursor-pointer transition-colors h-11 ${
                        isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {col.name}
                      </td>
                      <td className="py-2 px-3 text-xs capitalize text-slate-600 whitespace-nowrap">
                        {col.dataType}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span
                          className={
                            col.missingCount > 0 ? 'text-amber-700 font-medium' : 'text-slate-500'
                          }
                        >
                          {col.missingCount.toLocaleString()} ({col.missingPercentage.toFixed(1)}%)
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {col.uniqueCount.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {col.outliers ? (
                          <span
                            className={
                              col.outliers.count > 0 ? 'text-amber-700 font-medium' : 'text-slate-400'
                            }
                          >
                            {col.outliers.count.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-xs text-slate-600 whitespace-nowrap max-w-[240px] truncate">
                        {col.numericStats
                          ? `Mean ${formatNum(col.numericStats.mean)} · Median ${formatNum(
                              col.numericStats.median
                            )} · Range [${formatNum(col.numericStats.min)}, ${formatNum(
                              col.numericStats.max
                            )}]`
                          : col.dateStats
                            ? `${col.dateStats.earliest} to ${col.dateStats.latest} (${col.dateStats.spanDays}d)`
                            : col.topValues[0]
                              ? `Top: "${col.topValues[0].value}" (${col.topValues[0].percentage.toFixed(
                                  1
                                )}%)`
                              : 'No non-null values'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Column Deep Dive */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          {activeColumn ? (
            <>
              <div className="pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="capitalize font-medium text-blue-700">
                    {activeColumn.dataType} column
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {activeColumn.nonNullCount.toLocaleString()} non-null
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {activeColumn.uniqueCount.toLocaleString()} unique
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mt-1 break-words">
                  {activeColumn.name}
                </h3>
              </div>

              {activeColumn.numericStats && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
                    Statistical Summary
                  </h4>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Mean</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatNum(activeColumn.numericStats.mean)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Std Dev</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatNum(activeColumn.numericStats.stdDev)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Min</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatNum(activeColumn.numericStats.min)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Q1 (25%)</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatNum(activeColumn.numericStats.q1)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Median (50%)</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatNum(activeColumn.numericStats.median)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Q3 (75%)</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatNum(activeColumn.numericStats.q3)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Max</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatNum(activeColumn.numericStats.max)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Skewness</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {activeColumn.numericStats.skewness.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeColumn.outliers && activeColumn.outliers.count > 0 && (
                <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs">
                  <p className="font-semibold text-amber-900">
                    IQR Outlier Analysis ({activeColumn.outliers.count.toLocaleString()} detected)
                  </p>
                  <p className="text-amber-800 mt-1 tabular-nums">
                    Valid bounds: [{formatNum(activeColumn.outliers.lowerFence)},{' '}
                    {formatNum(activeColumn.outliers.upperFence)}]
                  </p>
                  <p className="text-amber-800 mt-1 font-mono tabular-nums">
                    Samples: {activeColumn.outliers.sampleValues.map(formatNum).join(', ')}
                  </p>
                </div>
              )}

              {activeColumn.dateStats && (
                <div className="space-y-1.5 text-xs">
                  <h4 className="font-semibold text-slate-700">Temporal Span</h4>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Earliest</span>
                    <span className="font-mono text-slate-900">{activeColumn.dateStats.earliest}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Latest</span>
                    <span className="font-mono text-slate-900">{activeColumn.dateStats.latest}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Total Span</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {activeColumn.dateStats.spanDays.toLocaleString()} days
                    </span>
                  </div>
                </div>
              )}

              {activeColumn.textStats && (
                <div className="space-y-1.5 text-xs">
                  <h4 className="font-semibold text-slate-700">String & Text Metrics</h4>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Avg Length</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {activeColumn.textStats.avgLength.toFixed(1)} chars
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Avg Word Count</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {activeColumn.textStats.avgWords.toFixed(1)} words
                    </span>
                  </div>
                </div>
              )}

              {/* Top Frequent Values */}
              {activeColumn.topValues.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
                    Most Frequent Values
                  </h4>
                  <div className="space-y-2">
                    {activeColumn.topValues.slice(0, 6).map((item) => (
                      <div key={item.value} className="text-xs">
                        <div className="flex justify-between gap-2 mb-1">
                          <span className="text-slate-800 truncate" title={item.value}>
                            {item.value}
                          </span>
                          <span className="font-mono tabular-nums text-slate-500 shrink-0">
                            {item.count.toLocaleString()} ({item.percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${Math.min(100, Math.max(3, item.percentage))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Inconsistencies & Preprocessing */}
              {activeColumn.inconsistencies.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-700 mb-2">
                    Detected Inconsistencies
                  </h4>
                  <ul className="space-y-1.5 text-xs text-amber-800">
                    {activeColumn.inconsistencies.map((inc, idx) => (
                      <li key={idx} className="leading-relaxed">
                        • {inc.description}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2">
                  Preprocessing Requirements
                </h4>
                {activeColumn.preprocessingNeeded.length === 0 ? (
                  <p className="text-xs text-emerald-700">
                    Clean column structure; minimal preprocessing required.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {activeColumn.preprocessingNeeded.map((step, idx) => (
                      <li key={idx} className="leading-relaxed">
                        • {step}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">Select a column to view detailed statistics.</p>
          )}
        </div>
      </div>

      {/* Data Quality & Preprocessing Audit */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Data Quality & Preprocessing Audit
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated diagnostics identifying missingness, duplicates, outliers, and formatting anomalies.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {profile.qualityIssues.length} finding(s)
          </span>
        </div>

        {profile.qualityIssues.length === 0 ? (
          <div className="p-6 flex items-center gap-3 text-sm text-emerald-800 bg-emerald-50/40">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              No critical data quality anomalies detected. All columns exhibit consistent formatting and complete coverage.
            </span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {profile.qualityIssues.map((issue, idx) => {
              const isHigh = issue.severity === 'high';
              const isMed = issue.severity === 'medium';
              return (
                <div
                  key={`${issue.column}-${issue.category}-${idx}`}
                  className="px-5 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {isHigh || isMed ? (
                      <AlertTriangle
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isHigh ? 'text-red-600' : 'text-amber-600'
                        }`}
                      />
                    ) : (
                      <Info className="w-4 h-4 mt-0.5 shrink-0 text-blue-600" />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`font-semibold uppercase ${
                            isHigh
                              ? 'text-red-700'
                              : isMed
                                ? 'text-amber-700'
                                : 'text-blue-700'
                          }`}
                        >
                          {issue.severity} Priority
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono text-slate-800 font-medium">
                          {issue.column}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-500">{issue.category}</span>
                      </div>
                      <p className="text-sm text-slate-800 mt-1">{issue.message}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Recommended action: {issue.recommendation}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Search,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import type { DatasetProfile, NavSection, ParsedDataset } from '../types/analytics';
import { formatFileSize } from '../utils/datasetParser';
import { SAMPLE_DATASETS, type SampleDatasetMeta } from '../utils/sampleDatasets';

interface UploadSectionProps {
  dataset: ParsedDataset | null;
  profile: DatasetProfile | null;
  isParsing: boolean;
  isAnalyzing: boolean;
  parseError: string | null;
  onFileUpload: (file: File) => void;
  onSheetChange: (sheetName: string) => void;
  onLoadSample: (sample: SampleDatasetMeta) => void;
  onRunAnalysis: () => void;
  onNavigate: (section: NavSection) => void;
}

const ROWS_PER_PAGE = 25;

export const UploadSection: React.FC<UploadSectionProps> = ({
  dataset,
  profile,
  isParsing,
  isAnalyzing,
  parseError,
  onFileUpload,
  onSheetChange,
  onLoadSample,
  onRunAnalysis,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      setCurrentPage(1);
      setSearchQuery('');
      onFileUpload(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setCurrentPage(1);
      setSearchQuery('');
      onFileUpload(files[0]);
    }
    e.target.value = '';
  };

  const filteredRows = useMemo(() => {
    if (!dataset) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dataset.rows;
    return dataset.rows.filter((row) =>
      dataset.headers.some((header) => {
        const val = row[header];
        return val !== null && val !== undefined && String(val).toLowerCase().includes(q);
      })
    );
  }, [dataset, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ROWS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * ROWS_PER_PAGE;
    return filteredRows.slice(start, start + ROWS_PER_PAGE);
  }, [filteredRows, safePage]);

  const numericHeaders = useMemo(() => {
    if (!profile) return new Set<string>();
    return new Set(
      profile.columns.filter((c) => c.dataType === 'numerical').map((c) => c.name)
    );
  }, [profile]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Dataset Upload & Preview
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Upload a CSV (.csv) or Excel (.xlsx, .xls) file for instant automatic profiling and AI analysis.
          </p>
        </div>
        {dataset && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('profiling')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Inspect Profile
            </button>
            <button
              type="button"
              onClick={onRunAnalysis}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {isAnalyzing ? 'Analyzing with Gemini...' : 'Run Gemini Analysis'}
            </button>
          </div>
        )}
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
          isDragging
            ? 'border-blue-600 bg-blue-50/70'
            : 'border-slate-300 bg-white hover:border-blue-400 hover:bg-slate-50/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload CSV or Excel dataset"
        />
        <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4">
          <UploadCloud className="w-6 h-6" />
        </div>
        <p className="text-base font-semibold text-slate-900">
          {isParsing
            ? 'Parsing dataset rows and columns...'
            : 'Drag and drop your CSV or Excel file here'}
        </p>
        <p className="text-sm text-slate-500 mt-1">
          Supports <span className="font-mono text-slate-700">.csv</span>,{' '}
          <span className="font-mono text-slate-700">.xlsx</span>, and{' '}
          <span className="font-mono text-slate-700">.xls</span> up to 50 MB · Processed locally before AI profiling
        </p>
        <div className="mt-5">
          <span className="inline-flex items-center px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors">
            Browse Files
          </span>
        </div>
      </div>

      {/* Error Message */}
      {parseError && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Dataset Upload Error</p>
            <p className="text-red-700 mt-0.5">{parseError}</p>
          </div>
        </div>
      )}

      {/* Sample CSV Loaders for Quick Evaluation */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Load Verification Datasets
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Optional real CSV files generated locally and processed through the live profiler and Gemini API to verify dynamic domain switching.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
          {SAMPLE_DATASETS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                setCurrentPage(1);
                setSearchQuery('');
                onLoadSample(sample);
              }}
              className="text-left p-3.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {sample.title}
                </span>
                <FileSpreadsheet className="w-4 h-4 text-blue-600 shrink-0" />
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {sample.description}
              </p>
              <p className="text-xs font-mono text-blue-700 mt-2">
                {sample.fileName}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Dataset Metadata & Preview Table */}
      {dataset && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="uppercase font-medium text-blue-700">
                  {dataset.fileType}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatFileSize(dataset.fileSize)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {dataset.totalRows.toLocaleString()} rows
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {dataset.totalColumns.toLocaleString()} columns
                </span>
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                {dataset.fileName}
              </h3>
              {dataset.truncatedForMemory && (
                <p className="text-xs text-amber-700">
                  Large dataset notice: First 100,000 rows loaded into interactive browser memory for responsive profiling.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {dataset.sheetNames.length > 1 && (
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <span>Worksheet</span>
                  <select
                    value={dataset.activeSheet}
                    onChange={(e) => {
                      setCurrentPage(1);
                      onSheetChange(e.target.value);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {dataset.sheetNames.map((sheet) => (
                      <option key={sheet} value={sheet}>
                        {sheet}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search rows..."
                  className="pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 w-56"
                />
              </div>
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="py-2.5 px-3 text-xs font-semibold text-slate-500 tabular-nums border-r border-slate-200 w-14">
                    #
                  </th>
                  {dataset.headers.map((header) => {
                    const isNumeric = numericHeaders.has(header);
                    return (
                      <th
                        key={header}
                        className={`py-2.5 px-3 text-xs font-semibold text-slate-700 whitespace-nowrap ${
                          isNumeric ? 'text-right' : 'text-left'
                        }`}
                      >
                        {header}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {pageRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={dataset.headers.length + 1}
                      className="py-10 text-center text-sm text-slate-500"
                    >
                      No matching rows found for "{searchQuery}".
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row, rowIdx) => {
                    const globalIdx = (safePage - 1) * ROWS_PER_PAGE + rowIdx + 1;
                    return (
                      <tr
                        key={globalIdx}
                        className="hover:bg-blue-50/40 transition-colors h-10"
                      >
                        <td className="py-2 px-3 text-xs font-mono text-slate-400 tabular-nums border-r border-slate-100">
                          {globalIdx}
                        </td>
                        {dataset.headers.map((header) => {
                          const val = row[header];
                          const isNumeric = numericHeaders.has(header);
                          const isNull = val === null || val === undefined || val === '';
                          return (
                            <td
                              key={header}
                              className={`py-2 px-3 whitespace-nowrap max-w-[260px] truncate ${
                                isNumeric
                                  ? 'text-right font-mono text-xs tabular-nums text-slate-800'
                                  : 'text-left text-slate-700'
                              }`}
                              title={isNull ? 'Missing' : String(val)}
                            >
                              {isNull ? (
                                <span className="text-slate-400 italic text-xs">null</span>
                              ) : (
                                String(val)
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-600">
            <div className="tabular-nums">
              Showing {filteredRows.length === 0 ? 0 : (safePage - 1) * ROWS_PER_PAGE + 1} to{' '}
              {Math.min(safePage * ROWS_PER_PAGE, filteredRows.length)} of{' '}
              {filteredRows.length.toLocaleString()} rows
              {searchQuery ? ` (filtered from ${dataset.totalRows.toLocaleString()})` : ''}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <span className="font-mono tabular-nums px-2">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

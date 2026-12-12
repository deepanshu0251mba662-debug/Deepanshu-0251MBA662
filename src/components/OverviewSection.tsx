import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Cpu,
  Database,
  FileSpreadsheet,
  Lightbulb,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  NavSection,
  ParsedDataset,
} from '../types/analytics';
import { formatFileSize } from '../utils/datasetParser';
import { SAMPLE_DATASETS, type SampleDatasetMeta } from '../utils/sampleDatasets';

interface OverviewSectionProps {
  dataset: ParsedDataset | null;
  profile: DatasetProfile | null;
  analysis: GeminiAnalysisResult | null;
  isAnalyzing: boolean;
  analysisError: string | null;
  onRunAnalysis: () => void;
  onNavigate: (section: NavSection) => void;
  onLoadSample: (sample: SampleDatasetMeta) => void;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  dataset,
  profile,
  analysis,
  isAnalyzing,
  analysisError,
  onRunAnalysis,
  onNavigate,
  onLoadSample,
}) => {
  if (!dataset || !profile) {
    return (
      <div className="space-y-8">
        {/* Hero Onboarding */}
        <div className="bg-white border border-slate-200 rounded-2xl p-8 lg:p-10">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold text-blue-700 tracking-wide">
              Automated Statistical Profiling · Gemini-Powered ML Advisory
            </p>
            <h1 className="text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight mt-3 text-balance">
              Turn raw CSV and Excel datasets into tailored machine learning strategies
            </h1>
            <p className="text-base text-slate-600 mt-4 leading-relaxed max-w-2xl">
              Upload any structured dataset to automatically inspect column types, missingness, duplicates, and outliers, generate interactive charts, and receive dynamic algorithm rankings and business insights grounded in your actual data.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <UploadCloud className="w-4 h-4" />
                Upload CSV or Excel Dataset
              </button>
              <button
                type="button"
                onClick={() => onLoadSample(SAMPLE_DATASETS[0])}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                Load Sample Retail Dataset
              </button>
            </div>
          </div>
        </div>

        {/* Workflow Pipeline Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              <UploadCloud className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">01. Dataset Ingestion</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Parse .csv, .xlsx, and .xls files with multi-sheet support, format validation, and searchable tabular preview.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">02. Automatic Profiling</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Detect numerical, categorical, date, and text fields, missingness, duplicate rows, IQR outliers, and inconsistencies.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">03. Algorithm Ranking</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Gemini evaluates target variables and ranks the top 3 ML algorithms per objective with preprocessing and trade-offs.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">04. Visuals & Insights</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Explore live bar, pie, line, distribution, missingness, and correlation charts alongside domain-specific business insights.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const topObjective = analysis?.algorithmObjectives?.[0];
  const topAlgorithm = topObjective?.recommendations?.[0];
  const topInsight = analysis?.businessInsights?.[0];

  return (
    <div className="space-y-6">
      {/* Active Dataset Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-blue-700">Active Dataset</span>
            <span aria-hidden="true">·</span>
            <span>{formatFileSize(dataset.fileSize)}</span>
            <span aria-hidden="true">·</span>
            <span>Sheet: {dataset.activeSheet}</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            {dataset.fileName}
          </h2>
          {analysis ? (
            <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
              <span className="font-medium text-slate-800">
                {analysis.datasetOverview.domain}:
              </span>{' '}
              {analysis.datasetOverview.summary}
            </p>
          ) : (
            <p className="text-sm text-slate-600 mt-2">
              Dataset profiling is complete. Run Gemini AI Analysis to generate tailored algorithm rankings and business insights.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Switch Dataset
          </button>
          <button
            type="button"
            onClick={onRunAnalysis}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            {isAnalyzing
              ? 'Analyzing...'
              : analysis
                ? 'Re-run AI Analysis'
                : 'Run Gemini Analysis'}
          </button>
        </div>
      </div>

      {analysisError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {analysisError}
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Dataset Dimensions</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {profile.totalRows.toLocaleString()} × {profile.totalColumns}
          </p>
          <p className="text-xs text-slate-500 mt-1">Rows by Columns</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Data Completeness</p>
          <p className="text-2xl font-semibold text-blue-700 tabular-nums mt-1">
            {profile.completenessPercentage.toFixed(1)}%
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {profile.totalMissingCells.toLocaleString()} missing cells
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Quality Diagnostics</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {profile.qualityIssues.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {profile.duplicateRows.toLocaleString()} duplicate rows
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">AI Objectives Found</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {analysis ? analysis.algorithmObjectives.length : 'Pending'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {analysis
              ? `${analysis.businessInsights.length} business insights`
              : 'Click Run Gemini Analysis'}
          </p>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-blue-700 text-xs font-semibold">
              <Database className="w-4 h-4" />
              <span>Profiling Summary</span>
            </div>
            <h3 className="text-base font-semibold text-slate-900 mt-2">
              Column Composition & Health
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Detected {profile.typeBreakdown.numerical} numerical,{' '}
              {profile.typeBreakdown.categorical} categorical, {profile.typeBreakdown.date} date, and{' '}
              {profile.typeBreakdown.text} text columns.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profiling')}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
          >
            Open Data Profiling <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-blue-700 text-xs font-semibold">
              <Cpu className="w-4 h-4" />
              <span>Top Recommended Model</span>
            </div>
            <h3 className="text-base font-semibold text-slate-900 mt-2">
              {topAlgorithm ? topAlgorithm.algorithmName : 'Awaiting Gemini Analysis'}
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {topObjective && topAlgorithm
                ? `Ranked #1 for ${topObjective.objectiveName} (${topObjective.paradigm}).`
                : 'Run Gemini Analysis to identify target variables and rank ML algorithms.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(analysis ? 'algorithms' : 'ai-analysis')}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
          >
            {analysis ? 'View Algorithm Rankings' : 'Go to AI Analysis'}{' '}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-blue-700 text-xs font-semibold">
              <Lightbulb className="w-4 h-4" />
              <span>Business Application</span>
            </div>
            <h3 className="text-base font-semibold text-slate-900 mt-2">
              {topInsight ? topInsight.applicationTitle : 'Interactive Charts Ready'}
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {topInsight
                ? topInsight.relevanceReason
                : 'Explore Bar, Pie, Line, Correlation Heatmap, Missing-Value, and Distribution charts built from your data.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(topInsight ? 'insights' : 'visualizations')}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
          >
            {topInsight ? 'Explore Business Insights' : 'Open Visualizations'}{' '}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Exploratory Shortcuts */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Explore Visual Diagnostics & Correlations
            </p>
            <p className="text-xs text-slate-500">
              {profile.topCorrelations[0]
                ? `Strongest linear correlation: ${profile.topCorrelations[0].colA} vs ${
                    profile.topCorrelations[0].colB
                  } (r = ${profile.topCorrelations[0].r.toFixed(2)})`
                : 'Inspect distributions, category shares, and missing values interactively.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('visualizations')}
          className="px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Open Charts
        </button>
      </div>
    </div>
  );
};

import React from 'react';
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  NavSection,
} from '../types/analytics';

interface AiAnalysisSectionProps {
  profile: DatasetProfile | null;
  analysis: GeminiAnalysisResult | null;
  isAnalyzing: boolean;
  analysisError: string | null;
  onRunAnalysis: () => void;
  onNavigate: (section: NavSection) => void;
}

export const AiAnalysisSection: React.FC<AiAnalysisSectionProps> = ({
  profile,
  analysis,
  isAnalyzing,
  analysisError,
  onRunAnalysis,
  onNavigate,
}) => {
  if (!profile) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4">
          <BrainCircuit className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">Upload a Dataset for AI Analysis</h3>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          Once your dataset is uploaded and profiled, Gemini will analyze its schema, identify target and input variables, and recommend statistical techniques.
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
            Gemini AI Analytical Assessment
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Dynamic schema understanding, variable role mapping, paradigm feasibility, and statistical methods for {profile.fileName}.
          </p>
        </div>
        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={isAnalyzing}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {isAnalyzing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Analyzing Dataset...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              {analysis ? 'Re-run AI Analysis' : 'Run Gemini Analysis'}
            </>
          )}
        </button>
      </div>

      {/* Error State */}
      {analysisError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Gemini Analysis Error</p>
              <p className="text-red-700 mt-0.5">{analysisError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRunAnalysis}
            className="px-3 py-1.5 text-xs font-medium text-red-800 bg-white border border-red-200 rounded-lg hover:bg-red-50 shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isAnalyzing && !analysis && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 animate-pulse">
            <div className="h-4 w-40 bg-slate-200 rounded" />
            <div className="h-6 w-2/3 bg-slate-200 rounded" />
            <div className="h-4 w-full bg-slate-100 rounded" />
            <div className="h-4 w-5/6 bg-slate-100 rounded" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
            <div className="h-36 bg-white border border-slate-200 rounded-xl p-5" />
            <div className="h-36 bg-white border border-slate-200 rounded-xl p-5" />
            <div className="h-36 bg-white border border-slate-200 rounded-xl p-5" />
          </div>
        </div>
      )}

      {/* Prompt to Run if Not Yet Analyzed */}
      {!analysis && !isAnalyzing && !analysisError && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h3 className="text-base font-semibold text-slate-900">
            Ready to Analyze {profile.fileName}
          </h3>
          <p className="text-sm text-slate-600 mt-1 max-w-lg mx-auto">
            Click "Run Gemini Analysis" to evaluate your {profile.totalColumns} columns, detect target variables, assess modeling approaches, and generate ranked algorithm recommendations.
          </p>
          <button
            type="button"
            onClick={onRunAnalysis}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Start Gemini Analysis
          </button>
        </div>
      )}

      {/* Populated Gemini Analysis */}
      {analysis && (
        <>
          {/* Dataset Understanding */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="border-b border-slate-100 pb-4">
              <p className="text-xs font-semibold text-blue-700">
                Detected Domain · {analysis.datasetOverview.domain}
              </p>
              <h3 className="text-lg font-semibold text-slate-900 mt-1">
                Dataset Structure & Analytical Readiness
              </h3>
              <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                {analysis.datasetOverview.summary}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
                  Key Structural Characteristics
                </h4>
                <ul className="space-y-2 text-sm text-slate-700">
                  {analysis.datasetOverview.dataCharacteristics.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
                  Modeling Readiness Assessment
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {analysis.datasetOverview.readinessAssessment}
                </p>
              </div>
            </div>
          </div>

          {/* Supported Analytical Paradigms */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                Analytical Approach Feasibility
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Evaluation of which machine learning and analytical paradigms are supported by this dataset.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-slate-200">
              {analysis.analyticalApproaches.map((item) => (
                <div key={item.approach} className="bg-white p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.approach}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium ${
                        item.supported ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    >
                      {item.supported ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      {item.suitability}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.justification}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Variable Roles */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Target Variables */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
                Recommended Target Variables
              </h3>
              <div className="divide-y divide-slate-100 mt-1">
                {analysis.variableRoles.targetVariables.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    No supervised target column identified (unsupervised / exploratory dataset).
                  </p>
                ) : (
                  analysis.variableRoles.targetVariables.map((t, idx) => (
                    <div key={`${t.column}-${idx}`} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-700">
                          {t.column}
                        </span>
                        <span className="text-xs text-slate-500">{t.taskType}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {t.rationale}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Input Variables */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
                Key Input Features
              </h3>
              <div className="divide-y divide-slate-100 mt-1 max-h-80 overflow-y-auto pr-1">
                {analysis.variableRoles.inputVariables.map((inp, idx) => (
                  <div key={`${inp.column}-${idx}`} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-slate-900">
                        {inp.column}
                      </span>
                      <span className="text-xs text-slate-500">{inp.featureType}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {inp.relevance}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Excluded / Leakage Variables */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
                Excluded or Leakage Risks
              </h3>
              <div className="divide-y divide-slate-100 mt-1">
                {analysis.variableRoles.excludedOrLeakageVariables.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    No identifier or leakage columns flagged for exclusion.
                  </p>
                ) : (
                  analysis.variableRoles.excludedOrLeakageVariables.map((ex, idx) => (
                    <div key={`${ex.column}-${idx}`} className="py-3">
                      <span className="font-mono text-xs font-medium text-amber-800">
                        {ex.column}
                      </span>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {ex.reason}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Statistical Techniques */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Recommended Statistical Techniques
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hypothesis tests, dimensionality checks, and exploratory statistics tailored to your columns.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('algorithms')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                View ML Algorithm Rankings →
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {analysis.statisticalTechniques.map((tech, idx) => (
                <div key={`${tech.techniqueName}-${idx}`} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-4">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {tech.techniqueName}
                    </h4>
                    <p className="text-xs font-mono text-blue-700 mt-1">
                      {tech.applicableColumns.join(' · ')}
                    </p>
                  </div>
                  <div className="lg:col-span-4">
                    <p className="text-xs font-medium text-slate-500">Purpose</p>
                    <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">
                      {tech.purpose}
                    </p>
                  </div>
                  <div className="lg:col-span-4">
                    <p className="text-xs font-medium text-slate-500">Interpretation Guidance</p>
                    <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">
                      {tech.interpretationGuidance}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

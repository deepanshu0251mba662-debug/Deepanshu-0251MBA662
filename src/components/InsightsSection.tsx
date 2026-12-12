import React from 'react';
import { Lightbulb, Sparkles, TrendingUp, Upload } from 'lucide-react';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  NavSection,
} from '../types/analytics';

interface InsightsSectionProps {
  profile: DatasetProfile | null;
  analysis: GeminiAnalysisResult | null;
  isAnalyzing: boolean;
  onRunAnalysis: () => void;
  onNavigate: (section: NavSection) => void;
}

export const InsightsSection: React.FC<InsightsSectionProps> = ({
  profile,
  analysis,
  isAnalyzing,
  onRunAnalysis,
  onNavigate,
}) => {
  if (!profile) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4">
          <Lightbulb className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">No Business Insights Generated Yet</h3>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          Upload a dataset to discover domain-relevant business applications, risk signals, and actionable strategies.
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

  if (!analysis) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4">
          <Sparkles className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">
          Generate Business Applications for {profile.fileName}
        </h3>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          Run Gemini AI Analysis to extract tailored business initiatives strictly grounded in the columns and distributions of your uploaded dataset.
        </p>
        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={isAnalyzing}
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          {isAnalyzing ? 'Analyzing Dataset...' : 'Run Gemini Analysis'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
          Business Insights & Applications
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Practical business initiatives selected strictly for the {analysis.datasetOverview.domain} domain in {profile.fileName}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {analysis.businessInsights.map((insight, idx) => (
          <article
            key={`${insight.applicationTitle}-${idx}`}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-blue-700">{insight.businessDomain}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-500 truncate">
                  {insight.keyColumns.join(', ')}
                </span>
              </div>

              <h3 className="text-lg font-semibold text-slate-900">
                {insight.applicationTitle}
              </h3>

              <p className="text-sm text-slate-700 leading-relaxed">
                {insight.relevanceReason}
              </p>

              <div className="pt-2">
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Actionable Implementation Steps
                </p>
                <ul className="space-y-1.5 text-sm text-slate-600">
                  {insight.actionableSteps.map((step, sIdx) => (
                    <li key={sIdx} className="leading-relaxed">
                      • {step}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs">
              <TrendingUp className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-800">Expected Impact: </span>
                <span className="text-slate-600">{insight.expectedImpact}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

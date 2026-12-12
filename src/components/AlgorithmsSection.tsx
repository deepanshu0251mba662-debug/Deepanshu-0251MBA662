import React, { useState } from 'react';
import { Award, Cpu, Sparkles, Upload } from 'lucide-react';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  NavSection,
} from '../types/analytics';

interface AlgorithmsSectionProps {
  profile: DatasetProfile | null;
  analysis: GeminiAnalysisResult | null;
  isAnalyzing: boolean;
  onRunAnalysis: () => void;
  onNavigate: (section: NavSection) => void;
}

function getRankLabel(rank: number): string {
  if (rank === 1) return '1st Ranked';
  if (rank === 2) return '2nd Ranked';
  if (rank === 3) return '3rd Ranked';
  return `Rank ${rank}`;
}

export const AlgorithmsSection: React.FC<AlgorithmsSectionProps> = ({
  profile,
  analysis,
  isAnalyzing,
  onRunAnalysis,
  onNavigate,
}) => {
  const [selectedObjectiveIdx, setSelectedObjectiveIdx] = useState<number | 'all'>('all');

  if (!profile) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4">
          <Cpu className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">No Algorithm Recommendations Yet</h3>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          Upload a dataset and run Gemini analysis to receive ranked ML algorithm recommendations tailored to each analytical objective.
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
          Generate Algorithm Rankings for {profile.fileName}
        </h3>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          Run Gemini AI Analysis to dynamically match your dataset's columns, scale, and statistical structure to the top-ranked machine learning models.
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

  const objectives = analysis.algorithmObjectives;
  const visibleObjectives =
    selectedObjectiveIdx === 'all'
      ? objectives
      : objectives[selectedObjectiveIdx]
        ? [objectives[selectedObjectiveIdx]]
        : objectives;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Algorithm Recommendation Dashboard
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Dynamic model rankings, preprocessing requirements, trade-offs, and expected outcomes for {profile.fileName}.
          </p>
        </div>

        {/* Objective Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setSelectedObjectiveIdx('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedObjectiveIdx === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Objectives ({objectives.length})
          </button>
          {objectives.map((obj, idx) => (
            <button
              key={`${obj.objectiveName}-${idx}`}
              type="button"
              onClick={() => setSelectedObjectiveIdx(idx)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[200px] truncate ${
                selectedObjectiveIdx === idx
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title={obj.objectiveName}
            >
              {obj.objectiveName}
            </button>
          ))}
        </div>
      </div>

      {/* Objectives & Ranked Models */}
      <div className="space-y-8">
        {visibleObjectives.map((obj, objIdx) => {
          const sortedRecs = [...obj.recommendations].sort((a, b) => a.rank - b.rank);
          return (
            <section
              key={`${obj.objectiveName}-${objIdx}`}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              {/* Objective Header */}
              <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-blue-700">{obj.paradigm}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Target:{' '}
                      <span className="font-mono text-slate-800">{obj.targetColumn}</span>
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mt-1">
                    {obj.objectiveName}
                  </h3>
                </div>
                <div className="text-xs text-slate-600">
                  <span className="text-slate-500">Evaluation metrics: </span>
                  <span className="font-mono text-slate-800">
                    {obj.evaluationMetrics.join(' · ')}
                  </span>
                </div>
              </div>

              {/* Ranked Algorithms */}
              <div className="divide-y divide-slate-200">
                {sortedRecs.map((rec) => {
                  const isFirst = rec.rank === 1;
                  return (
                    <div
                      key={`${rec.algorithmName}-${rec.rank}`}
                      className={`p-6 space-y-5 ${isFirst ? 'bg-blue-50/20' : 'bg-white'}`}
                    >
                      {/* Top Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums px-2.5 py-1 rounded-md border ${
                              isFirst
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            {isFirst && <Award className="w-3.5 h-3.5" />}
                            {getRankLabel(rec.rank)}
                          </span>
                          <h4 className="text-base font-bold text-slate-900">
                            {rec.algorithmName}
                          </h4>
                        </div>
                        <span className="text-xs font-medium text-blue-700">
                          {rec.suitabilitySummary}
                        </span>
                      </div>

                      {/* Reason & Expected Outcomes */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div>
                          <p className="text-xs font-semibold text-slate-500">
                            Reason for Recommendation
                          </p>
                          <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                            {rec.reasonForRecommendation}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-500">
                            Expected Analytical Outcomes
                          </p>
                          <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                            {rec.expectedOutcomes}
                          </p>
                        </div>
                      </div>

                      {/* Preprocessing, Advantages, Limitations */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-3 border-t border-slate-100">
                        <div>
                          <p className="text-xs font-semibold text-slate-700 mb-2">
                            Required Preprocessing
                          </p>
                          <ul className="space-y-1.5 text-xs text-slate-600">
                            {rec.requiredPreprocessing.map((step, i) => (
                              <li key={i} className="leading-relaxed">
                                • {step}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-emerald-800 mb-2">
                            Advantages
                          </p>
                          <ul className="space-y-1.5 text-xs text-slate-600">
                            {rec.advantages.map((adv, i) => (
                              <li key={i} className="leading-relaxed">
                                • {adv}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-amber-800 mb-2">
                            Limitations
                          </p>
                          <ul className="space-y-1.5 text-xs text-slate-600">
                            {rec.limitations.map((lim, i) => (
                              <li key={i} className="leading-relaxed">
                                • {lim}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};

import { useCallback, useState } from 'react';
import {
  BarChart3,
  BrainCircuit,
  Cpu,
  Database,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { AiAnalysisSection } from './components/AiAnalysisSection';
import { AlgorithmsSection } from './components/AlgorithmsSection';
import { InsightsSection } from './components/InsightsSection';
import { OverviewSection } from './components/OverviewSection';
import { ProfilingSection } from './components/ProfilingSection';
import { UploadSection } from './components/UploadSection';
import { VisualizationsSection } from './components/VisualizationsSection';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  NavSection,
  ParsedDataset,
} from './types/analytics';
import { parseCsvText, parseDatasetFile } from './utils/datasetParser';
import { profileDataset } from './utils/datasetProfiler';
import type { SampleDatasetMeta } from './utils/sampleDatasets';

interface NavItem {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Dataset', icon: UploadCloud },
  { id: 'profiling', label: 'Data Profiling', icon: Database },
  { id: 'ai-analysis', label: 'AI Analysis', icon: BrainCircuit },
  { id: 'algorithms', label: 'Algorithm Advisor', icon: Cpu },
  { id: 'insights', label: 'Business Insights', icon: Lightbulb },
  { id: 'visualizations', label: 'Visualizations', icon: BarChart3 },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [analysis, setAnalysis] = useState<GeminiAnalysisResult | null>(null);

  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const executeGeminiAnalysis = useCallback(async (targetProfile: DatasetProfile) => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: targetProfile }),
      });

      const payload = (await response.json()) as {
        analysis?: GeminiAnalysisResult;
        error?: string;
      };

      if (!response.ok || !payload.analysis) {
        throw new Error(
          payload.error || `Server returned HTTP ${response.status} while analyzing dataset.`
        );
      }

      setAnalysis(payload.analysis);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to connect to the Gemini analysis service.';
      setAnalysisError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const handleParsedDataset = useCallback(
    (parsed: ParsedDataset) => {
      const computedProfile = profileDataset(parsed);
      setDataset(parsed);
      setProfile(computedProfile);
      setAnalysis(null);
      setAnalysisError(null);
      void executeGeminiAnalysis(computedProfile);
    },
    [executeGeminiAnalysis]
  );

  const handleFileUpload = useCallback(
    async (file: File) => {
      setIsParsing(true);
      setParseError(null);
      try {
        const parsed = await parseDatasetFile(file);
        setSourceFile(file);
        handleParsedDataset(parsed);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to parse the uploaded file.';
        setParseError(msg);
      } finally {
        setIsParsing(false);
      }
    },
    [handleParsedDataset]
  );

  const handleSheetChange = useCallback(
    async (sheetName: string) => {
      if (!sourceFile) return;
      setIsParsing(true);
      setParseError(null);
      try {
        const parsed = await parseDatasetFile(sourceFile, sheetName);
        handleParsedDataset(parsed);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : `Unable to read worksheet "${sheetName}".`;
        setParseError(msg);
      } finally {
        setIsParsing(false);
      }
    },
    [sourceFile, handleParsedDataset]
  );

  const handleLoadSample = useCallback(
    async (sample: SampleDatasetMeta) => {
      setIsParsing(true);
      setParseError(null);
      setSourceFile(null);
      try {
        const csvText = sample.generateCsv();
        const parsed = await parseCsvText(csvText, sample.fileName);
        handleParsedDataset(parsed);
        if (activeSection === 'overview') {
          setActiveSection('upload');
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to load sample dataset.';
        setParseError(msg);
      } finally {
        setIsParsing(false);
      }
    },
    [handleParsedDataset, activeSection]
  );

  const handleRunAnalysis = useCallback(() => {
    if (!profile) {
      setActiveSection('upload');
      return;
    }
    void executeGeminiAnalysis(profile);
  }, [profile, executeGeminiAnalysis]);

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activeSection)?.label ?? 'Overview';

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => navigateTo('overview')}
            className="text-left cursor-pointer whitespace-nowrap"
          >
            <span className="text-base font-bold tracking-tight text-slate-900">
              AI Data Analytics Advisor
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Dataset Summary in Sidebar Footer */}
        <div className="p-4 border-t border-slate-200 text-xs">
          {profile ? (
            <div className="space-y-1">
              <p className="font-semibold text-slate-900 truncate" title={profile.fileName}>
                {profile.fileName}
              </p>
              <p className="text-slate-500 tabular-nums">
                {profile.totalRows.toLocaleString()} rows · {profile.totalColumns} cols
              </p>
              <p className="text-blue-700 font-medium">
                {isAnalyzing
                  ? 'Gemini analyzing...'
                  : analysis
                    ? `${analysis.algorithmObjectives.length} objectives ready`
                    : analysisError
                      ? 'Analysis needs retry'
                      : 'Profiled'}
              </p>
            </div>
          ) : (
            <p className="text-slate-500">No dataset loaded yet</p>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                Workspace
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {profile ? (
              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isAnalyzing
                  ? 'Analyzing...'
                  : analysis
                    ? 'Refresh AI Analysis'
                    : 'Run Gemini Analysis'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateTo('upload')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Upload Dataset
              </button>
            )}
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeSection === 'overview' && (
            <OverviewSection
              dataset={dataset}
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              analysisError={analysisError}
              onRunAnalysis={handleRunAnalysis}
              onNavigate={navigateTo}
              onLoadSample={handleLoadSample}
            />
          )}

          {activeSection === 'upload' && (
            <UploadSection
              dataset={dataset}
              profile={profile}
              isParsing={isParsing}
              isAnalyzing={isAnalyzing}
              parseError={parseError}
              onFileUpload={handleFileUpload}
              onSheetChange={handleSheetChange}
              onLoadSample={handleLoadSample}
              onRunAnalysis={() => {
                handleRunAnalysis();
                navigateTo('ai-analysis');
              }}
              onNavigate={navigateTo}
            />
          )}

          {activeSection === 'profiling' && (
            <ProfilingSection profile={profile} onNavigate={navigateTo} />
          )}

          {activeSection === 'ai-analysis' && (
            <AiAnalysisSection
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              analysisError={analysisError}
              onRunAnalysis={handleRunAnalysis}
              onNavigate={navigateTo}
            />
          )}

          {activeSection === 'algorithms' && (
            <AlgorithmsSection
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              onRunAnalysis={handleRunAnalysis}
              onNavigate={navigateTo}
            />
          )}

          {activeSection === 'insights' && (
            <InsightsSection
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              onRunAnalysis={handleRunAnalysis}
              onNavigate={navigateTo}
            />
          )}

          {activeSection === 'visualizations' && (
            <VisualizationsSection
              dataset={dataset}
              profile={profile}
              onNavigate={navigateTo}
            />
          )}
        </main>
      </div>
    </div>
  );
}

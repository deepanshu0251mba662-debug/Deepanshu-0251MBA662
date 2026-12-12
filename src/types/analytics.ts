export type ColumnDataType = 'numerical' | 'categorical' | 'date' | 'text';

export interface ParsedDataset {
  fileName: string;
  fileSize: number;
  fileType: 'csv' | 'xlsx' | 'xls';
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  rows: Record<string, string | number | boolean | null>[];
  totalRows: number;
  totalColumns: number;
  truncatedForMemory?: boolean;
}

export interface NumericStats {
  min: number;
  q1: number;
  median: number;
  mean: number;
  q3: number;
  max: number;
  stdDev: number;
  iqr: number;
  skewness: number;
  zeroCount: number;
  negativeCount: number;
}

export interface OutlierInfo {
  count: number;
  percentage: number;
  lowerFence: number;
  upperFence: number;
  sampleValues: number[];
}

export interface DateStats {
  earliest: string;
  latest: string;
  spanDays: number;
  validCount: number;
}

export interface TextStats {
  minLength: number;
  avgLength: number;
  maxLength: number;
  avgWords: number;
}

export interface InconsistencyFinding {
  type: 'mixed_types' | 'casing' | 'whitespace' | 'placeholder_nulls';
  description: string;
  count: number;
}

export interface ValueFrequency {
  value: string;
  count: number;
  percentage: number;
}

export interface ColumnProfile {
  name: string;
  dataType: ColumnDataType;
  nonNullCount: number;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  uniquePercentage: number;
  topValues: ValueFrequency[];
  numericStats?: NumericStats;
  outliers?: OutlierInfo;
  dateStats?: DateStats;
  textStats?: TextStats;
  inconsistencies: InconsistencyFinding[];
  preprocessingNeeded: string[];
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  r: number;
}

export interface CorrelationMatrix {
  columns: string[];
  matrix: number[][];
}

export interface DataQualityIssue {
  severity: 'high' | 'medium' | 'low';
  column: string;
  category: string;
  message: string;
  recommendation: string;
}

export interface DatasetProfile {
  fileName: string;
  fileSize: number;
  activeSheet: string;
  totalRows: number;
  totalColumns: number;
  totalCells: number;
  totalMissingCells: number;
  completenessPercentage: number;
  duplicateRows: number;
  duplicatePercentage: number;
  typeBreakdown: Record<ColumnDataType, number>;
  columns: ColumnProfile[];
  correlationMatrix: CorrelationMatrix;
  topCorrelations: CorrelationPair[];
  qualityIssues: DataQualityIssue[];
  sampleRows: Record<string, string | number | boolean | null>[];
}

export interface AnalyticalApproachSupport {
  approach: string;
  supported: boolean;
  suitability: 'High' | 'Moderate' | 'Low' | 'Not Applicable';
  justification: string;
}

export interface TargetVariableCandidate {
  column: string;
  taskType: string;
  rationale: string;
}

export interface InputVariableCandidate {
  column: string;
  featureType: string;
  relevance: string;
}

export interface ExcludedVariableCandidate {
  column: string;
  reason: string;
}

export interface AlgorithmRecommendationItem {
  rank: number;
  algorithmName: string;
  suitabilitySummary: string;
  reasonForRecommendation: string;
  requiredPreprocessing: string[];
  advantages: string[];
  limitations: string[];
  expectedOutcomes: string;
}

export interface ObjectiveRecommendationGroup {
  objectiveName: string;
  paradigm: string;
  targetColumn: string;
  evaluationMetrics: string[];
  recommendations: AlgorithmRecommendationItem[];
}

export interface StatisticalTechniqueItem {
  techniqueName: string;
  purpose: string;
  applicableColumns: string[];
  interpretationGuidance: string;
}

export interface BusinessInsightItem {
  applicationTitle: string;
  businessDomain: string;
  relevanceReason: string;
  keyColumns: string[];
  actionableSteps: string[];
  expectedImpact: string;
}

export interface GeminiAnalysisResult {
  datasetOverview: {
    domain: string;
    summary: string;
    dataCharacteristics: string[];
    readinessAssessment: string;
  };
  analyticalApproaches: AnalyticalApproachSupport[];
  variableRoles: {
    targetVariables: TargetVariableCandidate[];
    inputVariables: InputVariableCandidate[];
    excludedOrLeakageVariables: ExcludedVariableCandidate[];
  };
  algorithmObjectives: ObjectiveRecommendationGroup[];
  statisticalTechniques: StatisticalTechniqueItem[];
  businessInsights: BusinessInsightItem[];
}

export type NavSection =
  | 'overview'
  | 'upload'
  | 'profiling'
  | 'ai-analysis'
  | 'algorithms'
  | 'insights'
  | 'visualizations';

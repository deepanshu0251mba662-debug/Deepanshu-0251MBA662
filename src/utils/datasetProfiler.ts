import type {
  ColumnDataType,
  ColumnProfile,
  CorrelationMatrix,
  CorrelationPair,
  DataQualityIssue,
  DatasetProfile,
  InconsistencyFinding,
  NumericStats,
  OutlierInfo,
  ParsedDataset,
  ValueFrequency,
} from '../types/analytics';

const PLACEHOLDER_NULLS = new Set([
  'na',
  'n/a',
  'null',
  'none',
  'nan',
  'nil',
  '-',
  '--',
  '?',
  'unknown',
  'missing',
  'undefined',
]);

export function parseNumericCandidate(val: unknown): number | null {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;

  // Reject obvious date patterns like 2024-01-15 or 01/15/2024
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed) || /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(trimmed)) {
    return null;
  }

  // Handle currency symbols, commas, and trailing percent
  const cleaned = trimmed.replace(/^[$€£¥₹]\s*/, '').replace(/,/g, '').replace(/%$/, '');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseDateCandidate(val: unknown): number | null {
  if (typeof val === 'number') return null;
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (trimmed.length < 6 || trimmed.length > 32) return null;

  // Must resemble a date string rather than a plain word or pure number
  const looksLikeDate =
    /^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed) ||
    /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(trimmed) ||
    /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}/.test(trimmed) ||
    /^\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}/.test(trimmed);

  if (!looksLikeDate) return null;
  const ts = Date.parse(trimmed);
  if (Number.isNaN(ts)) return null;
  // Reasonable year guard (1900 to 2100)
  const year = new Date(ts).getUTCFullYear();
  if (year < 1900 || year > 2100) return null;
  return ts;
}

function isPlaceholderNull(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    return trimmed === '' || PLACEHOLDER_NULLS.has(trimmed);
  }
  return false;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function computeNumericStats(values: number[]): { stats: NumericStats; outliers: OutlierInfo } {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const min = sorted[0];
  const max = sorted[n - 1];
  const q1 = quantile(sorted, 0.25);
  const median = quantile(sorted, 0.5);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;

  let sum = 0;
  let zeroCount = 0;
  let negativeCount = 0;
  for (let i = 0; i < n; i++) {
    const v = sorted[i];
    sum += v;
    if (v === 0) zeroCount++;
    if (v < 0) negativeCount++;
  }
  const mean = sum / n;

  let sqDiffSum = 0;
  let cubeDiffSum = 0;
  for (let i = 0; i < n; i++) {
    const diff = sorted[i] - mean;
    sqDiffSum += diff * diff;
    cubeDiffSum += diff * diff * diff;
  }
  const variance = n > 1 ? sqDiffSum / (n - 1) : 0;
  const stdDev = Math.sqrt(variance);
  const skewness = stdDev > 0 && n > 2 ? cubeDiffSum / n / Math.pow(stdDev, 3) : 0;

  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const outlierSamples: number[] = [];
  let outlierCount = 0;

  if (iqr > 0) {
    for (let i = 0; i < n; i++) {
      const v = sorted[i];
      if (v < lowerFence || v > upperFence) {
        outlierCount++;
        if (outlierSamples.length < 6) {
          outlierSamples.push(v);
        }
      }
    }
  }

  return {
    stats: {
      min,
      q1,
      median,
      mean,
      q3,
      max,
      stdDev,
      iqr,
      skewness,
      zeroCount,
      negativeCount,
    },
    outliers: {
      count: outlierCount,
      percentage: (outlierCount / n) * 100,
      lowerFence,
      upperFence,
      sampleValues: outlierSamples,
    },
  };
}

function computePearson(x: number[], y: number[]): number {
  const n = x.length;
  if (n < 3) return 0;

  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += y[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return 0;
  const r = num / denom;
  return Math.max(-1, Math.min(1, r));
}

export function profileDataset(dataset: ParsedDataset): DatasetProfile {
  const { headers, rows, totalRows, totalColumns } = dataset;

  // 1. Exact duplicate row detection
  const seenRowKeys = new Set<string>();
  let duplicateRows = 0;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    let key = '';
    for (let c = 0; c < headers.length; c++) {
      const val = row[headers[c]];
      key += (val === null || val === undefined ? '\u0000' : String(val).trim()) + '\u0001';
    }
    if (seenRowKeys.has(key)) {
      duplicateRows++;
    } else {
      seenRowKeys.add(key);
    }
  }

  // 2. Column-by-column profiling
  let totalMissingCells = 0;
  const typeBreakdown: Record<ColumnDataType, number> = {
    numerical: 0,
    categorical: 0,
    date: 0,
    text: 0,
  };

  const columnProfiles: ColumnProfile[] = [];
  const numericSeriesMap = new Map<string, (number | null)[]>();
  const qualityIssues: DataQualityIssue[] = [];

  if (duplicateRows > 0) {
    qualityIssues.push({
      severity: duplicateRows / Math.max(1, totalRows) > 0.05 ? 'high' : 'medium',
      column: 'All Columns',
      category: 'Duplicate Records',
      message: `${duplicateRows.toLocaleString()} exact duplicate rows detected (${((duplicateRows / totalRows) * 100).toFixed(1)}%).`,
      recommendation: 'Deduplicate identical rows prior to model training to prevent data leakage and inflated accuracy.',
    });
  }

  for (let c = 0; c < headers.length; c++) {
    const colName = headers[c];
    let missingCount = 0;
    let placeholderNullCount = 0;
    let whitespaceCount = 0;
    let numericValidCount = 0;
    let dateValidCount = 0;

    const valueCounts = new Map<string, number>();
    const lowerToVariants = new Map<string, Set<string>>();
    const numericValues: number[] = [];
    const numericAligned: (number | null)[] = new Array(rows.length);
    const dateTimestamps: number[] = [];
    const textLengths: number[] = [];
    const wordCounts: number[] = [];

    for (let r = 0; r < rows.length; r++) {
      const rawVal = rows[r][colName];
      numericAligned[r] = null;

      if (rawVal === null || rawVal === undefined) {
        missingCount++;
        continue;
      }

      if (typeof rawVal === 'string') {
        if (rawVal !== rawVal.trim()) {
          whitespaceCount++;
        }
        const trimmed = rawVal.trim();
        if (isPlaceholderNull(trimmed)) {
          missingCount++;
          if (trimmed !== '') placeholderNullCount++;
          continue;
        }
      }

      const strKey = String(rawVal).trim();
      valueCounts.set(strKey, (valueCounts.get(strKey) ?? 0) + 1);

      const lowerKey = strKey.toLowerCase();
      let variants = lowerToVariants.get(lowerKey);
      if (!variants) {
        variants = new Set<string>();
        lowerToVariants.set(lowerKey, variants);
      }
      variants.add(strKey);

      const numCandidate = parseNumericCandidate(rawVal);
      if (numCandidate !== null) {
        numericValidCount++;
        numericValues.push(numCandidate);
        numericAligned[r] = numCandidate;
      } else {
        const dateCandidate = parseDateCandidate(rawVal);
        if (dateCandidate !== null) {
          dateValidCount++;
          dateTimestamps.push(dateCandidate);
        }
      }

      textLengths.push(strKey.length);
      wordCounts.push(strKey.split(/\s+/).filter(Boolean).length);
    }

    totalMissingCells += missingCount;
    const nonNullCount = totalRows - missingCount;
    const missingPercentage = totalRows > 0 ? (missingCount / totalRows) * 100 : 0;
    const uniqueCount = valueCounts.size;
    const uniquePercentage = nonNullCount > 0 ? (uniqueCount / nonNullCount) * 100 : 0;

    // Infer semantic type
    let dataType: ColumnDataType = 'categorical';
    if (nonNullCount > 0) {
      const numRatio = numericValidCount / nonNullCount;
      const dateRatio = dateValidCount / nonNullCount;

      if (numRatio >= 0.85) {
        dataType = 'numerical';
      } else if (dateRatio >= 0.8) {
        dataType = 'date';
      } else {
        let lenSum = 0;
        let wordSum = 0;
        for (let i = 0; i < textLengths.length; i++) {
          lenSum += textLengths[i];
          wordSum += wordCounts[i];
        }
        const avgLen = textLengths.length > 0 ? lenSum / textLengths.length : 0;
        const avgWords = wordCounts.length > 0 ? wordSum / wordCounts.length : 0;

        if (
          (uniquePercentage > 65 && nonNullCount > 25 && (avgLen > 24 || avgWords > 3)) ||
          avgLen > 45 ||
          avgWords > 6
        ) {
          dataType = 'text';
        } else {
          dataType = 'categorical';
        }
      }
    }

    typeBreakdown[dataType]++;

    // Top frequent values
    const sortedEntries = Array.from(valueCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const topValues: ValueFrequency[] = sortedEntries.map(([value, count]) => ({
      value,
      count,
      percentage: nonNullCount > 0 ? (count / nonNullCount) * 100 : 0,
    }));

    // Inconsistencies detection
    const inconsistencies: InconsistencyFinding[] = [];
    if (placeholderNullCount > 0) {
      inconsistencies.push({
        type: 'placeholder_nulls',
        description: `${placeholderNullCount} placeholder string(s) (e.g., "N/A", "-", "unknown") treated as missing.`,
        count: placeholderNullCount,
      });
    }
    if (whitespaceCount > 0) {
      inconsistencies.push({
        type: 'whitespace',
        description: `${whitespaceCount} value(s) contain leading or trailing whitespace.`,
        count: whitespaceCount,
      });
    }
    if (dataType === 'numerical' && nonNullCount > numericValidCount) {
      const nonNumericCount = nonNullCount - numericValidCount;
      inconsistencies.push({
        type: 'mixed_types',
        description: `${nonNumericCount} non-numeric string value(s) mixed inside a numerical column.`,
        count: nonNumericCount,
      });
    }
    if (dataType === 'date' && nonNullCount > dateValidCount) {
      const invalidDateCount = nonNullCount - dateValidCount;
      inconsistencies.push({
        type: 'mixed_types',
        description: `${invalidDateCount} unparseable value(s) mixed inside a date column.`,
        count: invalidDateCount,
      });
    }

    if (dataType === 'categorical') {
      let casingCollisions = 0;
      lowerToVariants.forEach((variants) => {
        if (variants.size > 1) casingCollisions++;
      });
      if (casingCollisions > 0) {
        inconsistencies.push({
          type: 'casing',
          description: `${casingCollisions} category label(s) appear with inconsistent capitalization (e.g., "Male" vs "male").`,
          count: casingCollisions,
        });
      }
    }

    const preprocessingNeeded: string[] = [];
    let numericStats: NumericStats | undefined;
    let outliers: OutlierInfo | undefined;
    let dateStats: ColumnProfile['dateStats'];
    let textStats: ColumnProfile['textStats'];

    if (dataType === 'numerical' && numericValues.length > 0) {
      const computed = computeNumericStats(numericValues);
      numericStats = computed.stats;
      outliers = computed.outliers;
      numericSeriesMap.set(colName, numericAligned);

      if (outliers.count > 0 && outliers.percentage >= 1) {
        preprocessingNeeded.push('Outlier capping or robust scaling');
      }
      if (Math.abs(numericStats.skewness) > 1.2) {
        preprocessingNeeded.push('Log / Yeo-Johnson skew transform');
      }
    } else if (dataType === 'date' && dateTimestamps.length > 0) {
      let minTs = dateTimestamps[0];
      let maxTs = dateTimestamps[0];
      for (let i = 1; i < dateTimestamps.length; i++) {
        if (dateTimestamps[i] < minTs) minTs = dateTimestamps[i];
        if (dateTimestamps[i] > maxTs) maxTs = dateTimestamps[i];
      }
      dateStats = {
        earliest: new Date(minTs).toISOString().slice(0, 10),
        latest: new Date(maxTs).toISOString().slice(0, 10),
        spanDays: Math.round((maxTs - minTs) / (1000 * 60 * 60 * 24)),
        validCount: dateTimestamps.length,
      };
      preprocessingNeeded.push('Extract temporal features (year, month, weekday, lag)');
    } else if (textLengths.length > 0) {
      let minLen = textLengths[0];
      let maxLen = textLengths[0];
      let sumLen = 0;
      let sumWords = 0;
      for (let i = 0; i < textLengths.length; i++) {
        if (textLengths[i] < minLen) minLen = textLengths[i];
        if (textLengths[i] > maxLen) maxLen = textLengths[i];
        sumLen += textLengths[i];
        sumWords += wordCounts[i];
      }
      textStats = {
        minLength: minLen,
        avgLength: sumLen / textLengths.length,
        maxLength: maxLen,
        avgWords: sumWords / wordCounts.length,
      };
      if (dataType === 'categorical') {
        if (uniqueCount <= 12) {
          preprocessingNeeded.push('One-Hot / Dummy encoding');
        } else {
          preprocessingNeeded.push('Target / Frequency / CatBoost encoding');
        }
      } else {
        preprocessingNeeded.push('Text normalization + TF-IDF or embeddings');
      }
    }

    if (missingPercentage > 0 && missingPercentage <= 40) {
      preprocessingNeeded.push(
        dataType === 'numerical' ? 'Median/KNN imputation' : 'Mode or "Missing" category imputation'
      );
    } else if (missingPercentage > 40) {
      preprocessingNeeded.push('Consider dropping or adding missingness indicator');
    }

    if (inconsistencies.length > 0) {
      preprocessingNeeded.push('Standardize format / strip whitespace / coerce types');
    }

    // Quality issues per column
    if (missingPercentage >= 30) {
      qualityIssues.push({
        severity: 'high',
        column: colName,
        category: 'High Missingness',
        message: `${missingPercentage.toFixed(1)}% missing values (${missingCount.toLocaleString()} rows).`,
        recommendation: 'Evaluate dropping the column or modeling missingness explicitly as a separate signal.',
      });
    } else if (missingPercentage > 0) {
      qualityIssues.push({
        severity: 'low',
        column: colName,
        category: 'Missing Values',
        message: `${missingPercentage.toFixed(1)}% missing values (${missingCount.toLocaleString()} rows).`,
        recommendation:
          dataType === 'numerical'
            ? 'Impute with median or iterative model-based imputation.'
            : 'Impute with mode or explicit "Unknown" category.',
      });
    }

    if (uniqueCount <= 1 && nonNullCount > 0) {
      qualityIssues.push({
        severity: 'medium',
        column: colName,
        category: 'Zero Variance',
        message: 'Column contains only a single constant value across all rows.',
        recommendation: 'Drop this zero-variance column as it provides no predictive signal.',
      });
    }

    if (outliers && outliers.count > 0 && outliers.percentage >= 3) {
      qualityIssues.push({
        severity: 'medium',
        column: colName,
        category: 'Statistical Outliers',
        message: `${outliers.count.toLocaleString()} IQR outliers (${outliers.percentage.toFixed(1)}% of values).`,
        recommendation: 'Inspect extreme values for measurement errors; consider winsorization or tree-based models.',
      });
    }

    for (const inc of inconsistencies) {
      qualityIssues.push({
        severity: inc.type === 'mixed_types' ? 'high' : 'medium',
        column: colName,
        category: 'Data Inconsistency',
        message: inc.description,
        recommendation: 'Clean and standardize values before feature engineering.',
      });
    }

    columnProfiles.push({
      name: colName,
      dataType,
      nonNullCount,
      missingCount,
      missingPercentage,
      uniqueCount,
      uniquePercentage,
      topValues,
      numericStats,
      outliers,
      dateStats,
      textStats,
      inconsistencies,
      preprocessingNeeded,
    });
  }

  // 3. Pairwise Correlation Matrix for numerical columns
  const numericCols = columnProfiles
    .filter((c) => c.dataType === 'numerical' && c.numericStats && c.numericStats.stdDev > 0)
    .slice(0, 12)
    .map((c) => c.name);

  const matrix: number[][] = Array.from({ length: numericCols.length }, () =>
    new Array(numericCols.length).fill(0)
  );
  const topCorrelations: CorrelationPair[] = [];

  for (let i = 0; i < numericCols.length; i++) {
    matrix[i][i] = 1;
    const seriesA = numericSeriesMap.get(numericCols[i])!;
    for (let j = i + 1; j < numericCols.length; j++) {
      const seriesB = numericSeriesMap.get(numericCols[j])!;
      const validA: number[] = [];
      const validB: number[] = [];
      for (let r = 0; r < rows.length; r++) {
        const a = seriesA[r];
        const b = seriesB[r];
        if (a !== null && b !== null) {
          validA.push(a);
          validB.push(b);
        }
      }
      const rVal = computePearson(validA, validB);
      matrix[i][j] = rVal;
      matrix[j][i] = rVal;
      topCorrelations.push({
        colA: numericCols[i],
        colB: numericCols[j],
        r: rVal,
      });
    }
  }

  topCorrelations.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

  const correlationMatrix: CorrelationMatrix = {
    columns: numericCols,
    matrix,
  };

  const totalCells = totalRows * totalColumns;
  const completenessPercentage =
    totalCells > 0 ? ((totalCells - totalMissingCells) / totalCells) * 100 : 100;

  // Representative sample rows (evenly spaced across dataset)
  const sampleRows: Record<string, string | number | boolean | null>[] = [];
  const sampleTarget = Math.min(15, rows.length);
  if (sampleTarget > 0) {
    const step = rows.length / sampleTarget;
    for (let i = 0; i < sampleTarget; i++) {
      const idx = Math.min(rows.length - 1, Math.floor(i * step));
      sampleRows.push(rows[idx]);
    }
  }

  // Sort quality issues by severity
  const severityOrder = { high: 0, medium: 1, low: 2 };
  qualityIssues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return {
    fileName: dataset.fileName,
    fileSize: dataset.fileSize,
    activeSheet: dataset.activeSheet,
    totalRows,
    totalColumns,
    totalCells,
    totalMissingCells,
    completenessPercentage,
    duplicateRows,
    duplicatePercentage: totalRows > 0 ? (duplicateRows / totalRows) * 100 : 0,
    typeBreakdown,
    columns: columnProfiles,
    correlationMatrix,
    topCorrelations,
    qualityIssues,
    sampleRows,
  };
}

import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';
import type { DatasetProfile, GeminiAnalysisResult } from './src/types/analytics.js';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    datasetOverview: {
      type: Type.OBJECT,
      properties: {
        domain: {
          type: Type.STRING,
          description: 'Detected domain or industry context of the dataset (e.g., Retail Sales, Telecom Churn, Healthcare Diagnostics).',
        },
        summary: {
          type: Type.STRING,
          description: 'Comprehensive 2-3 sentence summary of the dataset structure, granularity, and analytical potential.',
        },
        dataCharacteristics: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3 to 5 key structural and statistical observations referencing actual column names and values.',
        },
        readinessAssessment: {
          type: Type.STRING,
          description: 'Assessment of data quality, missingness, outliers, and readiness for modeling.',
        },
      },
      required: ['domain', 'summary', 'dataCharacteristics', 'readinessAssessment'],
    },
    analyticalApproaches: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          approach: {
            type: Type.STRING,
            description: 'Name of analytical paradigm (e.g., Classification, Regression, Clustering, Time-Series Forecasting, Recommendation, Anomaly Detection).',
          },
          supported: { type: Type.BOOLEAN },
          suitability: {
            type: Type.STRING,
            description: 'One of: High, Moderate, Low, Not Applicable',
          },
          justification: {
            type: Type.STRING,
            description: 'Specific explanation referencing actual columns and data types in this dataset.',
          },
        },
        required: ['approach', 'supported', 'suitability', 'justification'],
      },
    },
    variableRoles: {
      type: Type.OBJECT,
      properties: {
        targetVariables: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              column: { type: Type.STRING },
              taskType: { type: Type.STRING },
              rationale: { type: Type.STRING },
            },
            required: ['column', 'taskType', 'rationale'],
          },
        },
        inputVariables: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              column: { type: Type.STRING },
              featureType: { type: Type.STRING },
              relevance: { type: Type.STRING },
            },
            required: ['column', 'featureType', 'relevance'],
          },
        },
        excludedOrLeakageVariables: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              column: { type: Type.STRING },
              reason: { type: Type.STRING },
            },
            required: ['column', 'reason'],
          },
        },
      },
      required: ['targetVariables', 'inputVariables', 'excludedOrLeakageVariables'],
    },
    algorithmObjectives: {
      type: Type.ARRAY,
      description: '3 to 4 concrete analytical objectives tailored specifically to this dataset, each with 3 ranked algorithms (1, 2, 3).',
      items: {
        type: Type.OBJECT,
        properties: {
          objectiveName: { type: Type.STRING },
          paradigm: { type: Type.STRING },
          targetColumn: { type: Type.STRING },
          evaluationMetrics: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                algorithmName: { type: Type.STRING },
                suitabilitySummary: { type: Type.STRING },
                reasonForRecommendation: { type: Type.STRING },
                requiredPreprocessing: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                advantages: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                limitations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                expectedOutcomes: { type: Type.STRING },
              },
              required: [
                'rank',
                'algorithmName',
                'suitabilitySummary',
                'reasonForRecommendation',
                'requiredPreprocessing',
                'advantages',
                'limitations',
                'expectedOutcomes',
              ],
            },
          },
        },
        required: ['objectiveName', 'paradigm', 'targetColumn', 'evaluationMetrics', 'recommendations'],
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          purpose: { type: Type.STRING },
          applicableColumns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          interpretationGuidance: { type: Type.STRING },
        },
        required: ['techniqueName', 'purpose', 'applicableColumns', 'interpretationGuidance'],
      },
    },
    businessInsights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          applicationTitle: { type: Type.STRING },
          businessDomain: { type: Type.STRING },
          relevanceReason: { type: Type.STRING },
          keyColumns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          actionableSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          expectedImpact: { type: Type.STRING },
        },
        required: [
          'applicationTitle',
          'businessDomain',
          'relevanceReason',
          'keyColumns',
          'actionableSteps',
          'expectedImpact',
        ],
      },
    },
  },
  required: [
    'datasetOverview',
    'analyticalApproaches',
    'variableRoles',
    'algorithmObjectives',
    'statisticalTechniques',
    'businessInsights',
  ],
};

function buildPromptPayload(profile: DatasetProfile): string {
  const compactColumns = profile.columns.slice(0, 60).map((col) => ({
    name: col.name,
    type: col.dataType,
    missingCount: col.missingCount,
    missingPct: Number(col.missingPercentage.toFixed(2)),
    uniqueCount: col.uniqueCount,
    uniquePct: Number(col.uniquePercentage.toFixed(2)),
    topValues: col.topValues.slice(0, 6),
    numericStats: col.numericStats
      ? {
          min: col.numericStats.min,
          q1: col.numericStats.q1,
          median: col.numericStats.median,
          mean: Number(col.numericStats.mean.toFixed(4)),
          q3: col.numericStats.q3,
          max: col.numericStats.max,
          stdDev: Number(col.numericStats.stdDev.toFixed(4)),
          skewness: Number(col.numericStats.skewness.toFixed(3)),
          zeroCount: col.numericStats.zeroCount,
          negativeCount: col.numericStats.negativeCount,
        }
      : undefined,
    outliers: col.outliers
      ? {
          count: col.outliers.count,
          pct: Number(col.outliers.percentage.toFixed(2)),
        }
      : undefined,
    dateStats: col.dateStats,
    textStats: col.textStats,
    inconsistencies: col.inconsistencies,
  }));

  const compactSamples = profile.sampleRows.slice(0, 12).map((row) => {
    const out: Record<string, string | number | boolean | null> = {};
    for (const col of profile.columns.slice(0, 35)) {
      const val = row[col.name];
      if (typeof val === 'string' && val.length > 80) {
        out[col.name] = val.slice(0, 80) + '...';
      } else {
        out[col.name] = val ?? null;
      }
    }
    return out;
  });

  return JSON.stringify(
    {
      fileName: profile.fileName,
      activeSheet: profile.activeSheet,
      totalRows: profile.totalRows,
      totalColumns: profile.totalColumns,
      completenessPercentage: Number(profile.completenessPercentage.toFixed(2)),
      duplicateRows: profile.duplicateRows,
      duplicatePercentage: Number(profile.duplicatePercentage.toFixed(2)),
      typeBreakdown: profile.typeBreakdown,
      columns: compactColumns,
      topCorrelations: profile.topCorrelations.slice(0, 15),
      qualityIssues: profile.qualityIssues.slice(0, 15),
      sampleRows: compactSamples,
    },
    null,
    2
  );
}

async function generateWithRetry(
  ai: GoogleGenAI,
  promptContent: string,
  maxRetries = 2
): Promise<GeminiAnalysisResult> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptContent,
        config: {
          systemInstruction: `You are a Principal Data Scientist and Enterprise Analytics Advisor.
Your job is to analyze the provided dataset statistical profile and sample rows with complete rigor.
Rules:
1. Base EVERY recommendation, target variable, feature variable, algorithm choice, statistical test, and business insight STRICTLY on the actual columns, data types, distributions, correlations, sample rows, and data quality findings provided.
2. Do NOT use a generic fixed list of ML algorithms. Select the exact best-fitting algorithms for each analytical objective (e.g., CatBoost, LightGBM, XGBoost, Logistic Regression, Random Forest, Ridge/Lasso, Prophet, SARIMAX, Holt-Winters, K-Means, HDBSCAN, Gaussian Mixture Models, Isolation Forest, Local Outlier Factor, Collaborative Filtering / Matrix Factorization, TF-IDF + Linear SVM, Cox Proportional Hazards, etc.) depending on row count, feature types, cardinality, skewness, missingness, and interpretability needs.
3. Rank the top 3 algorithms (rank: 1, 2, 3) for each analytical objective, explaining precisely why each fits THIS dataset (mentioning actual column names, sample size, and statistical characteristics).
4. Evaluate which analytical approaches (Classification, Regression, Clustering, Time-Series Forecasting, Recommendation, Anomaly Detection) are genuinely supported vs unsupported by this specific dataset.
5. Only recommend Business Insights that directly match the uploaded dataset's domain and columns. Never recommend unrelated use cases (for instance, do not recommend customer churn if there is no customer/subscription/churn data; do not recommend sales forecasting if there is no date/time column or sales/revenue metric).
6. Return valid JSON matching the exact response schema.`,
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Gemini returned an empty analysis response.');
      }

      const parsed = JSON.parse(rawText) as GeminiAnalysisResult;
      return parsed;
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const retryable = status === 429 || status === 503 || status === 500;
      if (attempt < maxRetries && retryable) {
        const delayMs = 800 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, geminiConfigured: Boolean(getGeminiClient()) });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as { profile?: DatasetProfile };
    const profile = body?.profile;

    if (
      !profile ||
      typeof profile.fileName !== 'string' ||
      !Array.isArray(profile.columns) ||
      profile.columns.length === 0 ||
      typeof profile.totalRows !== 'number' ||
      profile.totalRows <= 0
    ) {
      res.status(400).json({
        error: 'Invalid dataset profile payload. Upload a non-empty CSV or Excel dataset first.',
      });
      return;
    }

    try {
      const serializedProfile = buildPromptPayload(profile);
      const prompt = `Analyze this uploaded dataset and produce tailored analytical objectives, ranked ML algorithms, statistical techniques, and business insights.\n\nDataset Profile & Sample:\n${serializedProfile}`;
      const result = await generateWithRetry(ai, prompt);
      res.json({ analysis: result });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = errorObj?.status;
      const message = errorObj?.message || 'Unexpected error during Gemini analysis.';

      console.error('Gemini analysis error:', status, message);

      if (status === 400 || status === 403 || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Gemini API rate limit or quota exceeded. Please wait a moment and try again.',
        });
        return;
      }

      res.status(500).json({
        error: `AI analysis failed: ${message}`,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Data Analytics Advisor running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

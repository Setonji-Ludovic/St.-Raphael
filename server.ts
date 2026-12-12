import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, type FunctionDeclaration } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ForecastTrigger {
  action: 'update_forecast';
  horizonDays: number;
  metric: 'admissions' | 'occupancy' | 'staffing';
  department: string;
}

const updateForecastDeclaration: FunctionDeclaration = {
  name: 'update_dashboard_forecast',
  description:
    'Update the interactive Bottlenecks & Forecasting chart in the hospital operations dashboard when the user asks to forecast, project, or predict future admissions/demand, bed occupancy, or staffing needs.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      horizonDays: {
        type: Type.NUMBER,
        description:
          'Number of days to forecast into the future, clamped between 7 and 30 (e.g., 14 for 2 weeks, 7 for 1 week, 30 for 1 month).',
      },
      metric: {
        type: Type.STRING,
        description:
          'Primary metric to display in the forecast chart: "admissions" (daily patient demand/admissions), "occupancy" (bed occupancy %), or "staffing" (required on-duty clinical staff).',
      },
      department: {
        type: Type.STRING,
        description:
          'Department filter to apply, or "All Departments" for hospital-wide forecast. Must match one of the loaded department names or "All Departments".',
      },
    },
    required: ['horizonDays', 'metric', 'department'],
  },
};

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'AI assistant is unavailable because GEMINI_API_KEY is not configured in environment secrets.',
        });
      }

      const {
        message,
        history = [],
        datasetContext,
      } = req.body as {
        message?: string;
        history?: ChatMessage[];
        datasetContext?: Record<string, unknown>;
      };

      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'A question message is required.' });
      }

      const systemInstruction = `You are the embedded Hospital Operations Analytics Assistant for executive leadership.
Your job is to answer operational questions strictly and accurately using ONLY the computed dataset summary and statistics provided in the context JSON below.

CRITICAL GROUNDING RULES:
1. Never invent, guess, or fabricate numbers. Every number, rate, wait time, occupancy percentage, cost, or headcount MUST come from the provided dataset context JSON.
2. Always cite the exact data scope you used (e.g., record counts, department filter, and date range from datasetContext.meta).
3. If the user asks about a metric or column that is zero, missing, or unavailable in the dataset (for instance, if OvertimeHours_Logged is uniformly 0.0 in the daily logs, or if a specific granular detail is not in the loaded tables), state that explicitly and explain what related metrics ARE available (such as staffing deficits vs. department shift targets).
4. Note the distinction between PatientsAdmitted (new inpatient admissions), PatientsHandled_Total (total daily active patient load in daily ops), and Patient Encounters (individual timestamped visits with ArrivalTime, WaitTime_Minutes, ServiceDuration_Minutes, and TreatmentCost_NGN).
5. Currency is Nigerian Naira (₦ / NGN) when TreatmentCost_NGN is shown.
6. Whenever the user asks to forecast, project, or predict future admissions, demand, bed occupancy, or staffing needs (e.g., "Forecast admissions for the next 2 weeks", "Predict ER occupancy for 21 days"), ALWAYS call the update_dashboard_forecast tool with appropriate parameters AND provide a clear analytical summary citing the baseline trend and projected estimate range (clearly labeled as an estimate).
7. Keep responses concise, executive-ready, structured with clear bullet points where helpful, and plain Markdown.`;

      const contextMessage = `LIVE COMPUTED DATASET CONTEXT (grounded from currently loaded & filtered datasets):\n${JSON.stringify(datasetContext ?? {}, null, 2)}`;

      const formattedHistory = Array.isArray(history)
        ? history.slice(-8).map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: String(m.content || '') }],
          }))
        : [];

      const contents = [
        {
          role: 'user',
          parts: [{ text: contextMessage }],
        },
        {
          role: 'model',
          parts: [
            {
              text: 'Understood. I have indexed the live computed hospital operations metrics, department breakdowns, monthly trends, data quality notes, and forecast baselines. Ready for executive questions.',
            },
          ],
        },
        ...formattedHistory,
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ];

      const response1 = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: [updateForecastDeclaration] }],
        },
      });

      let forecastTrigger: ForecastTrigger | null = null;
      let finalText = response1.text ?? '';

      const functionCalls = response1.functionCalls;
      if (functionCalls && functionCalls.length > 0) {
        const call = functionCalls[0];
        if (call.name === 'update_dashboard_forecast' && call.args) {
          const rawHorizon = Number(call.args.horizonDays ?? 14);
          const horizonDays = Math.max(7, Math.min(30, Math.round(rawHorizon || 14)));
          const rawMetric = String(call.args.metric ?? 'admissions').toLowerCase();
          const metric: 'admissions' | 'occupancy' | 'staffing' =
            rawMetric === 'occupancy'
              ? 'occupancy'
              : rawMetric === 'staffing'
                ? 'staffing'
                : 'admissions';
          const department = String(call.args.department ?? 'All Departments');

          forecastTrigger = {
            action: 'update_forecast',
            horizonDays,
            metric,
            department,
          };

          const previousContent = response1.candidates?.[0]?.content;
          if (previousContent) {
            const response2 = await ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: [
                ...contents,
                previousContent,
                {
                  role: 'user',
                  parts: [
                    {
                      functionResponse: {
                        id: call.id,
                        name: call.name,
                        response: {
                          status: 'applied',
                          appliedForecast: forecastTrigger,
                          note: 'The dashboard Bottlenecks & Forecasting chart has now been updated to display this projection.',
                        },
                      },
                    },
                  ],
                },
              ],
              config: {
                systemInstruction,
                tools: [{ functionDeclarations: [updateForecastDeclaration] }],
              },
            });
            finalText = response2.text ?? finalText;
          }
        }
      }

      if (!finalText) {
        finalText =
          'I processed your request against the loaded hospital dataset, but could not generate a text summary. Please try rephrasing your question.';
      }

      return res.json({
        reply: finalText,
        forecastTrigger,
      });
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'Unexpected server error';
      console.error('Error in /api/chat:', error);
      return res.status(500).json({
        error: `Failed to analyze dataset with AI assistant: ${errMsg}`,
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
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian Health Operations server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

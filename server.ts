import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to use AI tailoring.'
    );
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

const DEPRECATED_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
]);

function resolveModel(requested?: string): string {
  const cleaned = (requested || '').trim();
  if (!cleaned || DEPRECATED_MODELS.has(cleaned)) {
    return 'gemini-4-hydrogen';
  }
  return cleaned;
}

function buildThinkingConfig(model: string, level?: string) {
  if (model === 'gemini-3.5-flash-lite') {
    return undefined;
  }
  if (model.startsWith('gemini-4') || model.startsWith('gemini-3')) {
    if (level === 'LOW') return { thinkingLevel: ThinkingLevel.LOW };
    if (level === 'MEDIUM') return { thinkingLevel: ThinkingLevel.MEDIUM };
    if (level === 'HIGH') return { thinkingLevel: ThinkingLevel.HIGH };
    return { thinkingLevel: ThinkingLevel.MEDIUM };
  }
  return undefined;
}

async function callWithRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('ETIMEDOUT');
      if (!isTransient || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function formatApiError(err: unknown): { status: number; error: string } {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    return {
      status: 403,
      error: 'API key rejected or missing. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return {
      status: 429,
      error: 'Rate limit or quota reached for the selected model. Try switching to Gemini 4 Hydrogen or Gemini 3.5 Flash Lite, or check your quota in Settings > Secrets.',
    };
  }
  if (message.includes('NOT_FOUND') || message.includes('404')) {
    return {
      status: 404,
      error: 'The selected AI model was not found or is unsupported. Switch to Gemini 4 Hydrogen or Gemini 3.5 Flash Lite.',
    };
  }
  if (message.includes('GEMINI_API_KEY is not configured')) {
    return { status: 400, error: message };
  }
  return { status: 500, error: message || 'Failed to tailor resume.' };
}

const TAILOR_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    targetTitle: {
      type: Type.STRING,
      description: 'Short, role-aligned professional headline below the candidate name (e.g., "Backend Software Engineer").',
    },
    summary: {
      type: Type.STRING,
      description: 'Concise 3-4 line professional summary tailored to the job description using **bold** markers sparingly for core technologies and domains.',
    },
    experience: {
      type: Type.ARRAY,
      description: 'Professional experience entries preserving exact original id, role, company, location, startDate, endDate. Only bullets may be refined.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          bullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['id', 'bullets'],
      },
    },
    projects: {
      type: Type.ARRAY,
      description: 'Project entries preserving exact original id. Refine bullets to emphasize JD-relevant skills and measurable outcomes.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          bullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['id', 'bullets'],
      },
    },
    skills: {
      type: Type.ARRAY,
      description: 'Skill categories preserving id or creating clean ATS categories with JD-relevant skills prioritized first (only truthful skills).',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          category: { type: Type.STRING },
          items: { type: Type.STRING },
        },
        required: ['id', 'category', 'items'],
      },
    },
    achievements: {
      type: Type.ARRAY,
      description: 'Achievement lines preserving exact original id with refined text if helpful.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          text: { type: Type.STRING },
        },
        required: ['id', 'text'],
      },
    },
    matchedKeywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Keywords from the job description that are truthfully present in the tailored resume.',
    },
    missingKeywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Important keywords from the job description NOT found in the candidate base resume (do not fabricate them).',
    },
    changeLog: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          section: { type: Type.STRING },
          target: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ['section', 'target', 'rationale'],
      },
    },
  },
  required: [
    'targetTitle',
    'summary',
    'experience',
    'projects',
    'skills',
    'achievements',
    'matchedKeywords',
    'missingKeywords',
    'changeLog',
  ],
};

const ATS_REVIEW_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overallVerdict: {
      type: Type.STRING,
      description: 'PASS or NEEDS_ATTENTION',
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    improvements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          section: { type: Type.STRING },
          issue: { type: Type.STRING },
          suggestion: { type: Type.STRING },
        },
        required: ['section', 'issue', 'suggestion'],
      },
    },
    jdKeywordsMissing: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['overallVerdict', 'strengths', 'improvements', 'jdKeywordsMissing'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/tailor-resume', async (req, res) => {
    try {
      const {
        baseResume,
        jobDescription,
        targetRole,
        companyName,
        model: requestedModel,
        thinkingLevel,
        strategy = 'balanced',
        pageLimit = 1,
        customInstructions = '',
        failedChecks = [],
      } = req.body || {};

      if (!baseResume || typeof baseResume !== 'object') {
        res.status(400).json({ error: 'Base resume data is required.' });
        return;
      }
      if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length < 20) {
        res.status(400).json({ error: 'Please paste a job description (at least 20 characters).' });
        return;
      }

      const ai = getAiClient();
      const model = resolveModel(requestedModel);
      const thinkingConfig = buildThinkingConfig(model, thinkingLevel);

      const strategyGuide =
        strategy === 'conservative'
          ? 'CONSERVATIVE: Make minimal edits. Preserve almost all original phrasing; only weave in exact truthful JD terminology and reorder skills.'
          : strategy === 'targeted'
          ? 'TARGETED: Strongly align summary, bullet framing, and skill ordering to the target role while staying 100% faithful to real facts and numbers.'
          : 'BALANCED: Sharpen bullet verbs, align terminology with the JD, and highlight relevant impact without changing the candidate core story.';

      const repairClause =
        Array.isArray(failedChecks) && failedChecks.length > 0
          ? `\nREPAIR MANDATE — The previous draft failed these strict ATS checks. You MUST fix every single one:\n- ${failedChecks.join('\n- ')}\n`
          : '';

      const systemInstruction = `You are a strict executive resume editor and ATS compliance engineer.
Your job is to tailor a candidate's Base Resume for a specific Job Description while guaranteeing the output strictly passes every ATS quality check.

NON-NEGOTIABLE TRUTHFULNESS & ATS RULES:
1. ZERO FABRICATION: NEVER invent new companies, job titles, employment dates, degrees, GPAs, or fake numerical metrics. Every number, tool, and achievement must trace back to the Base Resume. If the JD asks for a skill the candidate does not have, put it in "missingKeywords" instead of faking it.
2. PRESERVE IDENTITIES & IDS: Return the exact "id" values for every experience, project, skill, and achievement entry from the Base Resume.
3. STRONG ACTION VERBS: Every single experience and project bullet MUST start with a strong, specific action verb (e.g., "Architected", "Engineered", "Automated", "Reduced", "Implemented", "Built"). NEVER start with "Responsible for", "Worked on", "Helped with", "Assisted in", or "Gained hands-on experience".
4. CONCISE BULLET LENGTH: Each bullet must be 65 to 205 characters — crisp, scannable, 1-2 lines max on A4 paper. No walls of text, no vague 3-word fragments.
5. QUANTIFIED IMPACT: Keep all existing metrics (%, latency, counts, revenue, accuracy) intact and prominent.
6. DISCIPLINED BOLDING (**...**): Use **bold** markdown ONLY on high-value technologies, tools, architectural concepts, and quantified outcomes (1 to 4 short phrases per bullet, never bold an entire sentence).
7. PAGE BUDGET: Target ${pageLimit} page(s). ${pageLimit === 1 ? 'Keep summary <= 4 lines and bullets punchy so the entire resume fits cleanly on 1 A4 page.' : 'Maintain crisp density suitable for 1-2 pages.'}
8. STRATEGY: ${strategyGuide}
${repairClause}
Return strictly valid JSON matching the schema.`;

      const userPrompt = `TARGET ROLE: ${targetRole || 'Infer from Job Description'}
COMPANY: ${companyName || 'Not specified'}
CUSTOM INSTRUCTIONS: ${customInstructions || 'None'}

JOB DESCRIPTION:
${jobDescription.trim()}

BASE RESUME (JSON):
${JSON.stringify(
  {
    headline: baseResume.profile?.headline,
    summary: baseResume.summary,
    experience: (baseResume.experience || []).map((e: any) => ({
      id: e.id,
      role: e.role,
      company: e.company,
      location: e.location,
      dates: `${e.startDate} — ${e.endDate}`,
      bullets: e.bullets,
    })),
    projects: (baseResume.projects || []).map((p: any) => ({
      id: p.id,
      title: p.title,
      bullets: p.bullets,
    })),
    skills: baseResume.skills || [],
    education: baseResume.education || [],
    achievements: baseResume.achievements || [],
  },
  null,
  2
)}`;

      const response = await callWithRetry(() =>
        ai.models.generateContent({
          model,
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: TAILOR_RESPONSE_SCHEMA,
            ...(thinkingConfig ? { thinkingConfig } : {}),
          },
        })
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);

      res.json({
        modelUsed: model,
        result: parsed,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.error });
    }
  });

  app.post('/api/check-ats', async (req, res) => {
    try {
      const { resume, jobDescription, model: requestedModel } = req.body || {};
      if (!resume) {
        res.status(400).json({ error: 'Resume data is required.' });
        return;
      }

      const ai = getAiClient();
      const model = resolveModel(requestedModel);

      const response = await callWithRetry(() =>
        ai.models.generateContent({
          model,
          contents: `Evaluate this resume${jobDescription ? ' against the provided job description' : ''} for strict ATS parseability, impact clarity, and keyword alignment.\n\nJOB DESCRIPTION:\n${jobDescription || 'General Software/Tech ATS Standard'}\n\nRESUME:\n${JSON.stringify(resume, null, 2)}`,
          config: {
            systemInstruction:
              'You are a strict ATS & Hiring Bar reviewer. Give concrete, actionable feedback grounded strictly in the resume text provided. Never invent experience.',
            responseMimeType: 'application/json',
            responseSchema: ATS_REVIEW_SCHEMA,
            ...(model.startsWith('gemini-4') ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
          },
        })
      );

      const rawText = (response.text ?? '{}').trim();
      res.json({
        modelUsed: model,
        review: JSON.parse(rawText),
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.error });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FolioCraft server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

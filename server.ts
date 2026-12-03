import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { Modality, type LiveServerMessage } from '@google/genai';
import {
  analyzeResumeText,
  analyzeSkillGaps,
  compareCareerPaths,
  evaluateMockInterviewAnswer,
  GeminiServiceError,
  generateCareerDiscover,
  generateInterviewPrep,
  generateLearningRecommendations,
  generateMockInterviewQuestions,
  generateMockInterviewReport,
  generateProfessionalIdentityCopy,
  generateProjectIdeas,
  generateRoadmapPlan,
  getGeminiClient,
  LIVE_TRANSLATE_MODEL,
  mapGeminiError,
  runCareerAgentTurn,
  sanitizeProfile,
  type AgentHistoryItem,
} from './server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function sendError(res: express.Response, err: unknown) {
  const mapped = mapGeminiError(err);
  res.status(mapped.statusCode).json({
    error: mapped.message,
    code: mapped.code,
  });
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

app.post('/api/ai/discover', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const focusArea = typeof req.body?.focusArea === 'string' ? req.body.focusArea : undefined;
    const recommendations = await generateCareerDiscover(profile, focusArea);
    res.json({ recommendations });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/compare-paths', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const pathA = typeof req.body?.pathA === 'string' ? req.body.pathA : 'AI Engineer';
    const pathB = typeof req.body?.pathB === 'string' ? req.body.pathB : 'Full-Stack Developer';
    const comparison = await compareCareerPaths(profile, pathA, pathB);
    res.json({ comparison });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/skill-gap', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const targetRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole : '';
    const projectsContext =
      typeof req.body?.projectsContext === 'string' ? req.body.projectsContext : undefined;
    const report = await analyzeSkillGaps(profile, targetRole, projectsContext);
    res.json({ report });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/roadmap', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const targetGoal = typeof req.body?.targetGoal === 'string' ? req.body.targetGoal : '';
    const completedSummary =
      typeof req.body?.completedSummary === 'string' ? req.body.completedSummary : undefined;
    const gapFocusSkills = Array.isArray(req.body?.gapFocusSkills)
      ? req.body.gapFocusSkills.filter((s: unknown): s is string => typeof s === 'string')
      : undefined;
    const roadmap = await generateRoadmapPlan(profile, targetGoal, completedSummary, gapFocusSkills);
    res.json({ roadmap });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/learn', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const targetGoal = typeof req.body?.targetGoal === 'string' ? req.body.targetGoal : undefined;
    const skills = await generateLearningRecommendations(profile, targetGoal);
    res.json({ skills });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/projects', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const difficulty = typeof req.body?.difficulty === 'string' ? req.body.difficulty : 'Intermediate';
    const theme = typeof req.body?.theme === 'string' ? req.body.theme : undefined;
    const projects = await generateProjectIdeas(profile, difficulty, theme);
    res.json({ projects });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/resume-analyze', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const resumeText = typeof req.body?.resumeText === 'string' ? req.body.resumeText : '';
    const targetRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole : undefined;
    const jobDescription =
      typeof req.body?.jobDescription === 'string' ? req.body.jobDescription : undefined;
    const analysis = await analyzeResumeText(profile, resumeText, targetRole, jobDescription);
    res.json({ analysis });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/identity-copy', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const projectsSummary =
      typeof req.body?.projectsSummary === 'string' ? req.body.projectsSummary : '';
    const copy = await generateProfessionalIdentityCopy(profile, projectsSummary);
    res.json({ copy });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/interview-prep', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const roleTitle = typeof req.body?.roleTitle === 'string' ? req.body.roleTitle : '';
    const roleDescription =
      typeof req.body?.roleDescription === 'string' ? req.body.roleDescription : '';
    const requiredSkills = Array.isArray(req.body?.requiredSkills)
      ? req.body.requiredSkills.filter((s: unknown): s is string => typeof s === 'string')
      : [];
    const prep = await generateInterviewPrep(profile, roleTitle, requiredSkills, roleDescription);
    res.json({ prep });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/mock-interview/start', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'Technical';
    const targetRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole : '';
    const questions = await generateMockInterviewQuestions(profile, mode, targetRole);
    res.json({ questions });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/mock-interview/evaluate', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'Technical';
    const targetRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole : '';
    const question = typeof req.body?.question === 'string' ? req.body.question : '';
    const focusArea = typeof req.body?.focusArea === 'string' ? req.body.focusArea : '';
    const answer = typeof req.body?.answer === 'string' ? req.body.answer : '';
    const evaluation = await evaluateMockInterviewAnswer(
      profile,
      mode,
      targetRole,
      question,
      focusArea,
      answer
    );
    res.json({ evaluation });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/mock-interview/report', async (req, res) => {
  try {
    const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'Technical';
    const targetRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole : '';
    const qaSummary = typeof req.body?.qaSummary === 'string' ? req.body.qaSummary : '';
    const report = await generateMockInterviewReport(mode, targetRole, qaSummary);
    res.json({ report });
  } catch (err) {
    sendError(res, err);
  }
});

app.post('/api/ai/agent', async (req, res) => {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    const workspaceContext =
      typeof req.body?.workspaceContext === 'string' ? req.body.workspaceContext : '';
    const message = typeof req.body?.message === 'string' ? req.body.message : '';
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history: AgentHistoryItem[] = rawHistory
      .filter(
        (item: unknown): item is AgentHistoryItem =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as AgentHistoryItem).role === 'user' ||
            (item as AgentHistoryItem).role === 'assistant') &&
          typeof (item as AgentHistoryItem).content === 'string'
      )
      .slice(-10);

    const reply = await runCareerAgentTurn(profile, workspaceContext, history, message);
    res.json({ reply });
  } catch (err) {
    sendError(res, err);
  }
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  try {
    const reqUrl = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    if (reqUrl.pathname === '/ws/translate') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (process.env.NODE_ENV === 'production') {
      socket.destroy();
    }
  } catch {
    socket.destroy();
  }
});

wss.on('connection', async (clientWs, request) => {
  let targetLanguageCode = 'es';
  try {
    const reqUrl = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    const requestedLang = reqUrl.searchParams.get('targetLang')?.trim() ?? 'es';
    if (/^[a-z]{2,3}(-[A-Za-z0-9]{2,4})?$/.test(requestedLang)) {
      targetLanguageCode = requestedLang;
    }
  } catch {
    targetLanguageCode = 'es';
  }

  let closed = false;
  let sessionRef: Awaited<ReturnType<ReturnType<typeof getGeminiClient>['live']['connect']>> | null =
    null;

  const safeSend = (payload: Record<string, unknown>) => {
    if (!closed && clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  let ai: ReturnType<typeof getGeminiClient>;
  try {
    ai = getGeminiClient();
  } catch (err) {
    const mapped =
      err instanceof GeminiServiceError ? err.message : 'Gemini API key is not configured.';
    safeSend({ error: mapped });
    clientWs.close();
    return;
  }

  const sessionPromise = ai.live
    .connect({
      model: LIVE_TRANSLATE_MODEL,
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        translationConfig: {
          targetLanguageCode,
          echoTargetLanguage: false,
        },
      },
      callbacks: {
        onopen: () => {
          safeSend({ ready: true, targetLanguageCode });
        },
        onmessage: (message: LiveServerMessage) => {
          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            safeSend({ inputTranscript: content.inputTranscription.text });
          }
          if (content?.outputTranscription?.text) {
            safeSend({ outputTranscript: content.outputTranscription.text });
          }
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              safeSend({ audio: part.inlineData.data });
            }
          }
          if (content?.turnComplete) {
            safeSend({ turnComplete: true });
          }
          if (content?.interrupted) {
            safeSend({ interrupted: true });
          }
        },
        onerror: (err) => {
          const msg =
            err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
              ? err.message
              : 'Live translation stream encountered an error.';
          safeSend({ error: msg });
        },
        onclose: () => {
          if (!closed) {
            safeSend({ closed: true });
          }
        },
      },
    })
    .then((session) => {
      sessionRef = session;
      if (closed) {
        session.close();
      }
      return session;
    })
    .catch((err) => {
      const mapped = mapGeminiError(err);
      safeSend({ error: mapped.message });
      clientWs.close();
      return null;
    });

  clientWs.on('message', async (rawData) => {
    if (closed) return;
    try {
      const parsed = JSON.parse(rawData.toString()) as { audio?: unknown };
      if (typeof parsed.audio === 'string' && parsed.audio.length > 0 && parsed.audio.length < 200000) {
        const session = sessionRef ?? (await sessionPromise);
        if (session && !closed) {
          session.sendRealtimeInput({
            audio: {
              data: parsed.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        }
      }
    } catch {
      // Ignore malformed audio frames
    }
  });

  clientWs.on('close', () => {
    closed = true;
    if (sessionRef) {
      try {
        sessionRef.close();
      } catch {
        // Ignore close errors
      }
    }
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`CareerOS server listening on http://0.0.0.0:${port}`);
  });
}

startServer();

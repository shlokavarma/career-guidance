import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Send,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import {
  requestMockAnswerEvaluation,
  requestMockInterviewReport,
  requestMockInterviewStart,
} from '../services/aiClient.ts';
import type { MockInterviewMode, MockInterviewSession } from '../types/career.ts';
import { CardSkeleton, ErrorBanner, SampleAiBadge } from './StatusAlert.tsx';
import { useToast } from './ToastProvider.tsx';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const MODES: { id: MockInterviewMode; title: string; subtitle: string }[] = [
  { id: 'HR', title: 'HR Interview', subtitle: 'Motivation, role fit & background clarity' },
  { id: 'Technical', title: 'Technical Interview', subtitle: 'Core concepts, debugging & architecture' },
  { id: 'Behavioral', title: 'Behavioral Interview', subtitle: 'STAR scenarios, teamwork & ownership' },
];

export function MockInterviewStudio() {
  const { workspace, saveMockInterview } = useCareer();
  const { showToast } = useToast();
  const [mode, setMode] = useState<MockInterviewMode>('Technical');
  const [targetRole, setTargetRole] = useState(
    workspace.profile.targetRole || workspace.profile.careerGoals[0] || 'Software Engineering Intern'
  );

  const [activeSession, setActiveSession] = useState<MockInterviewSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answerDraft, setAnswerDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [error, setError] = useState('');

  const [speechSupported, setSpeechSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const toggleVoiceDictation = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      let appended = '';
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          appended += ' ' + event.results[i][0].transcript;
        }
      }
      if (appended.trim()) {
        setAnswerDraft((prev) => (prev + ' ' + appended.trim()).trim());
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  const handleStart = async () => {
    setLoading(true);
    setError('');
    setAnswerDraft('');
    setCurrentIdx(0);
    try {
      const questions = await requestMockInterviewStart(workspace.profile, mode, targetRole);
      const session: MockInterviewSession = {
        id: `mock-${Date.now()}`,
        mode,
        targetRole: targetRole.trim() || 'Software Engineering Intern',
        createdAt: new Date().toISOString(),
        questions,
      };
      setActiveSession(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start mock interview.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!activeSession) return;
    const currentQ = activeSession.questions[currentIdx];
    if (!currentQ) return;

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }

    setEvaluating(true);
    setError('');
    try {
      const evaluation = await requestMockAnswerEvaluation(
        workspace.profile,
        activeSession.mode,
        activeSession.targetRole,
        currentQ.question,
        currentQ.focusArea,
        answerDraft
      );

      const updatedQuestions = activeSession.questions.map((q, idx) =>
        idx === currentIdx ? { ...q, userAnswer: answerDraft.trim(), evaluation } : q
      );
      const updatedSession: MockInterviewSession = {
        ...activeSession,
        questions: updatedQuestions,
      };
      setActiveSession(updatedSession);
      saveMockInterview(updatedSession);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate answer.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleNextOrFinish = async () => {
    if (!activeSession) return;
    if (currentIdx < activeSession.questions.length - 1) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      setAnswerDraft(activeSession.questions[nextIdx].userAnswer ?? '');
      return;
    }

    setFinalizing(true);
    setError('');
    try {
      const report = await requestMockInterviewReport(
        activeSession.mode,
        activeSession.targetRole,
        activeSession.questions
      );
      const completed: MockInterviewSession = {
        ...activeSession,
        completedAt: new Date().toISOString(),
        finalReport: report,
      };
      setActiveSession(completed);
      saveMockInterview(completed);
      showToast('Mock interview complete — Readiness Score updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate final performance report.');
    } finally {
      setFinalizing(false);
    }
  };

  const currentQuestion = activeSession?.questions[currentIdx];
  const pastCompleted = workspace.mockInterviews.filter((m) => Boolean(m.finalReport));

  return (
    <div className="space-y-6">
      {/* Studio Header & Mode Selector */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-xl font-semibold text-slate-900">
                AI Mock Interview Studio
              </h3>
              <SampleAiBadge />
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Practice HR, Technical, and Behavioral interviews tailored to your target role. Receive structured feedback on relevance, clarity, and technical accuracy.
            </p>
          </div>
          {activeSession && (
            <button
              type="button"
              onClick={() => {
                setActiveSession(null);
                setAnswerDraft('');
                setError('');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap self-start"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New Interview Setup
            </button>
          )}
        </div>

        {!activeSession && (
          <div className="space-y-4 pt-3 border-t border-slate-100">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    mode === m.id
                      ? 'border-blue-700 bg-blue-50/60 ring-1 ring-blue-700'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="font-display text-sm font-semibold text-slate-900">{m.title}</p>
                  <p className="text-xs text-slate-600 mt-1">{m.subtitle}</p>
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <label htmlFor="mock-target-role" className="block text-xs font-medium text-slate-700 mb-1">
                  Target Job Role
                </label>
                <input
                  id="mock-target-role"
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g., Full-Stack Engineering Intern, Data Analyst"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleStart}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
                Start {mode} Interview
              </button>
            </div>
          </div>
        )}
      </section>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={!activeSession ? handleStart : undefined}
        />
      )}
      {loading && <CardSkeleton rows={2} />}

      {/* Active Question & Evaluation Flow */}
      {!loading && activeSession && !activeSession.finalReport && currentQuestion && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-medium text-blue-700">
                {activeSession.mode} Interview · {activeSession.targetRole}
              </p>
              <h4 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                Question {currentIdx + 1} of {activeSession.questions.length} · Focus: {currentQuestion.focusArea}
              </h4>
            </div>
            <div className="flex items-center gap-1.5">
              {activeSession.questions.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setAnswerDraft(q.userAnswer ?? '');
                  }}
                  aria-label={`Jump to question ${idx + 1}`}
                  className={`h-7 w-7 rounded-md font-mono text-xs font-medium tabular-nums transition-colors ${
                    idx === currentIdx
                      ? 'bg-slate-900 text-white'
                      : q.evaluation
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <p className="text-base font-medium text-slate-900 leading-relaxed">
            {currentQuestion.question}
          </p>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="mock-answer-box" className="text-xs font-medium text-slate-700">
                Your Response (Text{speechSupported ? ' or optional speech-to-text dictation' : ''})
              </label>
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleVoiceDictation}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    listening
                      ? 'border-red-300 bg-red-50 text-red-700'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {listening ? (
                    <>
                      <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Stop Voice Dictation
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                      Dictate Answer (Text Only)
                    </>
                  )}
                </button>
              )}
            </div>
            <textarea
              id="mock-answer-box"
              rows={5}
              value={answerDraft}
              onChange={(e) => setAnswerDraft(e.target.value)}
              placeholder="Write or dictate your response clearly. For behavioral questions, use Situation, Task, Action, and Result..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50/40 p-3.5 text-sm text-slate-900 focus:bg-white focus:border-blue-700 focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Evaluates written answer relevance, clarity, and technical accuracy.
              </p>
              <button
                type="button"
                disabled={evaluating || !answerDraft.trim()}
                onClick={handleSubmitAnswer}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {evaluating ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                Submit for AI Feedback
              </button>
            </div>
          </div>

          {currentQuestion.evaluation && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  {currentQuestion.evaluation.isWeak ? (
                    <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  )}
                  <span className="text-sm font-semibold text-slate-900">
                    {currentQuestion.evaluation.isWeak
                      ? 'Needs Strengthening'
                      : 'Strong Response Structure'}
                  </span>
                </div>
                <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-slate-700">
                  <span>Relevance: {currentQuestion.evaluation.relevanceScore}/10</span>
                  <span>Clarity: {currentQuestion.evaluation.clarityScore}/10</span>
                  <span>Depth: {currentQuestion.evaluation.technicalScore}/10</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                <div>
                  <p className="font-semibold text-emerald-800 mb-1">What worked well</p>
                  <p className="text-slate-700">{currentQuestion.evaluation.strengths}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Actionable feedback</p>
                  <p className="text-slate-700">{currentQuestion.evaluation.feedback}</p>
                </div>
              </div>

              <div className="rounded-lg border border-blue-200 bg-white p-3.5 text-xs space-y-1">
                <p className="font-semibold text-blue-900">Recommended Answer Structure</p>
                <p className="text-slate-700 leading-relaxed">
                  {currentQuestion.evaluation.improvedStructure}
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={finalizing}
                  onClick={handleNextOrFinish}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {finalizing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {currentIdx < activeSession.questions.length - 1
                    ? 'Next Question'
                    : 'Generate Final Performance Report'}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Final Performance Report */}
      {activeSession?.finalReport && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-medium text-blue-700">
                Final Performance Report · {activeSession.mode} Interview
              </p>
              <h4 className="font-display text-xl font-semibold text-slate-900 mt-0.5">
                {activeSession.targetRole}
              </h4>
            </div>
            <div className="rounded-xl bg-slate-900 px-4 py-2.5 text-white text-center shrink-0">
              <p className="text-[11px] text-slate-300">Average Score</p>
              <p className="font-mono text-2xl font-bold tabular-nums">
                {activeSession.finalReport.averageScore}
                <span className="text-sm font-normal text-slate-300">/10</span>
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">
            {activeSession.finalReport.overallSummary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
              <p className="text-xs font-semibold text-emerald-900">Strongest Areas</p>
              <ul className="space-y-1 text-xs text-slate-700">
                {activeSession.finalReport.strongestAreas.map((a, i) => (
                  <li key={i}>· {a}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 space-y-2">
              <p className="text-xs font-semibold text-amber-900">Areas to Improve</p>
              <ul className="space-y-1 text-xs text-slate-700">
                {activeSession.finalReport.weakAreas.map((a, i) => (
                  <li key={i}>· {a}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 space-y-2">
              <p className="text-xs font-semibold text-blue-900">Topics to Revise</p>
              <ul className="space-y-1 text-xs text-slate-700">
                {activeSession.finalReport.topicsToRevise.map((t, i) => (
                  <li key={i}>· {t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Past Completed Mock Interviews */}
      {pastCompleted.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <h4 className="font-display text-base font-semibold text-slate-900">
              Completed Mock Interview History ({pastCompleted.length})
            </h4>
          </div>
          <div className="divide-y divide-slate-100">
            {pastCompleted.map((session) => (
              <div
                key={session.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {session.mode} Interview · {session.targetRole}
                  </p>
                  <p className="text-xs text-slate-500">
                    Revise: {session.finalReport?.topicsToRevise.slice(0, 3).join(' · ')}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                    {session.finalReport?.averageScore}/10
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveSession(session)}
                    className="text-xs font-medium text-blue-700 hover:underline"
                  >
                    View Report
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

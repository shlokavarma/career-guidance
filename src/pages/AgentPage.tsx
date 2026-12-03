import React, { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, Send, Trash2 } from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { requestAgentReply } from '../services/aiClient.ts';
import type { ChatMessage } from '../types/career.ts';
import { computeCareerReadiness } from '../utils/readiness.ts';
import { ErrorBanner, SampleAiBadge } from '../components/StatusAlert.tsx';
import { useToast } from '../components/ToastProvider.tsx';

const QUICK_PROMPTS = [
  'What should I learn this week?',
  'Which skills am I missing for my target role?',
  'Which project should I build next?',
  'Which internships match my profile?',
  'How can I improve my resume?',
  'Am I ready to apply for my target role?',
];

export function AgentPage() {
  const { workspace, appendAgentMessages, clearAgentMessages, restoreAgentMessages } = useCareer();
  const { showToast } = useToast();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const readiness = computeCareerReadiness(workspace);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [workspace.agentMessages.length, loading]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const historySnapshot = [...workspace.agentMessages];
    appendAgentMessages([userMsg]);
    if (!textOverride) setInput('');
    setLoading(true);
    setError('');

    try {
      const reply = await requestAgentReply(workspace, historySnapshot, text);
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toISOString(),
      };
      appendAgentMessages([assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Career Agent.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Your AI Career Mentor
            </h2>
            <SampleAiBadge />
          </div>
          <p className="text-sm text-slate-600 mt-0.5">
            Connected to {workspace.profile.name || 'your'} profile, Readiness Score ({readiness.overallScore}/100), skill gaps, roadmap, projects, resume, and mock interviews.
          </p>
        </div>
        {workspace.agentMessages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const snapshot = [...workspace.agentMessages];
              clearAgentMessages();
              showToast('Conversation cleared.', {
                tone: 'info',
                onUndo: () => restoreAgentMessages(snapshot),
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap self-start sm:self-center"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear conversation
          </button>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="rounded-xl border border-slate-200 bg-white shadow-2xs flex flex-col h-[560px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {workspace.agentMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
              <Bot className="h-9 w-9 text-blue-700" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Ask your CareerOS mentor anything
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Get concrete guidance grounded in your actual Readiness Score, missing skills, roadmap progress, portfolio builds, and tracked opportunities.
              </p>
            </div>
          ) : (
            workspace.agentMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-700" aria-hidden="true" />
                Analyzing your connected CareerOS data...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-slate-100 px-4 py-2.5 flex flex-wrap gap-1.5 bg-slate-50/60">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(q)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:border-blue-300 hover:text-blue-800 transition-colors text-left"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 p-3 flex items-center gap-2 bg-white rounded-b-xl"
        >
          <label htmlFor="agent-chat-input" className="sr-only">
            Message AI Career Agent
          </label>
          <input
            id="agent-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask what to learn this week, how to improve your resume, or if you're ready to apply..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

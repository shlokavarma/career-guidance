import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Loader2, Maximize2, Send, X } from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { requestAgentReply } from '../services/aiClient.ts';
import type { ChatMessage } from '../types/career.ts';
import { ErrorBanner, SampleAiBadge } from './StatusAlert.tsx';

const QUICK_PROMPTS = [
  'What should I learn this week?',
  'Which skills am I missing for my target role?',
  'Which project should I build next?',
  'Which internships match my profile?',
  'How can I improve my resume?',
  'Am I ready to apply for my target role?',
];

export function FloatingCareerAgent() {
  const { workspace, appendAgentMessages } = useCareer();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, workspace.agentMessages.length, loading]);

  const sendMessage = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const snapshot = [...workspace.agentMessages];
    appendAgentMessages([userMsg]);
    if (!override) setInput('');
    setLoading(true);
    setError('');

    try {
      const reply = await requestAgentReply(workspace, snapshot, text);
      appendAgentMessages([
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply,
          timestamp: new Date().toISOString(),
        },
      ]);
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
    <div className="no-print">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Career Agent"
          className="fixed bottom-20 right-4 lg:bottom-5 lg:right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg hover:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <Bot className="h-4 w-4 text-blue-300" aria-hidden="true" />
          <span className="whitespace-nowrap">Ask career agent</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="AI Career Agent Assistant"
          className="fixed bottom-20 right-4 lg:bottom-4 lg:right-4 z-50 w-[calc(100vw-2rem)] sm:w-[420px] h-[520px] max-h-[78vh] rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bot className="h-4 w-4 text-blue-300 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold truncate">AI Career Mentor</p>
                  <SampleAiBadge />
                </div>
                <p className="text-[11px] text-slate-300 truncate">
                  Connected to {workspace.profile.name || 'your'} CareerOS data
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Link
                to="/agent"
                onClick={() => setOpen(false)}
                title="Open full-screen agent"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Career Agent"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
            {error && <ErrorBanner message={error} />}

            {workspace.agentMessages.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <Bot className="h-8 w-8 text-blue-700 mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-900">
                  Personalized Career Guidance
                </p>
                <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                  Ask about your skill gaps, roadmap priorities, next project, resume improvements, or application readiness.
                </p>
              </div>
            ) : (
              workspace.agentMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[86%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-800 shadow-2xs'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-700" aria-hidden="true" />
                  Analyzing your CareerOS workspace...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="border-t border-slate-100 px-3 py-2 flex gap-1.5 overflow-x-auto bg-white">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="border-t border-slate-200 p-2.5 flex gap-2 bg-white">
            <label htmlFor="floating-agent-input" className="sr-only">
              Ask AI Career Agent
            </label>
            <input
              id="floating-agent-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask your career mentor..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-3 py-1.5 text-white hover:bg-blue-800 disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

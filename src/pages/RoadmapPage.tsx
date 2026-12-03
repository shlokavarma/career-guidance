import React, { useState } from 'react';
import { CheckSquare, Loader2, Map, RefreshCw, Sparkles, Square } from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { requestRoadmapPlan } from '../services/aiClient.ts';
import { CardSkeleton, ErrorBanner } from '../components/StatusAlert.tsx';

export function RoadmapPage() {
  const { workspace, setRoadmap, toggleRoadmapTask } = useCareer();
  const defaultGoal =
    workspace.roadmap?.targetGoal ||
    workspace.profile.targetRole ||
    workspace.profile.careerGoals[0] ||
    'Full-Stack Software Development';

  const [goalInput, setGoalInput] = useState(defaultGoal);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const roadmap = workspace.roadmap;
  const allTasks = roadmap ? roadmap.phases.flatMap((p) => p.tasks) : [];
  const completedCount = allTasks.filter((t) => t.completed).length;
  const progressPct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  const handleGenerate = async (adaptFromProgress = false) => {
    setLoading(true);
    setError('');
    try {
      let completedSummary = '';
      if (adaptFromProgress && roadmap) {
        const doneTasks = roadmap.phases
          .flatMap((p) => p.tasks)
          .filter((t) => t.completed)
          .map((t) => t.title);
        if (doneTasks.length > 0) {
          completedSummary = `Completed tasks: ${doneTasks.join(', ')}`;
        }
      }
      const nextPlan = await requestRoadmapPlan(workspace.profile, goalInput, completedSummary);
      setRoadmap(nextPlan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate roadmap.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Personalized Learning Roadmap
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Structured beginner-to-advanced milestones paced to {workspace.profile.weeklyHours} hours/week.
              </p>
            </div>
            <div className="max-w-xl">
              <label htmlFor="roadmap-goal" className="block text-xs font-medium text-slate-700 mb-1">
                Target Career Goal
              </label>
              <input
                id="roadmap-goal"
                type="text"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="e.g., AI/ML Engineer Internship, Backend Software Engineer"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {roadmap && completedCount > 0 && (
              <button
                type="button"
                disabled={loading}
                onClick={() => handleGenerate(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Adapt from Progress
              </button>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleGenerate(false)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              {roadmap ? 'Regenerate Roadmap' : 'Generate Roadmap'}
            </button>
          </div>
        </div>

        {roadmap && (
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">{roadmap.targetGoal}</p>
              <p className="text-xs text-slate-600">{roadmap.summary}</p>
            </div>
            <div className="sm:w-56 shrink-0 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 tabular-nums">
                <span>
                  {completedCount}/{allTasks.length} tasks
                </span>
                <span>{progressPct}% · {roadmap.totalWeeks} wks</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={() => handleGenerate(false)} />}

      {loading && <CardSkeleton rows={4} />}

      {!loading && !roadmap && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <Map className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
          <h3 className="font-display text-lg font-semibold text-slate-900">
            No roadmap generated yet
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Enter a target career goal above and click &ldquo;Generate Roadmap&rdquo; to get a phased weekly learning plan with trackable tasks.
          </p>
        </div>
      )}

      {!loading && roadmap && (
        <div className="space-y-5">
          {roadmap.phases.map((phase) => {
            const phaseDone = phase.tasks.filter((t) => t.completed).length;
            return (
              <section
                key={phase.id}
                className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                      <span className="font-mono tabular-nums">Phase 0{phase.phaseNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{phase.level}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{phase.durationWeeks} weeks</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                      {phase.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-0.5">{phase.objective}</p>
                  </div>
                  <span className="font-mono text-xs font-medium text-slate-700 tabular-nums shrink-0">
                    {phaseDone}/{phase.tasks.length} complete
                  </span>
                </div>

                <ul className="divide-y divide-slate-100">
                  {phase.tasks.map((task) => (
                    <li key={task.id} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => toggleRoadmapTask(phase.id, task.id)}
                        className="w-full flex items-start gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-lg p-1 -m-1"
                      >
                        {task.completed ? (
                          <CheckSquare
                            className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Square
                            className="h-5 w-5 text-slate-400 group-hover:text-indigo-600 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline justify-between gap-3">
                            <p
                              className={`text-sm font-medium ${
                                task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                              }`}
                            >
                              {task.title}
                            </p>
                            <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                              ~{task.estimatedHours}h
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {task.description}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

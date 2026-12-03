import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  Compass,
  ExternalLink,
  FolderGit2,
  Loader2,
  Plus,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { requestProjectIdeas } from '../services/aiClient.ts';
import type { PortfolioProject, ProjectStatus } from '../types/career.ts';
import { CardSkeleton, ErrorBanner, SampleAiBadge } from '../components/StatusAlert.tsx';
import { useToast } from '../components/ToastProvider.tsx';

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'] as const;
const PROJECT_STATUSES: ProjectStatus[] = ['Planned', 'In Progress', 'Shipped'];

export function BuildPage() {
  const {
    workspace,
    addProject,
    restoreProject,
    updateProjectStatus,
    updateProjectLinks,
    toggleProjectStep,
    deleteProject,
  } = useCareer();
  const { showToast } = useToast();

  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]>('Intermediate');
  const [theme, setTheme] = useState('');
  const [ideas, setIdeas] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);

  const [customTitle, setCustomTitle] = useState('');
  const [customProblem, setCustomProblem] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customOutcome, setCustomOutcome] = useState('');
  const [customStack, setCustomStack] = useState('');

  const handleGenerateIdeas = async () => {
    setLoading(true);
    setError('');
    try {
      const generated = await requestProjectIdeas(workspace.profile, difficulty, theme);
      setIdeas(generated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate project ideas.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveIdea = (idea: PortfolioProject) => {
    const alreadySaved = workspace.projects.some(
      (p) => p.title.toLowerCase() === idea.title.toLowerCase()
    );
    if (!alreadySaved) {
      addProject({
        ...idea,
        id: `proj-${Date.now()}`,
      });
      showToast(`Saved "${idea.title}" to your portfolio.`);
    }
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const title = customTitle.trim();
    addProject({
      id: `proj-custom-${Date.now()}`,
      title,
      problemStatement: customProblem.trim() || 'Student portfolio build',
      description: customDesc.trim() || 'Custom portfolio project.',
      expectedOutcome: customOutcome.trim() || 'Demonstrable software artifact with public repository.',
      difficulty,
      techStack: customStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      implementationSteps: [
        { id: 'cs-1', text: 'Define MVP scope and architecture', done: false },
        { id: 'cs-2', text: 'Implement core functionality', done: false },
        { id: 'cs-3', text: 'Write README and deploy live demo', done: false },
      ],
      status: 'Planned',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setCustomTitle('');
    setCustomProblem('');
    setCustomDesc('');
    setCustomOutcome('');
    setCustomStack('');
    setShowCustomForm(false);
    showToast(`Added "${title}" to your portfolio.`);
  };

  return (
    <div className="space-y-8">
      {/* AI Project Generator */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                AI Project Idea Studio
              </h2>
              <SampleAiBadge />
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Turn your current skills into real portfolio projects with problem statements, recommended tech stacks, expected outcomes, and step-by-step milestones.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Public Portfolio
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setShowCustomForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Custom Project
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start">
            {DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficulty(diff)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  difficulty === diff
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          <input
            type="text"
            aria-label="Project theme or domain"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="Optional theme (e.g., Campus Productivity, Healthcare, FinTech)"
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
          />

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerateIdeas}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            Generate Project Ideas
          </button>
        </div>
      </section>

      {showCustomForm && (
        <form
          onSubmit={handleCreateCustom}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-slate-900">
            Add Custom Portfolio Project
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="custom-proj-title" className="block text-xs font-medium text-slate-700 mb-1">
                Project Title
              </label>
              <input
                id="custom-proj-title"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., Campus Transit Tracker"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="custom-proj-stack" className="block text-xs font-medium text-slate-700 mb-1">
                Tech Stack (comma separated)
              </label>
              <input
                id="custom-proj-stack"
                value={customStack}
                onChange={(e) => setCustomStack(e.target.value)}
                placeholder="React, TypeScript, Express"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="custom-proj-problem" className="block text-xs font-medium text-slate-700 mb-1">
                Problem Statement
              </label>
              <input
                id="custom-proj-problem"
                value={customProblem}
                onChange={(e) => setCustomProblem(e.target.value)}
                placeholder="What problem does this project solve?"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="custom-proj-outcome" className="block text-xs font-medium text-slate-700 mb-1">
                Expected Outcome
              </label>
              <input
                id="custom-proj-outcome"
                value={customOutcome}
                onChange={(e) => setCustomOutcome(e.target.value)}
                placeholder="What skill or result does it demonstrate?"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="custom-proj-desc" className="block text-xs font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              id="custom-proj-desc"
              rows={2}
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="Summarize key features and outcome."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Save to Portfolio
            </button>
          </div>
        </form>
      )}

      {error && <ErrorBanner message={error} onRetry={handleGenerateIdeas} />}
      {loading && <CardSkeleton rows={2} />}

      {!loading && ideas.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-base font-semibold text-slate-900">
              AI-generated project ideas
            </h3>
            <SampleAiBadge />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {ideas.map((idea) => {
              const saved = workspace.projects.some(
                (p) => p.title.toLowerCase() === idea.title.toLowerCase()
              );
              return (
                <article
                  key={idea.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium text-slate-500">
                      {idea.difficulty} <span aria-hidden="true">·</span> {idea.techStack.join(' · ')}
                    </p>
                    <h4 className="font-display text-base font-semibold text-slate-900">
                      {idea.title}
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-900">Problem: </span>
                      {idea.problemStatement}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">{idea.description}</p>
                    {idea.expectedOutcome && (
                      <p className="text-xs text-blue-900 bg-blue-50/70 rounded-lg p-2.5 leading-relaxed">
                        <span className="font-semibold">Expected Outcome: </span>
                        {idea.expectedOutcome}
                      </p>
                    )}
                    <ul className="pt-2 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                      {idea.implementationSteps.map((s, idx) => (
                        <li key={s.id}>
                          <span className="font-mono text-slate-400 mr-1.5">{idx + 1}.</span>
                          {s.text}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={saved}
                    onClick={() => handleSaveIdea(idea)}
                    className={`w-full rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                      saved
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {saved ? 'Saved in Portfolio' : 'Convert to Portfolio Project'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Portfolio Project Manager */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            My Portfolio Projects ({workspace.projects.length})
          </h3>
          <Link
            to="/portfolio"
            className="text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap"
          >
            Open public presentation view
          </Link>
        </div>

        {workspace.projects.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-2xs space-y-5">
            <div className="flex items-start gap-4">
              <FolderGit2 className="h-8 w-8 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h4 className="font-display text-lg font-semibold text-slate-900">
                  Start your engineering portfolio in 3 steps
                </h4>
                <p className="text-sm text-slate-600 mt-1">
                  Recruiters look for shipped proof-of-work. Follow this guided workflow to publish your first project:
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
                <p className="font-mono text-blue-700 font-semibold">Step 01</p>
                <p className="font-semibold text-slate-900">Pick a Difficulty & Generate</p>
                <p className="text-slate-600">
                  Choose Beginner, Intermediate, or Advanced above and generate ideas aligned with your skills.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
                <p className="font-mono text-blue-700 font-semibold">Step 02</p>
                <p className="font-semibold text-slate-900">Convert & Track Milestones</p>
                <p className="text-slate-600">
                  Convert an AI suggestion into a tracked portfolio build and check off implementation steps.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
                <p className="font-mono text-blue-700 font-semibold">Step 03</p>
                <p className="font-semibold text-slate-900">Attach Links & Ship</p>
                <p className="text-slate-600">
                  Add your GitHub repository and live demo link, then mark the project Shipped to showcase it.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={handleGenerateIdeas}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Generate My First Project Idea
              </button>
              <button
                type="button"
                onClick={() => setShowCustomForm(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Add Existing Coursework Project
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {workspace.projects.map((proj) => {
              const doneSteps = proj.implementationSteps.filter((s) => s.done).length;
              return (
                <article
                  key={proj.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-slate-500">
                        {proj.difficulty} <span aria-hidden="true">·</span>{' '}
                        {proj.techStack.join(' · ') || 'General'}
                      </p>
                      <h4 className="font-display text-lg font-semibold text-slate-900">
                        {proj.title}
                      </h4>
                      <p className="text-sm text-slate-600 leading-relaxed">{proj.description}</p>
                      {proj.expectedOutcome && (
                        <p className="text-xs text-slate-500 pt-0.5">
                          <strong className="text-slate-700">Expected Outcome:</strong>{' '}
                          {proj.expectedOutcome}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                        {PROJECT_STATUSES.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              updateProjectStatus(proj.id, st);
                              if (st === 'Shipped') {
                                showToast(`Marked "${proj.title}" as Shipped — Readiness Score updated.`);
                              }
                            }}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                              proj.status === st
                                ? st === 'Shipped'
                                  ? 'bg-emerald-600 text-white'
                                  : st === 'In Progress'
                                    ? 'bg-blue-700 text-white'
                                    : 'bg-white text-slate-900 shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const removedIdx = workspace.projects.findIndex((p) => p.id === proj.id);
                          const snapshot = proj;
                          deleteProject(proj.id);
                          showToast(`Removed "${snapshot.title}".`, {
                            tone: 'info',
                            onUndo: () => restoreProject(snapshot, removedIdx),
                          });
                        }}
                        aria-label={`Delete ${proj.title}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {proj.implementationSteps.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <p className="font-semibold text-slate-700">Suggested Milestones</p>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {doneSteps}/{proj.implementationSteps.length} complete
                        </span>
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {proj.implementationSteps.map((step) => (
                          <li key={step.id}>
                            <button
                              type="button"
                              onClick={() => toggleProjectStep(proj.id, step.id)}
                              className="flex items-start gap-2 text-left text-xs text-slate-700 hover:text-slate-950"
                            >
                              {step.done ? (
                                <CheckSquare
                                  className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Square
                                  className="h-4 w-4 text-slate-400 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                              )}
                              <span className={step.done ? 'line-through text-slate-400' : ''}>
                                {step.text}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="url"
                      aria-label={`GitHub repository URL for ${proj.title}`}
                      value={proj.repoUrl ?? ''}
                      onChange={(e) =>
                        updateProjectLinks(proj.id, e.target.value, proj.liveUrl ?? '')
                      }
                      placeholder="GitHub repository URL (https://github.com/...)"
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-700 focus:outline-none"
                    />
                    <input
                      type="url"
                      aria-label={`Live demo URL for ${proj.title}`}
                      value={proj.liveUrl ?? ''}
                      onChange={(e) =>
                        updateProjectLinks(proj.id, proj.repoUrl ?? '', e.target.value)
                      }
                      placeholder="Live project demonstration URL (https://...)"
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

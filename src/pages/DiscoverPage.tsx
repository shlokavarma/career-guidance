import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, GitCompare, Loader2, Sparkles } from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import {
  requestCareerComparison,
  requestDiscoverPaths,
} from '../services/aiClient.ts';
import { CardSkeleton, ErrorBanner, SampleAiBadge } from '../components/StatusAlert.tsx';
import { useToast } from '../components/ToastProvider.tsx';

const EXPLORE_PRESETS = [
  'All matching interests',
  'Software Development',
  'AI & Machine Learning',
  'Data Science & Analytics',
  'Cybersecurity',
  'Cloud Computing & DevOps',
  'Product & UX Engineering',
];

const COMPARISON_PRESETS = [
  { a: 'AI Engineer', b: 'Full-Stack Developer' },
  { a: 'Data Scientist', b: 'Data Analyst' },
  { a: 'Cybersecurity Analyst', b: 'Cloud Engineer' },
];

export function DiscoverPage() {
  const { workspace, setDiscoverResults, setPathComparison, updateProfile } = useCareer();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'simulator' ? 'simulator' : 'explore';

  const [tab, setTab] = useState<'explore' | 'simulator'>(initialTab);
  const [focusArea, setFocusArea] = useState('');
  const [loadingDiscover, setLoadingDiscover] = useState(false);
  const [discoverError, setDiscoverError] = useState('');
  const [selectedNotice, setSelectedNotice] = useState('');

  const [pathA, setPathA] = useState(workspace.pathComparison?.pathA?.name || 'AI Engineer');
  const [pathB, setPathB] = useState(
    workspace.pathComparison?.pathB?.name || 'Full-Stack Developer'
  );
  const [loadingSim, setLoadingSim] = useState(false);
  const [simError, setSimError] = useState('');

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab === 'simulator') setTab('simulator');
    else if (paramTab === 'explore') setTab('explore');
  }, [searchParams]);

  const switchTab = (next: 'explore' | 'simulator') => {
    setTab(next);
    setSearchParams(next === 'simulator' ? { tab: 'simulator' } : {});
  };

  const handleDiscover = async (overrideFocus?: string) => {
    setLoadingDiscover(true);
    setDiscoverError('');
    setSelectedNotice('');
    try {
      const area = overrideFocus !== undefined ? overrideFocus : focusArea;
      const results = await requestDiscoverPaths(
        workspace.profile,
        area === 'All matching interests' ? '' : area
      );
      setDiscoverResults(results);
      showToast('Career path recommendations updated.');
    } catch (err) {
      setDiscoverError(
        err instanceof Error ? err.message : 'Unable to generate career recommendations.'
      );
    } finally {
      setLoadingDiscover(false);
    }
  };

  const handleSelectTargetRole = (title: string) => {
    const existingGoals = workspace.profile.careerGoals;
    const nextGoals = existingGoals.includes(title) ? existingGoals : [title, ...existingGoals];
    updateProfile({ targetRole: title, careerGoals: nextGoals });
    setSelectedNotice(`"${title}" set as your active target role across Skill Gaps and Roadmap.`);
    showToast(`Target role set to ${title}.`);
  };

  const handleCompare = async (overrideA?: string, overrideB?: string) => {
    const a = (overrideA ?? pathA).trim();
    const b = (overrideB ?? pathB).trim();
    if (!a || !b) {
      setSimError('Please enter both career paths to compare.');
      return;
    }
    setLoadingSim(true);
    setSimError('');
    try {
      const result = await requestCareerComparison(workspace.profile, a, b);
      setPathComparison(result);
      showToast('Side-by-side path comparison updated.');
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Unable to compare career paths.');
    } finally {
      setLoadingSim(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation between Career Explorer & Career Path Simulator */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => switchTab('explore')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'explore'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Career Explorer
          </button>
          <button
            type="button"
            onClick={() => switchTab('simulator')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'simulator'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
            Career Path Simulator
          </button>
        </div>
      </div>

      {tab === 'explore' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    AI Career Path Discovery
                  </h2>
                  <SampleAiBadge />
                </div>
                <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                  Explore tailored technology career directions based on {workspace.profile?.name || 'your'} skills,{' '}
                  {(workspace.profile?.academicYear || 'undergraduate').toLowerCase()} background, and {workspace.profile?.weeklyHours ?? 8} hrs/week pace.
                </p>
              </div>
              <button
                type="button"
                disabled={loadingDiscover}
                onClick={() => handleDiscover()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {loadingDiscover ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                {workspace.discoverResults.length > 0
                  ? 'Refresh recommendations'
                  : 'Discover career paths'}
              </button>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label htmlFor="discover-focus" className="sr-only">
                  Explore a specific career area
                </label>
                <input
                  id="discover-focus"
                  type="text"
                  value={focusArea}
                  onChange={(e) => setFocusArea(e.target.value)}
                  placeholder="Optional: focus on a field (e.g., Cybersecurity, Embedded AI, FinTech)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EXPLORE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={loadingDiscover}
                    onClick={() => {
                      const next = preset === 'All matching interests' ? '' : preset;
                      setFocusArea(next);
                      handleDiscover(preset);
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      focusArea === preset || (!focusArea && preset === 'All matching interests')
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {discoverError && <ErrorBanner message={discoverError} onRetry={() => handleDiscover()} />}

          {selectedNotice && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-900"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{selectedNotice}</span>
              </div>
              <Link
                to="/learn"
                className="inline-flex items-center gap-1 font-medium text-emerald-900 underline underline-offset-2 whitespace-nowrap"
              >
                Run Skill Gap Detector
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}

          {loadingDiscover && <CardSkeleton rows={3} />}

          {!loadingDiscover && workspace.discoverResults.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
              <Compass className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Ready to explore matching career paths
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Click &ldquo;Discover Career Paths&rdquo; to receive tailored career recommendations with beginner explanations, skill comparisons, and next steps.
              </p>
            </div>
          )}

          {!loadingDiscover && workspace.discoverResults.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {workspace.discoverResults.map((rec) => {
                const isActiveTarget = workspace.profile.targetRole === rec.title;
                return (
                  <article
                    key={rec.id}
                    className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            {rec.category} <span aria-hidden="true">·</span>{' '}
                            <span className="tabular-nums">{rec.estimatedEntryTimeline}</span>
                          </p>
                          <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                            {rec.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectTargetRole(rec.title)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            isActiveTarget
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {isActiveTarget ? 'Active target' : 'Set as target'}
                        </button>
                      </div>

                      <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
                        <p>
                          <span className="font-semibold text-slate-900">What this role does: </span>
                          {rec.beginnerExplanation}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-900">Why it fits you: </span>
                          {rec.suitabilityReason}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
                        <div>
                          <p className="font-semibold text-emerald-800 mb-1">Matched skills</p>
                          <p className="text-slate-600 leading-relaxed">
                            {(rec.matchedSkills ?? []).length > 0
                              ? (rec.matchedSkills ?? []).join(' · ')
                              : 'Foundational academic mindset'}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-amber-800 mb-1">Skills to build</p>
                          <p className="text-slate-600 leading-relaxed">
                            {(rec.missingSkills ?? []).length > 0
                              ? (rec.missingSkills ?? []).join(' · ')
                              : (rec.requiredSkills ?? []).join(' · ')}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                      <p className="text-xs font-semibold text-slate-800 mb-2">Suggested Next Steps</p>
                      <ul className="space-y-1.5 text-xs text-slate-600">
                        {(rec.nextSteps ?? []).map((step, sIdx) => (
                          <li key={sIdx} className="flex items-start gap-2">
                            <span className="font-mono text-slate-400 tabular-nums">{sIdx + 1}.</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'simulator' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Career Path Simulator
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Compare two career tracks side by side across required skills, prerequisites, projects, milestones, and alignment with your current profile.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {COMPARISON_PRESETS.map((pair) => (
                <button
                  key={`${pair.a}-${pair.b}`}
                  type="button"
                  disabled={loadingSim}
                  onClick={() => {
                    setPathA(pair.a);
                    setPathB(pair.b);
                    handleCompare(pair.a, pair.b);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-800"
                >
                  {pair.a} vs {pair.b}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 items-end">
              <div className="sm:col-span-5">
                <label htmlFor="sim-path-a" className="block text-xs font-medium text-slate-700 mb-1">
                  Career Path A
                </label>
                <input
                  id="sim-path-a"
                  type="text"
                  value={pathA}
                  onChange={(e) => setPathA(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-5">
                <label htmlFor="sim-path-b" className="block text-xs font-medium text-slate-700 mb-1">
                  Career Path B
                </label>
                <input
                  id="sim-path-b"
                  type="text"
                  value={pathB}
                  onChange={(e) => setPathB(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  disabled={loadingSim}
                  onClick={() => handleCompare()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {loadingSim ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <GitCompare className="h-4 w-4" aria-hidden="true" />
                  )}
                  Compare
                </button>
              </div>
            </div>
          </div>

          {simError && <ErrorBanner message={simError} onRetry={() => handleCompare()} />}
          {loadingSim && <CardSkeleton rows={3} />}

          {!loadingSim && workspace.pathComparison?.pathA && workspace.pathComparison?.pathB && (
            <div className="space-y-5">
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-blue-900">
                    Profile alignment summary · Stronger current match: {workspace.pathComparison.bestCurrentFit}
                  </p>
                  <SampleAiBadge />
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {workspace.pathComparison.fitExplanation}
                </p>
                <p className="text-xs text-slate-600">{workspace.pathComparison.caveatNote}</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {[workspace.pathComparison.pathA, workspace.pathComparison.pathB].map((side) => (
                  <section
                    key={side.name}
                    className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {side.name}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{side.overview}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectTargetRole(side.name)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        Choose path
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900 mb-1">Required Technical Skills</p>
                        <p className="text-slate-700">{(side.requiredTechnicalSkills ?? []).join(' · ')}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-emerald-800 mb-1">
                          Overlap with Your Current Skills
                        </p>
                        <p className="text-slate-700">
                          {(side.overlapWithStudentSkills ?? []).length > 0
                            ? (side.overlapWithStudentSkills ?? []).join(' · ')
                            : 'Foundational transfer only — new core stack required'}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 mb-1">Learning Prerequisites</p>
                        <ul className="space-y-1 text-slate-600">
                          {(side.learningPrerequisites ?? []).map((p, i) => (
                            <li key={i}>· {p}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 mb-1">Suggested Projects</p>
                        <ul className="space-y-1 text-slate-600">
                          {(side.suggestedProjects ?? []).map((p, i) => (
                            <li key={i}>· {p}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 mb-1">Key Learning Milestones</p>
                        <ul className="space-y-1 text-slate-600">
                          {(side.learningMilestones ?? []).map((m, i) => (
                            <li key={i}>
                              <span className="font-mono text-slate-400 mr-1.5">{i + 1}.</span>
                              {m}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 mb-1">Common Job Roles</p>
                        <p className="text-slate-700">{(side.commonJobRoles ?? []).join(' · ')}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 mb-1">Relevant Student Opportunities</p>
                        <p className="text-slate-600">{(side.relevantOpportunities ?? []).join(' · ')}</p>
                      </div>
                    </div>
                  </section>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

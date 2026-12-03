import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckSquare,
  ExternalLink,
  Loader2,
  Map,
  RefreshCw,
  Sparkles,
  Square,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import {
  requestLearningRecommendations,
  requestRoadmapPlan,
  requestSkillGapAnalysis,
} from '../services/aiClient.ts';
import type { SkillClassification, SkillProgressStatus } from '../types/career.ts';
import { CardSkeleton, ErrorBanner, SampleAiBadge } from '../components/StatusAlert.tsx';
import { useToast } from '../components/ToastProvider.tsx';

type LearnTab = 'gaps' | 'resources' | 'roadmap';

const LEVEL_FILTERS = ['All', 'Beginner', 'Intermediate', 'Advanced'] as const;
const STATUS_OPTIONS: SkillProgressStatus[] = ['Not Started', 'Learning', 'Completed'];

const CLASS_STYLES: Record<
  SkillClassification,
  { bar: string; text: string; bg: string; width: string }
> = {
  Strong: {
    bar: 'bg-emerald-600',
    text: 'text-emerald-900',
    bg: 'bg-emerald-50 border-emerald-200',
    width: '100%',
  },
  Intermediate: {
    bar: 'bg-blue-600',
    text: 'text-blue-900',
    bg: 'bg-blue-50 border-blue-200',
    width: '72%',
  },
  Basic: {
    bar: 'bg-amber-500',
    text: 'text-amber-900',
    bg: 'bg-amber-50 border-amber-200',
    width: '42%',
  },
  Missing: {
    bar: 'bg-rose-500',
    text: 'text-rose-900',
    bg: 'bg-rose-50 border-rose-200',
    width: '12%',
  },
};

export function LearnPage() {
  const {
    workspace,
    updateProfile,
    setSkillGapReport,
    setLearningPlan,
    updateSkillStatus,
    setRoadmap,
    toggleRoadmapTask,
    addProject,
  } = useCareer();
  const { showToast } = useToast();

  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const resolveInitialTab = (): LearnTab => {
    if (location.pathname === '/roadmap') return 'roadmap';
    const t = searchParams.get('tab');
    if (t === 'roadmap' || t === 'resources' || t === 'gaps') return t;
    return 'gaps';
  };

  const [tab, setTab] = useState<LearnTab>(resolveInitialTab);
  const [targetRole, setTargetRole] = useState(
    workspace.skillGapReport?.targetRole ||
      workspace.roadmap?.targetGoal ||
      workspace.profile.targetRole ||
      workspace.profile.careerGoals[0] ||
      'Full-Stack Software Engineer'
  );

  // Skill Gap State
  const [loadingGaps, setLoadingGaps] = useState(false);
  const [gapError, setGapError] = useState('');

  // Learning Resources State
  const [levelFilter, setLevelFilter] = useState<(typeof LEVEL_FILTERS)[number]>('All');
  const [loadingResources, setLoadingResources] = useState(false);
  const [resourceError, setResourceError] = useState('');

  // Roadmap State
  const [weeklyHours, setWeeklyHours] = useState(workspace.profile.weeklyHours);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [roadmapError, setRoadmapError] = useState('');

  useEffect(() => {
    if (location.pathname === '/roadmap') {
      setTab('roadmap');
      return;
    }
    const t = searchParams.get('tab');
    if (t === 'roadmap' || t === 'resources' || t === 'gaps') {
      setTab(t);
    }
  }, [location.pathname, searchParams]);

  const switchTab = (next: LearnTab) => {
    setTab(next);
    setSearchParams(next === 'gaps' ? {} : { tab: next });
  };

  const handleAnalyzeGaps = async () => {
    setLoadingGaps(true);
    setGapError('');
    try {
      const report = await requestSkillGapAnalysis(
        workspace.profile,
        targetRole,
        workspace.projects
      );
      setSkillGapReport(report);
      showToast('Skill gap analysis updated.');
    } catch (err) {
      setGapError(err instanceof Error ? err.message : 'Unable to run skill gap analysis.');
    } finally {
      setLoadingGaps(false);
    }
  };

  const handleAnalyzeResources = async () => {
    setLoadingResources(true);
    setResourceError('');
    try {
      const skills = await requestLearningRecommendations(workspace.profile, targetRole);
      setLearningPlan(skills);
      showToast('Learning resource tracks updated.');
    } catch (err) {
      setResourceError(
        err instanceof Error ? err.message : 'Unable to generate learning recommendations.'
      );
    } finally {
      setLoadingResources(false);
    }
  };

  const handleGenerateRoadmap = async (adaptFromProgress = false, gapSkillsOverride?: string[]) => {
    setLoadingRoadmap(true);
    setRoadmapError('');
    try {
      if (weeklyHours !== workspace.profile.weeklyHours) {
        updateProfile({ weeklyHours });
      }
      let completedSummary = '';
      if (adaptFromProgress && workspace.roadmap) {
        const doneTasks = workspace.roadmap.phases
          .flatMap((p) => p.tasks)
          .filter((t) => t.completed)
          .map((t) => t.title);
        if (doneTasks.length > 0) {
          completedSummary = `Completed tasks: ${doneTasks.join(', ')}`;
        }
      }

      const gapsToUse =
        gapSkillsOverride ??
        workspace.skillGapReport?.skills
          .filter((s) => s.classification === 'Missing' || s.classification === 'Basic')
          .map((s) => s.skillName);

      const nextPlan = await requestRoadmapPlan(
        { ...workspace.profile, weeklyHours },
        targetRole,
        completedSummary,
        gapsToUse
      );
      setRoadmap(nextPlan);
      switchTab('roadmap');
      showToast(adaptFromProgress ? 'Roadmap adapted to your progress.' : 'Interactive roadmap generated.');
    } catch (err) {
      setRoadmapError(err instanceof Error ? err.message : 'Failed to generate roadmap.');
    } finally {
      setLoadingRoadmap(false);
    }
  };

  const gapReport = workspace.skillGapReport;
  const gapCounts = gapReport
    ? {
        Strong: gapReport.skills.filter((s) => s.classification === 'Strong').length,
        Intermediate: gapReport.skills.filter((s) => s.classification === 'Intermediate').length,
        Basic: gapReport.skills.filter((s) => s.classification === 'Basic').length,
        Missing: gapReport.skills.filter((s) => s.classification === 'Missing').length,
      }
    : null;

  const filteredResources = workspace.learningPlan.filter((item) =>
    levelFilter === 'All' ? true : item.level === levelFilter
  );
  const completedResourcesCount = workspace.learningPlan.filter(
    (s) => s.status === 'Completed'
  ).length;

  const roadmap = workspace.roadmap;
  const allTasks = roadmap ? roadmap.phases.flatMap((p) => p.tasks) : [];
  const completedCount = allTasks.filter((t) => t.completed).length;
  const progressPct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Unified Learn Navigation & Target Role */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => switchTab('gaps')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'gaps'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            AI Skill Gap Detector
          </button>
          <button
            type="button"
            onClick={() => switchTab('resources')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'resources'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Learning Resources
          </button>
          <button
            type="button"
            onClick={() => switchTab('roadmap')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'roadmap'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Map className="h-3.5 w-3.5" aria-hidden="true" />
            Interactive Roadmap
          </button>
        </div>
      </div>

      {/* TAB 1: AI SKILL GAP DETECTOR */}
      {tab === 'gaps' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex-1 space-y-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      AI Skill Gap Detector
                    </h2>
                    <SampleAiBadge />
                  </div>
                  <p className="text-sm text-slate-600 mt-1">
                    Select a target role to benchmark your existing skills and projects across Strong, Intermediate, Basic, and Missing tiers.
                  </p>
                </div>
                <div className="max-w-xl">
                  <label htmlFor="gap-target-role" className="block text-xs font-medium text-slate-700 mb-1">
                    Target Career or Job Role
                  </label>
                  <input
                    id="gap-target-role"
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g., Full-Stack AI Engineer, Data Analyst, Cloud Engineer"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={loadingGaps}
                onClick={handleAnalyzeGaps}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {loadingGaps ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                {gapReport ? 'Re-run Skill Gap Check' : 'Detect Skill Gaps'}
              </button>
            </div>
          </section>

          {gapError && <ErrorBanner message={gapError} onRetry={handleAnalyzeGaps} />}
          {loadingGaps && <CardSkeleton rows={3} />}

          {!loadingGaps && !gapReport && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
              <BarChart3 className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Benchmark your skills against your target role
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                We compare {workspace.profile.skills.length} listed skills and {workspace.projects.length} projects against real role requirements, then connect missing skills straight to your roadmap.
              </p>
            </div>
          )}

          {!loadingGaps && gapReport && gapCounts && (
            <div className="space-y-6">
              {/* Visual Distribution Chart */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-blue-700">Skill Gap Overview</p>
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {gapReport.targetRole}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">{gapReport.summary}</p>
                  </div>
                  <button
                    type="button"
                    disabled={loadingRoadmap}
                    onClick={() =>
                      handleGenerateRoadmap(
                        false,
                        gapReport.skills
                          .filter(
                            (s) => s.classification === 'Missing' || s.classification === 'Basic'
                          )
                          .map((s) => s.skillName)
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 self-start"
                  >
                    {loadingRoadmap ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {loadingRoadmap ? 'Building roadmap...' : 'Connect gaps to roadmap'}
                  </button>
                </div>

                {roadmapError && (
                  <ErrorBanner
                    message={roadmapError}
                    onRetry={() =>
                      handleGenerateRoadmap(
                        false,
                        gapReport.skills
                          .filter(
                            (s) => s.classification === 'Missing' || s.classification === 'Basic'
                          )
                          .map((s) => s.skillName)
                      )
                    }
                  />
                )}

                {/* Segmented Horizontal Bar Chart */}
                <div className="space-y-2">
                  <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100">
                    {gapReport.skills.length > 0 && (
                      <>
                        <div
                          className="bg-emerald-600 transition-all"
                          style={{
                            width: `${(gapCounts.Strong / gapReport.skills.length) * 100}%`,
                          }}
                          title={`Strong: ${gapCounts.Strong}`}
                        />
                        <div
                          className="bg-blue-600 transition-all"
                          style={{
                            width: `${(gapCounts.Intermediate / gapReport.skills.length) * 100}%`,
                          }}
                          title={`Intermediate: ${gapCounts.Intermediate}`}
                        />
                        <div
                          className="bg-amber-500 transition-all"
                          style={{
                            width: `${(gapCounts.Basic / gapReport.skills.length) * 100}%`,
                          }}
                          title={`Basic: ${gapCounts.Basic}`}
                        />
                        <div
                          className="bg-rose-500 transition-all"
                          style={{
                            width: `${(gapCounts.Missing / gapReport.skills.length) * 100}%`,
                          }}
                          title={`Missing: ${gapCounts.Missing}`}
                        />
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 tabular-nums">
                    <span>Strong: {gapCounts.Strong}</span>
                    <span>Intermediate: {gapCounts.Intermediate}</span>
                    <span>Basic: {gapCounts.Basic}</span>
                    <span>Missing: {gapCounts.Missing}</span>
                  </div>
                </div>
              </section>

              {/* Detailed Skill Comparison Table/Cards */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
                <h4 className="font-display text-base font-semibold text-slate-900">
                  Skill-by-Skill Breakdown
                </h4>
                <div className="divide-y divide-slate-100">
                  {gapReport.skills.map((skill) => {
                    const style = CLASS_STYLES[skill.classification];
                    return (
                      <div
                        key={skill.id}
                        className="py-3.5 first:pt-0 last:pb-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                      >
                        <div className="lg:col-span-4 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {skill.skillName}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500">
                              {skill.importance}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${style.bar}`}
                              style={{ width: style.width }}
                            />
                          </div>
                        </div>
                        <div className="lg:col-span-2">
                          <span
                            className={`inline-block rounded-md border px-2.5 py-0.5 text-xs font-semibold ${style.bg} ${style.text}`}
                          >
                            {skill.classification}
                          </span>
                        </div>
                        <div className="lg:col-span-6 text-xs text-slate-600 space-y-0.5">
                          <p>{skill.gapReason}</p>
                          <p className="font-medium text-slate-800">
                            Next step: {skill.recommendedAction}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Practical Projects to Bridge Missing Skills */}
              {gapReport.recommendedProjects.length > 0 && (
                <section className="space-y-3">
                  <h4 className="font-display text-base font-semibold text-slate-900">
                    Recommended Projects to Close Missing Skills
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {gapReport.recommendedProjects.map((proj, idx) => {
                      const alreadySaved = workspace.projects.some(
                        (p) => p.title.toLowerCase() === proj.title.toLowerCase()
                      );
                      return (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-blue-700">
                              Builds: {proj.targetSkills.join(' · ')}
                            </p>
                            <h5 className="font-display text-base font-semibold text-slate-900">
                              {proj.title}
                            </h5>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {proj.description}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={alreadySaved}
                            onClick={() => {
                              addProject({
                                id: `proj-gap-${Date.now()}-${idx}`,
                                title: proj.title,
                                problemStatement: `Bridges ${proj.targetSkills.join(', ')} gaps for ${gapReport.targetRole}`,
                                description: proj.description,
                                expectedOutcome: `Demonstrates practical proficiency in ${proj.targetSkills.join(', ')}`,
                                difficulty: 'Intermediate',
                                techStack: proj.targetSkills,
                                implementationSteps: [
                                  {
                                    id: `gap-step-1-${idx}`,
                                    text: `Set up project repository and core ${proj.targetSkills[0] ?? 'architecture'}`,
                                    done: false,
                                  },
                                  {
                                    id: `gap-step-2-${idx}`,
                                    text: 'Build main feature workflow and verify edge cases',
                                    done: false,
                                  },
                                  {
                                    id: `gap-step-3-${idx}`,
                                    text: 'Document architecture and publish live demo',
                                    done: false,
                                  },
                                ],
                                status: 'Planned',
                                createdAt: new Date().toISOString().slice(0, 10),
                              });
                              showToast(`Added "${proj.title}" to Build portfolio.`);
                            }}
                            className={`self-start rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                              alreadySaved
                                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'bg-slate-900 text-white hover:bg-slate-800'
                            }`}
                          >
                            {alreadySaved ? 'Saved in portfolio' : 'Add to build portfolio'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LEARNING RESOURCES */}
      {tab === 'resources' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex-1 space-y-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      Focused Learning Resources
                    </h2>
                    <SampleAiBadge />
                  </div>
                  <p className="text-sm text-slate-600 mt-1">
                    Curated documentation, courses, and tutorials per skill so you stay focused without resource overload.
                  </p>
                </div>
                <div className="max-w-lg">
                  <label htmlFor="learn-goal" className="block text-xs font-medium text-slate-700 mb-1">
                    Target Role
                  </label>
                  <input
                    id="learn-goal"
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={loadingResources}
                onClick={handleAnalyzeResources}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {loadingResources ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                {workspace.learningPlan.length > 0
                  ? 'Refresh Resources'
                  : 'Recommend Learning Resources'}
              </button>
            </div>

            {workspace.learningPlan.length > 0 && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {LEVEL_FILTERS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevelFilter(lvl)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        levelFilter === lvl
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
                <p className="font-mono text-xs text-slate-600 tabular-nums">
                  {completedResourcesCount}/{workspace.learningPlan.length} skills completed
                </p>
              </div>
            )}
          </div>

          {resourceError && <ErrorBanner message={resourceError} onRetry={handleAnalyzeResources} />}
          {loadingResources && <CardSkeleton rows={3} />}

          {!loadingResources && workspace.learningPlan.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
              <BookOpen className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Get curated documentation & tutorials
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Click &ldquo;Recommend Learning Resources&rdquo; to generate focused Beginner, Intermediate, and Advanced study tracks.
              </p>
            </div>
          )}

          {!loadingResources && filteredResources.length > 0 && (
            <div className="space-y-4">
              {filteredResources.map((skill) => (
                <article
                  key={skill.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {skill.level} Level <span aria-hidden="true">·</span> Next topic: {skill.nextTopic}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                        {skill.skillName}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        {skill.whyItMatters}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0 self-start">
                      {STATUS_OPTIONS.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateSkillStatus(skill.id, st)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            skill.status === st
                              ? st === 'Completed'
                                ? 'bg-emerald-600 text-white'
                                : st === 'Learning'
                                  ? 'bg-blue-700 text-white'
                                  : 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
                    {skill.resources.slice(0, 3).map((res, idx) => (
                      <a
                        key={idx}
                        href={
                          res.url.startsWith('http')
                            ? res.url
                            : `https://www.google.com/search?q=${encodeURIComponent(res.title)}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="group rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 hover:border-blue-300 hover:bg-white transition-colors flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <span>
                              {res.type} · {res.provider}
                            </span>
                            <ExternalLink
                              className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-700 shrink-0"
                              aria-hidden="true"
                            />
                          </div>
                          <p className="mt-1.5 text-sm font-medium text-slate-900 group-hover:text-blue-800">
                            {res.title}
                          </p>
                        </div>
                        <p className="mt-2 font-mono text-xs text-slate-500 tabular-nums">
                          {res.estimatedTime}
                        </p>
                      </a>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: INTERACTIVE LEARNING ROADMAP */}
      {tab === 'roadmap' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex-1 space-y-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      Interactive Learning Roadmap
                    </h2>
                    <SampleAiBadge />
                  </div>
                  <p className="text-sm text-slate-600 mt-1">
                    Beginner-to-advanced stages with weekly milestones, daily tasks, practical assignments, and project checkpoints.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
                  <div>
                    <label htmlFor="roadmap-goal" className="block text-xs font-medium text-slate-700 mb-1">
                      Target Career Goal
                    </label>
                    <input
                      id="roadmap-goal"
                      type="text"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="roadmap-hours" className="block text-xs font-medium text-slate-700 mb-1">
                      Weekly Study Time ({weeklyHours} hrs/week)
                    </label>
                    <input
                      id="roadmap-hours"
                      type="range"
                      min={2}
                      max={40}
                      value={weeklyHours}
                      onChange={(e) => setWeeklyHours(Number(e.target.value))}
                      className="w-full accent-blue-700 mt-2.5"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {roadmap && completedCount > 0 && (
                  <button
                    type="button"
                    disabled={loadingRoadmap}
                    onClick={() => handleGenerateRoadmap(true)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Adapt to Progress
                  </button>
                )}
                <button
                  type="button"
                  disabled={loadingRoadmap}
                  onClick={() => handleGenerateRoadmap(false)}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
                >
                  {loadingRoadmap ? (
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
                <div className="sm:w-60 shrink-0 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700 tabular-nums">
                    <span>
                      {completedCount}/{allTasks.length} tasks
                    </span>
                    <span>
                      {progressPct}% · {roadmap.totalWeeks} wks
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-blue-700 rounded-full transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {roadmapError && (
            <ErrorBanner message={roadmapError} onRetry={() => handleGenerateRoadmap(false)} />
          )}
          {loadingRoadmap && <CardSkeleton rows={4} />}

          {!loadingRoadmap && !roadmap && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
              <Map className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-slate-900">
                No interactive roadmap generated yet
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Customize your weekly hours and click &ldquo;Generate Roadmap&rdquo; to receive Beginner, Intermediate, and Advanced milestones with practical assignments and checkpoints.
              </p>
            </div>
          )}

          {!loadingRoadmap && roadmap && (
            <div className="space-y-5">
              {roadmap.phases.map((phase) => {
                const phaseDone = phase.tasks.filter((t) => t.completed).length;
                return (
                  <section
                    key={phase.id}
                    className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                          <span className="font-mono tabular-nums">Stage 0{phase.phaseNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-blue-700 font-semibold">{phase.level}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{phase.durationWeeks} weeks</span>
                        </div>
                        <h3 className="font-display text-lg font-semibold text-slate-900">
                          {phase.title}
                        </h3>
                        <p className="text-sm text-slate-600">{phase.objective}</p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums shrink-0">
                        {phaseDone}/{phase.tasks.length} complete
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                        <p className="font-semibold text-slate-900">Weekly Milestone</p>
                        <p className="text-slate-600 mt-0.5">{phase.weeklyMilestone}</p>
                      </div>
                      <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3">
                        <p className="font-semibold text-blue-900">Project Checkpoint</p>
                        <p className="text-slate-700 mt-0.5">{phase.projectCheckpoint}</p>
                      </div>
                    </div>

                    <ul className="divide-y divide-slate-100">
                      {phase.tasks.map((task) => (
                        <li key={task.id} className="py-3 first:pt-0 last:pb-0">
                          <button
                            type="button"
                            onClick={() => toggleRoadmapTask(phase.id, task.id)}
                            className="w-full flex items-start gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-lg p-1 -m-1"
                          >
                            {task.completed ? (
                              <CheckSquare
                                className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            ) : (
                              <Square
                                className="h-5 w-5 text-slate-400 group-hover:text-blue-700 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p
                                  className={`text-sm font-medium ${
                                    task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                                  }`}
                                >
                                  {task.title}
                                </p>
                                <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                                  {task.taskType} · ~{task.estimatedHours}h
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

                    {phase.resources && phase.resources.length > 0 && (
                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs">
                        <span className="font-semibold text-slate-700">Stage Resources:</span>
                        {phase.resources.map((res, rIdx) => (
                          <a
                            key={rIdx}
                            href={
                              res.url.startsWith('http')
                                ? res.url
                                : `https://www.google.com/search?q=${encodeURIComponent(res.title)}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                          >
                            {res.title} ({res.type})
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  Bell,
  BellOff,
  Bookmark,
  Briefcase,
  ExternalLink,
  History,
  Mic,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { requestInterviewPrep } from '../services/aiClient.ts';
import type {
  InterviewPrepResult,
  JobApplicationStatus,
  JobListing,
  OpportunityCategory,
  OpportunityStatus,
} from '../types/career.ts';
import { computeJobMatch, computeOpportunityMatch } from '../utils/readiness.ts';
import { MockInterviewStudio } from '../components/MockInterviewStudio.tsx';
import { CardSkeleton, ErrorBanner, SampleAiBadge } from '../components/StatusAlert.tsx';
import { useToast } from '../components/ToastProvider.tsx';

type OppTab = 'discover' | 'tracker' | 'interview';
type FilterType =
  | 'All'
  | 'Internship'
  | 'New Grad'
  | 'Part-Time Co-op'
  | OpportunityCategory;

const FILTER_TYPES: FilterType[] = [
  'All',
  'Internship',
  'New Grad',
  'Part-Time Co-op',
  'Hackathon',
  'Competition',
  'Scholarship',
  'Workshop',
  'Student Programme',
];

const JOB_STATUSES: JobApplicationStatus[] = [
  'Not Tracked',
  'Saved',
  'Applied',
  'Interviewing',
  'Offer',
  'Archived',
];

const OPP_STATUSES: OpportunityStatus[] = [
  'Not Saved',
  'Saved',
  'Preparing',
  'Submitted',
  'Accepted',
];

export function OpportunitiesPage() {
  const {
    workspace,
    updateOpportunityStatus,
    toggleOpportunityReminder,
    addOpportunity,
    updateJobStatus,
    toggleJobReminder,
    updateJobNotes,
  } = useCareer();
  const { showToast } = useToast();

  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const resolveInitialTab = (): OppTab => {
    if (location.pathname === '/interview') return 'interview';
    const t = searchParams.get('tab');
    if (t === 'interview' || t === 'tracker' || t === 'discover') return t;
    return 'discover';
  };

  const [tab, setTab] = useState<OppTab>(resolveInitialTab);
  const [typeFilter, setTypeFilter] = useState<FilterType>(
    location.pathname === '/jobs' ? 'Internship' : 'All'
  );
  const [search, setSearch] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newOrg, setNewOrg] = useState('');
  const [newCat, setNewCat] = useState<OpportunityCategory>('Hackathon');
  const [newDeadline, setNewDeadline] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const [selectedPrepRole, setSelectedPrepRole] = useState<JobListing | null>(null);
  const [prep, setPrep] = useState<InterviewPrepResult | null>(null);
  const [loadingPrep, setLoadingPrep] = useState(false);
  const [prepError, setPrepError] = useState('');

  useEffect(() => {
    if (location.pathname === '/interview') {
      setTab('interview');
      return;
    }
    if (location.pathname === '/jobs') {
      setTab('discover');
      setTypeFilter('Internship');
      return;
    }
    const t = searchParams.get('tab');
    if (t === 'interview' || t === 'tracker' || t === 'discover') {
      setTab(t);
    }
  }, [location.pathname, searchParams]);

  const switchTab = (next: OppTab) => {
    setTab(next);
    setSearchParams(next === 'discover' ? {} : { tab: next });
  };

  // Unified list of Jobs + Opportunities ranked by personalized match %
  const unifiedFeed = useMemo(() => {
    const jobEntries = workspace.jobs.map((job) => ({
      kind: 'job' as const,
      id: job.id,
      title: job.roleTitle,
      org: job.company,
      typeLabel: job.roleType as FilterType,
      deadline: job.applicationWindow,
      eligibility: job.eligibility ?? 'Undergraduate / early-career students',
      location: job.location,
      requiredSkills: job.requiredSkills,
      description: job.description,
      externalUrl: job.externalUrl,
      isSampleData: job.isSampleData,
      status: job.status,
      reminderEnabled: Boolean(job.reminderEnabled),
      match: computeJobMatch(workspace, job),
      rawJob: job,
    }));

    const oppEntries = workspace.opportunities.map((opp) => ({
      kind: 'opportunity' as const,
      id: opp.id,
      title: opp.title,
      org: opp.organizer,
      typeLabel: opp.category as FilterType,
      deadline: opp.deadline,
      eligibility: opp.eligibility,
      location: opp.locationOrFormat,
      requiredSkills: opp.requiredSkills ?? [],
      description: opp.description,
      externalUrl: opp.externalUrl,
      isSampleData: opp.isSampleData,
      status: opp.status,
      reminderEnabled: Boolean(opp.reminderEnabled),
      match: computeOpportunityMatch(workspace, opp),
      rawOpp: opp,
    }));

    return [...jobEntries, ...oppEntries].sort((a, b) => b.match.percentage - a.match.percentage);
  }, [workspace]);

  const filteredFeed = unifiedFeed.filter((item) => {
    if (typeFilter !== 'All' && item.typeLabel !== typeFilter) return false;
    if (savedOnly && (item.status === 'Not Saved' || item.status === 'Not Tracked')) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.org.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const trackedItems = unifiedFeed.filter(
    (item) => item.status !== 'Not Saved' && item.status !== 'Not Tracked'
  );

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const title = newTitle.trim();
    addOpportunity({
      id: `opp-custom-${Date.now()}`,
      title,
      organizer: newOrg.trim() || 'Self-Added',
      category: newCat,
      deadline: newDeadline.trim() || 'Custom Deadline',
      eligibility: 'Check official page',
      requiredSkills: [],
      locationOrFormat: 'See listing',
      description: newDesc.trim() || 'Student-tracked opportunity.',
      externalUrl: newUrl.trim().startsWith('http') ? newUrl.trim() : 'https://mlh.io',
      isSampleData: false,
      status: 'Saved',
      reminderEnabled: true,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setNewTitle('');
    setNewOrg('');
    setNewDeadline('');
    setNewUrl('');
    setNewDesc('');
    setShowAdd(false);
    showToast(`Saved "${title}" to your tracker.`);
  };

  const handleRoleInterviewPrep = async (job: JobListing) => {
    setSelectedPrepRole(job);
    setLoadingPrep(true);
    setPrepError('');
    setPrep(null);
    try {
      const result = await requestInterviewPrep(
        workspace.profile,
        job.roleTitle,
        job.requiredSkills,
        job.description
      );
      setPrep(result);
    } catch (err) {
      setPrepError(err instanceof Error ? err.message : 'Unable to generate interview prep.');
    } finally {
      setLoadingPrep(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Unified Opportunities Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => switchTab('discover')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'discover'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            Opportunity Matching Engine
          </button>
          <button
            type="button"
            onClick={() => switchTab('tracker')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'tracker'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            Tracker & History ({trackedItems.length})
          </button>
          <button
            type="button"
            onClick={() => switchTab('interview')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'interview'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            AI Mock Interview Studio
          </button>
        </div>

        {tab === 'discover' && (
          <button
            type="button"
            onClick={() => setShowAdd((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Track Custom Opportunity
          </button>
        )}
      </div>

      {/* TAB 1: OPPORTUNITY MATCHING ENGINE */}
      {tab === 'discover' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">
                AI Opportunity Matching Engine
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Ranked for {workspace.profile.name || 'your'} skills, academic year, interests, and preferred location ({workspace.profile.preferredLocation || 'Remote / Hybrid'}). Sample listings are clearly labeled for demonstration and are not live vacancies.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                {FILTER_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      typeFilter === t
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[220px]">
                  <Search
                    className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Search opportunities and roles"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by title, organization, or skill..."
                    className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSavedOnly((p) => !p)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                    savedOnly
                      ? 'border-blue-700 bg-blue-50 text-blue-900'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  Saved / Tracked Only
                </button>
              </div>
            </div>
          </section>

          {showAdd && (
            <form
              onSubmit={handleAddCustom}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
            >
              <h3 className="font-display text-base font-semibold text-slate-900">
                Add Custom Opportunity
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Opportunity Title"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  value={newOrg}
                  onChange={(e) => setNewOrg(e.target.value)}
                  placeholder="Organizer"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value as OpportunityCategory)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Hackathon">Hackathon</option>
                  <option value="Competition">Competition</option>
                  <option value="Scholarship">Scholarship</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Student Programme">Student Programme</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  placeholder="Deadline (e.g., Jan 15, 2027)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="url"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="Official URL (https://...)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Eligibility notes or summary"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
                >
                  Save Opportunity
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              {filteredFeed.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
                  No opportunities match your current filters.
                </div>
              ) : (
                filteredFeed.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-blue-800">{item.typeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.org}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.location}</span>
                          {item.isSampleData && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[11px] text-amber-800">
                                Sample Listing
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-base font-semibold text-slate-900">
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-right">
                          <p className="font-mono text-xs font-bold text-blue-900 tabular-nums">
                            {item.match.percentage}% match
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>

                    <div className="rounded-lg bg-slate-50 p-3 text-xs space-y-1 border border-slate-100">
                      <p className="text-slate-800">
                        <span className="font-semibold">Why it matches: </span>
                        {item.match.reason}
                      </p>
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-800">Eligibility: </span>
                        {item.eligibility} <span aria-hidden="true">·</span>{' '}
                        <span className="font-semibold text-slate-800">Window/Deadline: </span>
                        <span className="tabular-nums">{item.deadline}</span>
                      </p>
                      {item.requiredSkills.length > 0 && (
                        <p className="text-slate-600">
                          <span className="font-semibold text-slate-800">Required Skills: </span>
                          {item.requiredSkills.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        {item.externalUrl && (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                          >
                            Official Program Site
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                        {item.kind === 'job' && (
                          <button
                            type="button"
                            onClick={() => handleRoleInterviewPrep(item.rawJob)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                            Role Interview Prep
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            item.kind === 'job'
                              ? toggleJobReminder(item.id)
                              : toggleOpportunityReminder(item.id)
                          }
                          aria-label={
                            item.reminderEnabled
                              ? `Disable deadline reminder for ${item.title}`
                              : `Enable deadline reminder for ${item.title}`
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                            item.reminderEnabled
                              ? 'border-amber-300 bg-amber-50 text-amber-900'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {item.reminderEnabled ? (
                            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Remind
                        </button>

                        {item.kind === 'job' ? (
                          <select
                            aria-label={`Status for ${item.title}`}
                            value={item.rawJob.status}
                            onChange={(e) => {
                              const next = e.target.value as JobApplicationStatus;
                              updateJobStatus(item.id, next);
                              showToast(
                                next === 'Not Tracked'
                                  ? `Removed "${item.title}" from tracker.`
                                  : `Marked "${item.title}" as ${next}.`
                              );
                            }}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                              item.rawJob.status === 'Not Tracked'
                                ? 'border-slate-300 bg-white text-slate-700'
                                : 'border-blue-300 bg-blue-50 text-blue-900'
                            }`}
                          >
                            {JOB_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st === 'Not Tracked' ? 'Track...' : st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <select
                            aria-label={`Status for ${item.title}`}
                            value={item.rawOpp.status}
                            onChange={(e) => {
                              const next = e.target.value as OpportunityStatus;
                              updateOpportunityStatus(item.id, next);
                              showToast(
                                next === 'Not Saved'
                                  ? `Removed "${item.title}" from tracker.`
                                  : `Marked "${item.title}" as ${next}.`
                              );
                            }}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                              item.rawOpp.status === 'Not Saved'
                                ? 'border-slate-300 bg-white text-slate-700'
                                : 'border-blue-300 bg-blue-50 text-blue-900'
                            }`}
                          >
                            {OPP_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st === 'Not Saved' ? 'Save / Track...' : st}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>

            {/* Right Sidebar: Quick Role Prep */}
            <aside className="lg:col-span-4 space-y-4">
              {prepError && <ErrorBanner message={prepError} />}
              {loadingPrep && <CardSkeleton rows={2} />}

              {!loadingPrep && !prep && !prepError && (
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-3">
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Role Readiness & Quick Prep
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Click &ldquo;Role Interview Prep&rdquo; on any internship/job listing for tailored technical &amp; behavioral questions, or switch to the <strong>AI Mock Interview Studio</strong> tab for graded practice.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchTab('interview')}
                    className="w-full rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Open AI Mock Interview Studio
                  </button>
                </div>
              )}

              {!loadingPrep && prep && (
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-blue-700">
                        Role Prep · {selectedPrepRole?.company}
                      </p>
                      <SampleAiBadge />
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                      {prep.roleTitle}
                    </h3>
                    <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                      {prep.readinessSummary}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-amber-800 mb-1">
                      Skills to Brush Up
                    </p>
                    <p className="text-xs text-slate-700">{prep.skillsToBrushUp.join(' · ')}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-xs font-semibold text-slate-900">Practice Questions</p>
                    {prep.technicalQuestions.map((q, idx) => (
                      <div key={idx} className="rounded-lg bg-slate-50 p-3 text-xs space-y-1">
                        <p className="font-medium text-slate-900">{q.question}</p>
                        <p className="text-slate-600">Tip: {q.tip}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* TAB 2: TRACKER & APPLICATION HISTORY */}
      {tab === 'tracker' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Active Saved &amp; Tracked Pipeline ({trackedItems.length})
            </h2>
            {trackedItems.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                Save an opportunity or track an internship from the Opportunity Matching Engine tab to manage deadlines and notes here.
              </div>
            ) : (
              trackedItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {item.typeLabel} · {item.org} · Deadline: {item.deadline}
                      </p>
                      <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                        {item.title}
                      </h3>
                    </div>
                    <span className="rounded-md bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-semibold text-blue-900">
                      {item.status}
                    </span>
                  </div>
                  {item.kind === 'job' && (
                    <input
                      type="text"
                      aria-label={`Notes for ${item.title}`}
                      value={item.rawJob.notes ?? ''}
                      onChange={(e) => updateJobNotes(item.id, e.target.value)}
                      placeholder="Application notes, referral contacts, or follow-up dates..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-700 focus:outline-none"
                    />
                  )}
                </div>
              ))
            )}
          </section>

          <section className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Application History
            </h2>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              {workspace.applicationHistory.length === 0 ? (
                <p className="text-xs text-slate-600">
                  Status updates for saved internships and opportunities will be logged here chronologically.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {workspace.applicationHistory.map((ev) => (
                    <li key={ev.id} className="py-2.5 first:pt-0 last:pb-0 flex items-baseline justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">{ev.itemTitle}</p>
                        <p className="text-slate-500">
                          {ev.kind} · Moved to <strong className="text-slate-800">{ev.status}</strong>
                        </p>
                      </div>
                      <span className="font-mono text-slate-500 tabular-nums shrink-0">
                        {ev.timestamp}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: AI MOCK INTERVIEW STUDIO */}
      {tab === 'interview' && <MockInterviewStudio />}
    </div>
  );
}

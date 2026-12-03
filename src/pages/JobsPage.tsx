import { useState } from 'react';
import { Briefcase, Loader2, Sparkles } from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { requestInterviewPrep } from '../services/aiClient.ts';
import type { InterviewPrepResult, JobApplicationStatus, JobListing } from '../types/career.ts';
import { CardSkeleton, ErrorBanner } from '../components/StatusAlert.tsx';

const JOB_STATUSES: JobApplicationStatus[] = [
  'Not Tracked',
  'Saved',
  'Applied',
  'Interviewing',
  'Offer',
  'Archived',
];

export function JobsPage() {
  const { workspace, updateJobStatus, updateJobNotes } = useCareer();
  const [filterStatus, setFilterStatus] = useState<'All' | 'Tracked'>('All');
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [prep, setPrep] = useState<InterviewPrepResult | null>(null);
  const [loadingPrep, setLoadingPrep] = useState(false);
  const [error, setError] = useState('');

  const studentSkillsLower = workspace.profile.skills.map((s) => s.toLowerCase());

  const visibleJobs = workspace.jobs.filter((job) =>
    filterStatus === 'All' ? true : job.status !== 'Not Tracked'
  );

  const handlePrepareInterview = async (job: JobListing) => {
    setSelectedJob(job);
    setLoadingPrep(true);
    setError('');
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
      setError(err instanceof Error ? err.message : 'Unable to generate interview prep.');
    } finally {
      setLoadingPrep(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Internships & Entry-Level Jobs
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Compare sample student roles against your skillset, track applications, and generate tailored interview prep. Sample listings are illustrative only and not live job vacancies.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setFilterStatus('All')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              filterStatus === 'All'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Sample Roles
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('Tracked')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              filterStatus === 'Tracked'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Tracker
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          {visibleJobs.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
              <Briefcase className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-800">No tracked applications yet</p>
              <p className="text-xs text-slate-600">
                Switch to &ldquo;All Sample Roles&rdquo; to save or track an internship.
              </p>
            </div>
          ) : (
            visibleJobs.map((job) => {
              const matched = job.requiredSkills.filter((req) =>
                studentSkillsLower.some(
                  (s) => s.includes(req.toLowerCase()) || req.toLowerCase().includes(s)
                )
              );
              const missing = job.requiredSkills.filter((req) => !matched.includes(req));

              return (
                <article
                  key={job.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {job.roleType} · {job.company} · {job.location}
                      </p>
                      <h3 className="font-display text-base font-semibold text-slate-900 mt-1">
                        {job.roleTitle}
                      </h3>
                    </div>
                    <select
                      aria-label={`Application status for ${job.roleTitle}`}
                      value={job.status}
                      onChange={(e) =>
                        updateJobStatus(job.id, e.target.value as JobApplicationStatus)
                      }
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium shrink-0 ${
                        job.status === 'Not Tracked'
                          ? 'border-slate-300 bg-white text-slate-700'
                          : 'border-indigo-300 bg-indigo-50 text-indigo-900'
                      }`}
                    >
                      {JOB_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st === 'Not Tracked' ? 'Track Role...' : st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{job.description}</p>

                  <div className="text-xs space-y-1 pt-2 border-t border-slate-100">
                    <p>
                      <span className="font-semibold text-emerald-800">Skills matched: </span>
                      <span className="text-slate-700">
                        {matched.length > 0 ? matched.join(' · ') : 'Transferable fundamentals'}
                      </span>
                    </p>
                    {missing.length > 0 && (
                      <p>
                        <span className="font-semibold text-amber-800">Suggested to brush up: </span>
                        <span className="text-slate-700">{missing.join(' · ')}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      aria-label={`Notes for ${job.roleTitle}`}
                      value={job.notes ?? ''}
                      onChange={(e) => updateJobNotes(job.id, e.target.value)}
                      placeholder="Add personal application notes or referral reminders..."
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handlePrepareInterview(job)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      AI Interview Prep
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <aside className="lg:col-span-5">
          {error && <ErrorBanner message={error} />}
          {loadingPrep && <CardSkeleton rows={2} />}

          {!loadingPrep && !prep && !error && (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-2.5">
              <Briefcase className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Role Readiness & Interview Prep
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Select &ldquo;AI Interview Prep&rdquo; on any role card to get readiness feedback, technical practice questions, and behavioral STAR prompts tailored to your profile.
              </p>
            </div>
          )}

          {!loadingPrep && prep && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Interview Preparation · {selectedJob?.company}
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                  {prep.roleTitle}
                </h3>
                <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                  {prep.readinessSummary}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-amber-800 mb-1.5">
                  Skills to Strengthen Before Applying
                </h4>
                <p className="text-xs text-slate-700">{prep.skillsToBrushUp.join(' · ')}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-semibold text-slate-800">Technical Practice</h4>
                {prep.technicalQuestions.map((q, idx) => (
                  <div key={idx} className="rounded-lg bg-slate-50 p-3 space-y-1 text-xs">
                    <p className="font-medium text-slate-900">{q.question}</p>
                    <p className="text-slate-500">Focus: {q.focusArea}</p>
                    <p className="text-slate-700">Tip: {q.tip}</p>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-semibold text-slate-800">Behavioral Questions</h4>
                {prep.behavioralQuestions.map((q, idx) => (
                  <div key={idx} className="rounded-lg bg-slate-50 p-3 space-y-1 text-xs">
                    <p className="font-medium text-slate-900">{q.question}</p>
                    <p className="text-slate-700">STAR Hint: {q.starHint}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

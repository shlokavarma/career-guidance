import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Flame,
  Map,
  Target,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { computeAchievements } from '../utils/achievements.ts';
import {
  computeCareerReadiness,
  computeJobMatch,
} from '../utils/readiness.ts';

function ReadinessGauge({ score }: { score: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative h-32 w-32 shrink-0 flex items-center justify-center">
      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 124 124" aria-hidden="true">
        <circle
          cx="62"
          cy="62"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="10"
        />
        <circle
          cx="62"
          cy="62"
          r={radius}
          fill="none"
          stroke="#1d4ed8"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
          {score}
        </span>
        <span className="text-[11px] font-medium text-slate-500">/ 100</span>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { workspace, mode } = useCareer();
  const { profile, roadmap, learningPlan, skillGapReport, opportunities, jobs } = workspace;

  const readiness = computeCareerReadiness(workspace);
  const { badges, earnedCount, streakDays } = computeAchievements(workspace);

  const allRoadmapTasks = roadmap ? roadmap.phases.flatMap((p) => p.tasks) : [];
  const completedRoadmapTasks = allRoadmapTasks.filter((t) => t.completed).length;
  const roadmapPct = allRoadmapTasks.length
    ? Math.round((completedRoadmapTasks / allRoadmapTasks.length) * 100)
    : 0;
  const nextRoadmapTask = allRoadmapTasks.find((t) => !t.completed);

  const completedSkills = learningPlan.filter((s) => s.status === 'Completed').length;
  const strongOrInterGaps = skillGapReport
    ? skillGapReport.skills.filter(
        (s) => s.classification === 'Strong' || s.classification === 'Intermediate'
      ).length
    : 0;

  const rankedJobs = [...jobs]
    .map((job) => ({ job, match: computeJobMatch(workspace, job) }))
    .sort((a, b) => b.match.percentage - a.match.percentage)
    .slice(0, 3);

  const upcomingOpportunities = opportunities
    .filter((o) => o.status !== 'Not Saved')
    .slice(0, 3);
  const displayOpportunities =
    upcomingOpportunities.length > 0 ? upcomingOpportunities : opportunities.slice(0, 3);

  const earnedBadges = badges.filter((b) => b.earned);
  const recentBadges = (earnedBadges.length > 0 ? earnedBadges : badges).slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Top Personalized Welcome & Career Goal Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span>{mode === 'demo' ? 'Sample Demo Workspace' : 'Personal Workspace'}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.academicYear}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.degreeBranch}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Class of {profile.graduationYear}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Welcome back, {profile.name || 'Student'}.
          </h2>
          <p className="text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
            <Target className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
            <span>
              Current Career Goal:{' '}
              <strong className="font-semibold text-slate-900">
                {profile.targetRole || profile.careerGoals[0] || 'Explore career paths in Discover'}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{profile.weeklyHours} hrs/week pace</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2">
            <Flame className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <div>
              <p className="text-[11px] text-slate-500">Activity Streak</p>
              <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {streakDays} day{streakDays === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2">
            <Award className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <div>
              <p className="text-[11px] text-slate-500">Badges Earned</p>
              <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {earnedCount}/{badges.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Career Readiness Score & Category Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-5">
              <ReadinessGauge score={readiness.overallScore} />
              <div>
                <p className="text-xs font-semibold text-blue-700">Career Readiness Score</p>
                <h3 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                  {readiness.bandLabel}
                </h3>
                <p className="text-xs text-slate-600 mt-1 max-w-sm leading-relaxed">
                  Calculated live from your skills, projects, resume analysis, mock interviews, roadmap tasks, and applications.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            {readiness.categories.map((cat) => (
              <div key={cat.id} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800">{cat.label}</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {cat.score}/{cat.maxScore}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-700 rounded-full transition-all duration-300"
                    style={{ width: `${cat.percentage}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 truncate">{cat.detail}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-xs">
            <div>
              <p className="font-semibold text-emerald-800 mb-1.5">Current Strengths</p>
              <ul className="space-y-1 text-slate-600">
                {readiness.strengths.map((s, i) => (
                  <li key={i}>· {s}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-amber-800 mb-1.5">Priority Areas to Strengthen</p>
              <ul className="space-y-1 text-slate-600">
                {readiness.weaknesses.map((w, i) => (
                  <li key={i}>· {w}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Suggested Next Actions & Next Best Move */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Next best move
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Highest-leverage step to raise your Career Readiness Score right now.
              </p>
            </div>

            {readiness.suggestions.length === 0 ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  All core modules are active. Keep shipping projects, tracking applications, and reviewing feedback with your AI Career Mentor.
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2.5">
                  <span className="text-[11px] font-semibold text-blue-800">Recommended priority</span>
                  <p className="text-sm font-medium text-slate-900 leading-relaxed">
                    {readiness.suggestions[0].text}
                  </p>
                  <Link
                    to={readiness.suggestions[0].to}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors"
                  >
                    {readiness.suggestions[0].actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {readiness.suggestions.slice(1).length > 0 && (
                  <ul className="space-y-2">
                    {readiness.suggestions.slice(1).map((sug, i) => (
                      <li
                        key={i}
                        className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 flex flex-col justify-between gap-2"
                      >
                        <p className="text-xs text-slate-700 leading-relaxed">{sug.text}</p>
                        <Link
                          to={sug.to}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 self-start"
                        >
                          {sug.actionLabel}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <Link to="/discover?tab=simulator" className="font-medium text-slate-700 hover:text-blue-700">
              Compare career paths
            </Link>
            <Link to="/opportunities?tab=interview" className="font-medium text-blue-700 hover:text-blue-900">
              Launch mock interview
            </Link>
          </div>
        </div>
      </section>

      {/* Skill Progress + Active Roadmap */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Skill Development Progress
              </h3>
              <BookOpen className="h-4 w-4 text-blue-700" aria-hidden="true" />
            </div>

            {skillGapReport ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">
                  Target: <strong className="text-slate-900">{skillGapReport.targetRole}</strong> ·{' '}
                  <span className="tabular-nums">
                    {strongOrInterGaps}/{skillGapReport.skills.length} skills at Intermediate or Strong
                  </span>
                </p>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {(['Strong', 'Intermediate', 'Basic', 'Missing'] as const).map((cls) => {
                    const count = skillGapReport.skills.filter((s) => s.classification === cls).length;
                    return (
                      <div key={cls} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                          {count}
                        </p>
                        <p className="text-[11px] text-slate-600">{cls}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Listed skills: {profile.skills.length ? profile.skills.join(' · ') : 'None added yet'}.
                  {learningPlan.length > 0 && ` (${completedSkills}/${learningPlan.length} learning modules completed)`}
                </p>
                <p className="text-xs text-slate-500">
                  Run the AI Skill Gap Detector to benchmark your stack against your target role.
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100">
            <Link
              to="/learn"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              Open Skill Gap Detector & Resources
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Active Learning Roadmap
              </h3>
              <Map className="h-4 w-4 text-blue-700" aria-hidden="true" />
            </div>

            {roadmap ? (
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 truncate">{roadmap.targetGoal}</span>
                  <span className="font-mono text-slate-600 tabular-nums shrink-0">
                    {completedRoadmapTasks}/{allRoadmapTasks.length} tasks ({roadmapPct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-700 rounded-full transition-all"
                    style={{ width: `${roadmapPct}%` }}
                  />
                </div>
                {nextRoadmapTask && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Next up: </span>
                    {nextRoadmapTask.title}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed">
                No active roadmap generated yet. Build a beginner-to-advanced weekly schedule customized to {profile.weeklyHours} hrs/week.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100">
            <Link
              to="/learn?tab=roadmap"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              {roadmap ? 'Continue Learning Roadmap' : 'Generate Interactive Roadmap'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Recommended Internships, Deadlines & Recent Achievements */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Recommended Sample Roles
              </h3>
              <Briefcase className="h-4 w-4 text-blue-700" aria-hidden="true" />
            </div>
            <ul className="divide-y divide-slate-100">
              {rankedJobs.map(({ job, match }) => (
                <li key={job.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900 truncate">{job.roleTitle}</p>
                    <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums shrink-0">
                      {match.percentage}% match
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">{job.company}</p>
                </li>
              ))}
            </ul>
          </div>
          <Link
            to="/opportunities"
            className="pt-3 border-t border-slate-100 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            Explore Matched Roles
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Upcoming Opportunity Cycles
              </h3>
              <CalendarClock className="h-4 w-4 text-blue-700" aria-hidden="true" />
            </div>
            <ul className="divide-y divide-slate-100">
              {displayOpportunities.map((opp) => (
                <li key={opp.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                  <p className="text-xs font-semibold text-slate-900 truncate">{opp.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {opp.category} · {opp.deadline}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <Link
            to="/opportunities"
            className="pt-3 border-t border-slate-100 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            Manage Deadlines & Tracker
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Career Achievements
              </h3>
              <Award className="h-4 w-4 text-blue-700" aria-hidden="true" />
            </div>
            <ul className="divide-y divide-slate-100">
              {recentBadges.map((b) => (
                <li key={b.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{b.title}</p>
                    <p className="text-[11px] text-slate-500">{b.progressText}</p>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-medium shrink-0 ${
                      b.earned ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {b.earned ? 'Earned' : 'Locked'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <Link
            to="/profile?tab=achievements"
            className="pt-3 border-t border-slate-100 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            View All {badges.length} Achievement Badges
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}

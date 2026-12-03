import type { CareerWorkspaceState } from '../types/career.ts';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'Foundation' | 'Learning' | 'Building' | 'Readiness' | 'Outreach';
  earned: boolean;
  progressText: string;
}

export function computeLearningStreak(activityDates: string[]): number {
  if (!activityDates || activityDates.length === 0) return 0;
  const uniqueSorted = Array.from(new Set(activityDates)).sort().reverse();
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  if (uniqueSorted[0] !== today && uniqueSorted[0] !== yesterday) {
    return 0;
  }

  let streak = 1;
  let cursor = new Date(uniqueSorted[0] + 'T00:00:00Z').getTime();
  for (let i = 1; i < uniqueSorted.length; i++) {
    const expectedPrev = new Date(cursor - 86400000).toISOString().slice(0, 10);
    if (uniqueSorted[i] === expectedPrev) {
      streak += 1;
      cursor -= 86400000;
    } else {
      break;
    }
  }
  return streak;
}

export function computeAchievements(workspace: CareerWorkspaceState): {
  badges: AchievementBadge[];
  earnedCount: number;
  streakDays: number;
} {
  const {
    profile,
    discoverResults = [],
    pathComparison,
    skillGapReport,
    roadmap,
    learningPlan = [],
    projects = [],
    resumeAnalysis,
    resume,
    opportunities = [],
    jobs = [],
    mockInterviews = [],
    activityDates = [],
  } = workspace;

  const roadmapTasks = roadmap?.phases ? roadmap.phases.flatMap((p) => p.tasks ?? []) : [];
  const doneRoadmapTasks = roadmapTasks.filter((t) => t.completed).length;
  const completedStages = roadmap?.phases
    ? roadmap.phases.filter((p) => (p.tasks ?? []).length > 0 && (p.tasks ?? []).every((t) => t.completed)).length
    : 0;
  const shippedProjects = projects.filter((p) => p.status === 'Shipped').length;
  const completedSkills = learningPlan.filter((s) => s.status === 'Completed').length;
  const completedMocks = mockInterviews.filter((m) => Boolean(m.finalReport)).length;
  const savedOrApplied =
    opportunities.filter((o) => o.status !== 'Not Saved').length +
    jobs.filter((j) => j.status !== 'Not Tracked').length;

  const badges: AchievementBadge[] = [
    {
      id: 'badge-profile',
      title: 'Profile Architect',
      description: 'Complete your student profile with college, skills, and career goals.',
      category: 'Foundation',
      earned: Boolean(
        profile.name.trim() &&
          profile.college.trim() &&
          profile.skills.length >= 2 &&
          profile.careerGoals.length >= 1
      ),
      progressText: `${profile.skills.length} skills · ${profile.careerGoals.length} goals`,
    },
    {
      id: 'badge-pathfinder',
      title: 'Career Pathfinder',
      description: 'Explore AI career paths or run a Career Path Simulator comparison.',
      category: 'Foundation',
      earned: discoverResults.length > 0 || Boolean(pathComparison),
      progressText:
        discoverResults.length > 0 || pathComparison ? 'Completed' : 'Explore Discover',
    },
    {
      id: 'badge-gap-analyst',
      title: 'Skill Gap Strategist',
      description: 'Run the AI Skill Gap Detector and improve at least one skill.',
      category: 'Learning',
      earned: Boolean(skillGapReport) || completedSkills >= 1,
      progressText: skillGapReport
        ? `${skillGapReport.skills.length} skills mapped`
        : 'Not run yet',
    },
    {
      id: 'badge-roadmap-milestone',
      title: 'Milestone Finisher',
      description: 'Complete 3 or more tasks on your personalized learning roadmap.',
      category: 'Learning',
      earned: doneRoadmapTasks >= 3,
      progressText: `${doneRoadmapTasks}/3 tasks done`,
    },
    {
      id: 'badge-stage-master',
      title: 'Stage Finisher',
      description: 'Complete every task in a full roadmap stage.',
      category: 'Learning',
      earned: completedStages >= 1,
      progressText: `${completedStages} stage(s) complete`,
    },
    {
      id: 'badge-builder',
      title: 'Shipped Builder',
      description: 'Ship at least one practical project in your portfolio.',
      category: 'Building',
      earned: shippedProjects >= 1,
      progressText: `${shippedProjects} shipped project(s)`,
    },
    {
      id: 'badge-identity',
      title: 'ATS-Ready Identity',
      description: 'Run ATS resume analysis and draft a LinkedIn headline.',
      category: 'Readiness',
      earned: Boolean(resumeAnalysis) && Boolean(resume.linkedinHeadline.trim()),
      progressText: resumeAnalysis ? 'ATS analyzed' : 'Pending analysis',
    },
    {
      id: 'badge-interviewer',
      title: 'Interview Contender',
      description: 'Complete a full AI Mock Interview and review your performance report.',
      category: 'Readiness',
      earned: completedMocks >= 1,
      progressText: `${completedMocks} session(s) completed`,
    },
    {
      id: 'badge-outreach',
      title: 'Opportunity Seeker',
      description: 'Save or apply to at least 2 internships, hackathons, or scholarships.',
      category: 'Outreach',
      earned: savedOrApplied >= 2,
      progressText: `${savedOrApplied}/2 tracked`,
    },
  ];

  return {
    badges,
    earnedCount: badges.filter((b) => b.earned).length,
    streakDays: computeLearningStreak(activityDates),
  };
}

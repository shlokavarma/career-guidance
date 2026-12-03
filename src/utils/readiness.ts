import type {
  CareerWorkspaceState,
  JobListing,
} from '../types/career.ts';

export interface ReadinessCategory {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  percentage: number;
  detail: string;
}

export interface CareerReadinessSummary {
  overallScore: number;
  bandLabel: string;
  categories: ReadinessCategory[];
  strengths: string[];
  weaknesses: string[];
  suggestions: { text: string; actionLabel: string; to: string }[];
}

export function computeCareerReadiness(workspace: CareerWorkspaceState): CareerReadinessSummary {
  const {
    profile,
    skillGapReport,
    learningPlan = [],
    roadmap,
    projects = [],
    resume,
    resumeAnalysis,
    mockInterviews = [],
    jobs = [],
    opportunities = [],
  } = workspace;

  const skillsList = profile.skills ?? [];
  const goalsList = profile.careerGoals ?? [];

  // 1. Technical Skills (0-20)
  const skillCountScore = Math.min(12, skillsList.length * 2);
  const completedLearning = learningPlan.filter((s) => s.status === 'Completed').length;
  const activeLearning = learningPlan.filter((s) => s.status === 'Learning').length;
  const strongGaps = skillGapReport?.skills
    ? skillGapReport.skills.filter((s) => s.classification === 'Strong' || s.classification === 'Intermediate').length
    : 0;
  const techBonus = Math.min(8, completedLearning * 2 + activeLearning + (strongGaps >= 3 ? 3 : strongGaps));
  const techScore = Math.min(20, skillCountScore + techBonus);

  // 2. Practical Projects (0-20)
  const shippedCount = projects.filter((p) => p.status === 'Shipped').length;
  const inProgressCount = projects.filter((p) => p.status === 'In Progress').length;
  const plannedCount = projects.filter((p) => p.status === 'Planned').length;
  const linkedCount = projects.filter((p) => Boolean(p.repoUrl?.trim() || p.liveUrl?.trim())).length;
  const projectScore = Math.min(
    20,
    shippedCount * 7 + inProgressCount * 4 + plannedCount * 2 + Math.min(4, linkedCount * 2)
  );

  // 3. Resume Quality (0-20)
  const rawText = resume?.rawText ?? '';
  const summaryText = resume?.summary ?? '';
  const liHeadline = resume?.linkedinHeadline ?? '';
  const liAbout = resume?.linkedinAbout ?? '';
  const wordCount = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;
  const resumeLengthPts = wordCount >= 100 ? 7 : wordCount >= 40 ? 4 : wordCount > 0 ? 2 : 0;
  const summaryPts = summaryText.trim().length >= 30 ? 4 : 0;
  const linkedinPts = (liHeadline.trim() ? 2 : 0) + (liAbout.trim() ? 2 : 0);
  const atsPts = resumeAnalysis ? 5 : 0;
  const resumeScore = Math.min(20, resumeLengthPts + summaryPts + linkedinPts + atsPts);

  // 4. Interview Preparation (0-15)
  const completedMocks = mockInterviews.filter((m) => Boolean(m.finalReport));
  const avgMockScore = completedMocks.length
    ? completedMocks.reduce((acc, m) => acc + (m.finalReport?.averageScore ?? 0), 0) / completedMocks.length
    : 0;
  const interviewScore = Math.min(
    15,
    completedMocks.length * 5 + (avgMockScore >= 7 ? 5 : avgMockScore >= 5 ? 3 : completedMocks.length > 0 ? 1 : 0)
  );

  // 5. Learning Progress (0-15)
  const roadmapTasks = roadmap?.phases ? roadmap.phases.flatMap((p) => p.tasks ?? []) : [];
  const doneTasks = roadmapTasks.filter((t) => t.completed).length;
  const roadmapRatio = roadmapTasks.length > 0 ? doneTasks / roadmapTasks.length : 0;
  const learningScore = Math.min(
    15,
    (roadmap ? 4 : 0) +
      Math.round(roadmapRatio * 8) +
      (skillGapReport ? 3 : 0)
  );

  // 6. Relevant Experience & Career Activity (0-10)
  const trackedJobs = jobs.filter((j) => j.status !== 'Not Tracked').length;
  const savedOpps = opportunities.filter((o) => o.status !== 'Not Saved').length;
  const expBullets = resume?.experienceBullets?.length ?? 0;
  const profileComplete =
    profile.name?.trim() && profile.college?.trim() && goalsList.length > 0 ? 2 : 0;
  const experienceScore = Math.min(
    10,
    profileComplete + Math.min(3, expBullets * 1.5) + Math.min(3, trackedJobs) + Math.min(2, savedOpps)
  );

  const categories: ReadinessCategory[] = [
    {
      id: 'skills',
      label: 'Technical Skills',
      score: Math.round(techScore),
      maxScore: 20,
      percentage: Math.round((techScore / 20) * 100),
      detail: `${profile.skills.length} listed skills · ${completedLearning} upskill modules done`,
    },
    {
      id: 'projects',
      label: 'Practical Projects',
      score: Math.round(projectScore),
      maxScore: 20,
      percentage: Math.round((projectScore / 20) * 100),
      detail: `${shippedCount} shipped · ${inProgressCount} in progress`,
    },
    {
      id: 'resume',
      label: 'Resume & Identity',
      score: Math.round(resumeScore),
      maxScore: 20,
      percentage: Math.round((resumeScore / 20) * 100),
      detail: resumeAnalysis ? 'ATS analyzed & identity drafted' : wordCount > 0 ? 'Draft started' : 'Not drafted yet',
    },
    {
      id: 'interview',
      label: 'Interview Readiness',
      score: Math.round(interviewScore),
      maxScore: 15,
      percentage: Math.round((interviewScore / 15) * 100),
      detail: completedMocks.length
        ? `${completedMocks.length} mock session(s) · avg ${avgMockScore.toFixed(1)}/10`
        : 'No mock interviews completed',
    },
    {
      id: 'learning',
      label: 'Learning Progress',
      score: Math.round(learningScore),
      maxScore: 15,
      percentage: Math.round((learningScore / 15) * 100),
      detail: roadmap
        ? `${doneTasks}/${roadmapTasks.length} roadmap tasks completed`
        : 'Generate a roadmap to track progress',
    },
    {
      id: 'experience',
      label: 'Experience & Outreach',
      score: Math.round(experienceScore),
      maxScore: 10,
      percentage: Math.round((experienceScore / 10) * 100),
      detail: `${trackedJobs} tracked roles · ${savedOpps} saved opportunities`,
    },
  ];

  const overallScore = Math.min(
    100,
    categories.reduce((sum, c) => sum + c.score, 0)
  );

  const bandLabel =
    overallScore >= 80
      ? 'Application Ready'
      : overallScore >= 55
        ? 'Building Momentum'
        : overallScore >= 30
          ? 'Early Foundation'
          : 'Getting Started';

  const sorted = [...categories].sort((a, b) => b.percentage - a.percentage);
  const strengths = sorted
    .filter((c) => c.percentage >= 50)
    .slice(0, 3)
    .map((c) => `${c.label} (${c.score}/${c.maxScore}): ${c.detail}`);

  const weaknesses = [...sorted]
    .reverse()
    .filter((c) => c.percentage < 70)
    .slice(0, 3)
    .map((c) => `${c.label} (${c.score}/${c.maxScore}): ${c.detail}`);

  const suggestions: { text: string; actionLabel: string; to: string }[] = [];

  if (!skillGapReport) {
    suggestions.push({
      text: 'Run the AI Skill Gap Detector to classify Strong vs. Missing skills for your target role.',
      actionLabel: 'Detect Skill Gaps',
      to: '/learn',
    });
  }
  if (!roadmap) {
    suggestions.push({
      text: 'Generate an interactive weekly learning roadmap calibrated to your schedule.',
      actionLabel: 'Create Roadmap',
      to: '/learn?tab=roadmap',
    });
  }
  if (shippedCount === 0) {
    suggestions.push({
      text: 'Ship at least one portfolio project with a GitHub link to prove practical ability.',
      actionLabel: 'Open Build Studio',
      to: '/build',
    });
  }
  if (!resumeAnalysis) {
    suggestions.push({
      text: 'Run ATS compatibility analysis on your resume draft to uncover missing keywords.',
      actionLabel: 'Analyze Resume',
      to: '/profile',
    });
  }
  if (completedMocks.length === 0) {
    suggestions.push({
      text: 'Complete a 4-question AI Mock Interview to get structured answer feedback.',
      actionLabel: 'Practice Interview',
      to: '/opportunities?tab=interview',
    });
  }
  if (trackedJobs === 0 && savedOpps === 0) {
    suggestions.push({
      text: 'Save matching internships or hackathons to build an active application pipeline.',
      actionLabel: 'Browse Matches',
      to: '/opportunities',
    });
  }

  return {
    overallScore,
    bandLabel,
    categories,
    strengths:
      strengths.length > 0
        ? strengths
        : ['Profile initialized — complete any module below to build measurable strengths.'],
    weaknesses:
      weaknesses.length > 0
        ? weaknesses
        : ['Strong coverage across all dimensions — keep shipping projects and practicing interviews.'],
    suggestions: suggestions.slice(0, 4),
  };
}

export interface MatchExplanation {
  percentage: number;
  reason: string;
}

export function computeOpportunityMatch(
  workspace: CareerWorkspaceState,
  item: {
    title: string;
    category: string;
    description: string;
    eligibility: string;
    locationOrFormat: string;
    requiredSkills?: string[];
  }
): MatchExplanation {
  const { profile, projects, resume } = workspace;
  const studentTokens = new Set(
    [
      ...profile.skills,
      ...profile.interests,
      ...profile.careerGoals,
      profile.targetRole ?? '',
      ...projects.flatMap((p) => p.techStack),
    ]
      .join(' ')
      .toLowerCase()
      .split(/[\s,/·]+/)
      .filter((t) => t.length > 1)
  );

  const reqSkills = item.requiredSkills ?? [];
  let matchedSkills: string[] = [];
  if (reqSkills.length > 0) {
    matchedSkills = reqSkills.filter((req) =>
      [...studentTokens].some((tok) => req.toLowerCase().includes(tok) || tok.includes(req.toLowerCase()))
    );
  }

  const textBlob = `${item.title} ${item.category} ${item.description} ${item.eligibility}`.toLowerCase();
  const keywordHits = [...studentTokens].filter((tok) => tok.length > 2 && textBlob.includes(tok));

  let score = 42;
  if (reqSkills.length > 0) {
    score += Math.round((matchedSkills.length / reqSkills.length) * 40);
  } else {
    score += Math.min(32, keywordHits.length * 8);
  }

  if (profile.academicYear && textBlob.includes('student')) score += 6;
  if (resume.rawText.trim().length > 80) score += 5;
  if (
    profile.preferredLocation &&
    item.locationOrFormat.toLowerCase().includes(profile.preferredLocation.toLowerCase())
  ) {
    score += 7;
  } else if (item.locationOrFormat.toLowerCase().includes('remote') || item.locationOrFormat.toLowerCase().includes('online')) {
    score += 5;
  }

  const percentage = Math.min(98, Math.max(30, score));
  const reasons: string[] = [];
  if (matchedSkills.length > 0) {
    reasons.push(`Matches ${matchedSkills.length}/${reqSkills.length} listed skills (${matchedSkills.slice(0, 3).join(', ')})`);
  } else if (keywordHits.length > 0) {
    reasons.push(`Aligns with your interests in ${keywordHits.slice(0, 3).join(', ')}`);
  } else {
    reasons.push('Broad beginner-accessible student opportunity');
  }
  if (item.locationOrFormat.toLowerCase().includes('remote') || item.locationOrFormat.toLowerCase().includes('online')) {
    reasons.push('accessible remotely');
  }

  return {
    percentage,
    reason: reasons.join(' · '),
  };
}

export function computeJobMatch(workspace: CareerWorkspaceState, job: JobListing): MatchExplanation {
  return computeOpportunityMatch(workspace, {
    title: `${job.roleTitle} ${job.roleType}`,
    category: job.roleType,
    description: job.description,
    eligibility: job.eligibility ?? 'Undergraduate & early-career candidates',
    locationOrFormat: job.location,
    requiredSkills: job.requiredSkills,
  });
}

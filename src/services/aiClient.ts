import type {
  CareerComparisonResult,
  CareerRecommendation,
  CareerWorkspaceState,
  ChatMessage,
  InterviewPrepResult,
  MockInterviewMode,
  MockInterviewQuestion,
  PortfolioProject,
  ResumeAnalysisResult,
  RoadmapPlan,
  SkillClassification,
  SkillGapReport,
  SkillRecommendation,
  StudentProfile,
} from '../types/career.ts';
import { computeCareerReadiness } from '../utils/readiness.ts';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function fetchCareerHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) return { ok: false, aiConfigured: false };
  return res.json();
}

export async function requestDiscoverPaths(
  profile: StudentProfile,
  focusArea?: string
): Promise<CareerRecommendation[]> {
  const data = await postJson<{ recommendations: Omit<CareerRecommendation, 'id'>[] }>(
    '/api/ai/discover',
    { profile, focusArea }
  );
  return (data.recommendations || []).map((item, idx) => ({
    ...item,
    id: `career-${Date.now()}-${idx}`,
    requiredSkills: Array.isArray(item.requiredSkills) ? item.requiredSkills : [],
    matchedSkills: Array.isArray(item.matchedSkills) ? item.matchedSkills : [],
    missingSkills: Array.isArray(item.missingSkills) ? item.missingSkills : [],
    nextSteps: Array.isArray(item.nextSteps) ? item.nextSteps : [],
  }));
}

function sanitizeSide(
  side: CareerComparisonResult['pathA'] | undefined,
  fallbackName: string
): CareerComparisonResult['pathA'] {
  return {
    name: side?.name || fallbackName,
    overview: side?.overview || '',
    requiredTechnicalSkills: Array.isArray(side?.requiredTechnicalSkills)
      ? side.requiredTechnicalSkills
      : [],
    learningPrerequisites: Array.isArray(side?.learningPrerequisites)
      ? side.learningPrerequisites
      : [],
    suggestedProjects: Array.isArray(side?.suggestedProjects) ? side.suggestedProjects : [],
    learningMilestones: Array.isArray(side?.learningMilestones) ? side.learningMilestones : [],
    commonJobRoles: Array.isArray(side?.commonJobRoles) ? side.commonJobRoles : [],
    relevantOpportunities: Array.isArray(side?.relevantOpportunities)
      ? side.relevantOpportunities
      : [],
    overlapWithStudentSkills: Array.isArray(side?.overlapWithStudentSkills)
      ? side.overlapWithStudentSkills
      : [],
  };
}

export async function requestCareerComparison(
  profile: StudentProfile,
  pathA: string,
  pathB: string
): Promise<CareerComparisonResult> {
  const data = await postJson<{ comparison?: Omit<CareerComparisonResult, 'generatedAt'> }>(
    '/api/ai/compare-paths',
    { profile, pathA, pathB }
  );
  if (!data.comparison || !data.comparison.pathA || !data.comparison.pathB) {
    throw new Error('Incomplete career comparison received from AI. Please try again.');
  }
  return {
    pathA: sanitizeSide(data.comparison.pathA, pathA),
    pathB: sanitizeSide(data.comparison.pathB, pathB),
    bestCurrentFit: data.comparison.bestCurrentFit || pathA,
    fitExplanation: data.comparison.fitExplanation || '',
    caveatNote: data.comparison.caveatNote || '',
    generatedAt: new Date().toISOString(),
  };
}

export async function requestSkillGapAnalysis(
  profile: StudentProfile,
  targetRole: string,
  projects: PortfolioProject[]
): Promise<SkillGapReport> {
  const projectsContext = projects
    .slice(0, 6)
    .map((p) => `${p.title} (${p.status}): ${p.techStack.join(', ')}`)
    .join('\n');

  const data = await postJson<{
    report: {
      targetRole: string;
      summary: string;
      skills: {
        skillName: string;
        classification: string;
        importance: string;
        gapReason: string;
        recommendedAction: string;
      }[];
      recommendedProjects: {
        title: string;
        targetSkills: string[];
        description: string;
      }[];
    };
  }>('/api/ai/skill-gap', { profile, targetRole, projectsContext });

  const normalizeClass = (val: string): SkillClassification => {
    if (val === 'Strong' || val === 'Intermediate' || val === 'Basic' || val === 'Missing') {
      return val;
    }
    return 'Basic';
  };

  return {
    targetRole: data.report.targetRole || targetRole,
    summary: data.report.summary || '',
    skills: (data.report.skills || []).map((s, idx) => ({
      id: `gap-${Date.now()}-${idx}`,
      skillName: s.skillName,
      classification: normalizeClass(s.classification),
      importance:
        s.importance === 'Core' || s.importance === 'Important' || s.importance === 'Bonus'
          ? s.importance
          : 'Important',
      gapReason: s.gapReason,
      recommendedAction: s.recommendedAction,
    })),
    recommendedProjects: data.report.recommendedProjects || [],
    generatedAt: new Date().toISOString(),
  };
}

export async function requestRoadmapPlan(
  profile: StudentProfile,
  targetGoal: string,
  completedSummary?: string,
  gapFocusSkills?: string[]
): Promise<RoadmapPlan> {
  const data = await postJson<{
    roadmap: {
      targetGoal: string;
      totalWeeks: number;
      summary: string;
      phases: {
        phaseNumber: number;
        title: string;
        level: 'Beginner' | 'Intermediate' | 'Advanced';
        durationWeeks: number;
        objective: string;
        weeklyMilestone?: string;
        projectCheckpoint?: string;
        resources?: { title: string; url: string; type: string }[];
        tasks: {
          title: string;
          description: string;
          taskType?: 'Daily Practice' | 'Assignment' | 'Project Checkpoint';
          estimatedHours: number;
        }[];
      }[];
    };
  }>('/api/ai/roadmap', { profile, targetGoal, completedSummary, gapFocusSkills });

  const r = data.roadmap;
  return {
    targetGoal: r.targetGoal || targetGoal,
    weeklyHours: profile.weeklyHours,
    totalWeeks: r.totalWeeks || 12,
    summary: r.summary || '',
    generatedAt: new Date().toISOString(),
    phases: (r.phases || []).map((phase, pIdx) => ({
      ...phase,
      id: `phase-${Date.now()}-${pIdx}`,
      level:
        phase.level === 'Beginner' || phase.level === 'Intermediate' || phase.level === 'Advanced'
          ? phase.level
          : 'Intermediate',
      weeklyMilestone: phase.weeklyMilestone || phase.objective,
      projectCheckpoint: phase.projectCheckpoint || `Complete Phase ${phase.phaseNumber} mini-deliverable`,
      resources: Array.isArray(phase.resources) ? phase.resources : [],
      tasks: (phase.tasks || []).map((task, tIdx) => ({
        ...task,
        id: `task-${Date.now()}-${pIdx}-${tIdx}`,
        taskType:
          task.taskType === 'Daily Practice' ||
          task.taskType === 'Assignment' ||
          task.taskType === 'Project Checkpoint'
            ? task.taskType
            : 'Daily Practice',
        completed: false,
      })),
    })),
  };
}

export async function requestLearningRecommendations(
  profile: StudentProfile,
  targetGoal?: string
): Promise<SkillRecommendation[]> {
  const data = await postJson<{ skills: Omit<SkillRecommendation, 'id' | 'status'>[] }>(
    '/api/ai/learn',
    { profile, targetGoal }
  );
  return (data.skills || []).map((skill, idx) => ({
    ...skill,
    id: `skill-${Date.now()}-${idx}`,
    level:
      skill.level === 'Beginner' || skill.level === 'Intermediate' || skill.level === 'Advanced'
        ? skill.level
        : 'Beginner',
    status: 'Not Started',
  }));
}

export async function requestProjectIdeas(
  profile: StudentProfile,
  difficulty: string,
  theme?: string
): Promise<PortfolioProject[]> {
  const data = await postJson<{
    projects: {
      title: string;
      problemStatement: string;
      description: string;
      expectedOutcome?: string;
      difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
      techStack: string[];
      implementationSteps: string[];
    }[];
  }>('/api/ai/projects', { profile, difficulty, theme });

  const today = new Date().toISOString().slice(0, 10);
  return (data.projects || []).map((proj, idx) => ({
    id: `idea-${Date.now()}-${idx}`,
    title: proj.title,
    problemStatement: proj.problemStatement,
    description: proj.description,
    expectedOutcome: proj.expectedOutcome,
    difficulty:
      proj.difficulty === 'Beginner' ||
      proj.difficulty === 'Intermediate' ||
      proj.difficulty === 'Advanced'
        ? proj.difficulty
        : 'Intermediate',
    techStack: proj.techStack || [],
    implementationSteps: (proj.implementationSteps || []).map((step, sIdx) => ({
      id: `step-${Date.now()}-${idx}-${sIdx}`,
      text: step,
      done: false,
    })),
    status: 'Planned',
    createdAt: today,
  }));
}

export async function requestResumeAnalysis(
  profile: StudentProfile,
  resumeText: string,
  targetRole?: string,
  jobDescription?: string
): Promise<ResumeAnalysisResult> {
  const data = await postJson<{ analysis: Omit<ResumeAnalysisResult, 'analyzedAt'> }>(
    '/api/ai/resume-analyze',
    { profile, resumeText, targetRole, jobDescription }
  );
  return {
    ...data.analysis,
    analyzedAt: new Date().toISOString(),
  };
}

export async function requestProfessionalIdentityCopy(
  profile: StudentProfile,
  projects: PortfolioProject[]
): Promise<{
  resumeHeadline: string;
  resumeSummary: string;
  linkedinHeadline: string;
  linkedinAbout: string;
}> {
  const projectsSummary = projects
    .slice(0, 5)
    .map((p) => `- ${p.title} (${p.status}): ${p.description} [Tech: ${p.techStack.join(', ')}]`)
    .join('\n');

  const data = await postJson<{
    copy: {
      resumeHeadline: string;
      resumeSummary: string;
      linkedinHeadline: string;
      linkedinAbout: string;
    };
  }>('/api/ai/identity-copy', { profile, projectsSummary });
  return data.copy;
}

export async function requestInterviewPrep(
  profile: StudentProfile,
  roleTitle: string,
  requiredSkills: string[],
  roleDescription: string
): Promise<InterviewPrepResult> {
  const data = await postJson<{ prep: InterviewPrepResult }>('/api/ai/interview-prep', {
    profile,
    roleTitle,
    requiredSkills,
    roleDescription,
  });
  return data.prep;
}

export async function requestMockInterviewStart(
  profile: StudentProfile,
  mode: MockInterviewMode,
  targetRole: string
): Promise<MockInterviewQuestion[]> {
  const data = await postJson<{
    questions: { question: string; focusArea: string }[];
  }>('/api/ai/mock-interview/start', { profile, mode, targetRole });

  return (data.questions || []).map((q, idx) => ({
    id: `mq-${Date.now()}-${idx}`,
    question: q.question,
    focusArea: q.focusArea,
  }));
}

export async function requestMockAnswerEvaluation(
  profile: StudentProfile,
  mode: MockInterviewMode,
  targetRole: string,
  question: string,
  focusArea: string,
  answer: string
) {
  const data = await postJson<{
    evaluation: NonNullable<MockInterviewQuestion['evaluation']>;
  }>('/api/ai/mock-interview/evaluate', {
    profile,
    mode,
    targetRole,
    question,
    focusArea,
    answer,
  });
  return data.evaluation;
}

export async function requestMockInterviewReport(
  mode: MockInterviewMode,
  targetRole: string,
  questions: MockInterviewQuestion[]
) {
  const qaSummary = questions
    .map((q, i) => {
      const ev = q.evaluation;
      return `Q${i + 1} (${q.focusArea}): ${q.question}\nAnswer: ${q.userAnswer ?? 'Skipped'}\nScores: Rel ${ev?.relevanceScore ?? 0}/10, Clarity ${ev?.clarityScore ?? 0}/10, Tech ${ev?.technicalScore ?? 0}/10\nFeedback: ${ev?.feedback ?? ''}`;
    })
    .join('\n\n');

  const data = await postJson<{
    report: {
      overallSummary: string;
      strongestAreas: string[];
      weakAreas: string[];
      topicsToRevise: string[];
    };
  }>('/api/ai/mock-interview/report', { mode, targetRole, qaSummary });

  const scored = questions.filter((q) => q.evaluation);
  const avg = scored.length
    ? scored.reduce((sum, q) => {
        const e = q.evaluation!;
        return sum + (e.relevanceScore + e.clarityScore + e.technicalScore) / 3;
      }, 0) / scored.length
    : 0;

  return {
    averageScore: Number(avg.toFixed(1)),
    ...data.report,
  };
}

export function serializeWorkspaceContext(workspace: CareerWorkspaceState): string {
  const readiness = computeCareerReadiness(workspace);

  const readinessLine = `Career Readiness Score: ${readiness.overallScore}/100 (${readiness.bandLabel})\nCategories: ${readiness.categories
    .map((c) => `${c.label} ${c.score}/${c.maxScore}`)
    .join(', ')}`;

  const gapLines = workspace.skillGapReport
    ? `Skill Gap Report for ${workspace.skillGapReport.targetRole}:\n` +
      workspace.skillGapReport.skills
        .map((s) => `- ${s.skillName}: ${s.classification} (${s.importance})`)
        .join('\n')
    : 'Skill Gap Report: Not run yet.';

  const roadmapLines = workspace.roadmap
    ? (() => {
        const allTasks = workspace.roadmap.phases.flatMap((p) => p.tasks);
        const doneCount = allTasks.filter((t) => t.completed).length;
        const completedTitles = allTasks
          .filter((t) => t.completed)
          .slice(0, 6)
          .map((t) => t.title);
        const upcomingTitles = allTasks
          .filter((t) => !t.completed)
          .slice(0, 6)
          .map((t) => t.title);
        return `Roadmap Goal: ${workspace.roadmap.targetGoal} (${doneCount}/${allTasks.length} tasks done)\nCompleted: ${completedTitles.join('; ') || 'None yet'}\nNext Tasks: ${upcomingTitles.join('; ') || 'All complete'}`;
      })()
    : 'Roadmap: Not generated yet.';

  const projectLines = workspace.projects.length
    ? `Portfolio Projects:\n${workspace.projects
        .map((p) => `- ${p.title} [${p.status}] (${p.techStack.join(', ')})`)
        .join('\n')}`
    : 'Portfolio Projects: None added yet.';

  const savedOpps = workspace.opportunities.filter((o) => o.status !== 'Not Saved');
  const oppLines = savedOpps.length
    ? `Saved Opportunities:\n${savedOpps.map((o) => `- ${o.title} (${o.category}: ${o.status})`).join('\n')}`
    : 'Saved Opportunities: None saved yet.';

  const activeJobs = workspace.jobs.filter((j) => j.status !== 'Not Tracked');
  const jobLines = activeJobs.length
    ? `Tracked Internships & Jobs:\n${activeJobs
        .map((j) => `- ${j.roleTitle} at ${j.company} [${j.status}]`)
        .join('\n')}`
    : 'Tracked Internships & Jobs: None tracked yet.';

  const mockLines = workspace.mockInterviews.length
    ? `Mock Interviews:\n${workspace.mockInterviews
        .slice(0, 3)
        .map(
          (m) =>
            `- ${m.mode} (${m.targetRole}): avg ${m.finalReport?.averageScore ?? 'in progress'}/10; revise: ${m.finalReport?.topicsToRevise?.join(', ') || 'N/A'}`
        )
        .join('\n')}`
    : 'Mock Interviews: None completed yet.';

  const resumeSummary = workspace.resume.rawText.trim()
    ? `Resume Draft Excerpt:\n${workspace.resume.rawText.slice(0, 700)}${
        workspace.resumeAnalysis
          ? `\nATS Missing Keywords: ${workspace.resumeAnalysis.missingKeywords.join(', ')}`
          : ''
      }`
    : 'Resume Draft: Not filled in yet.';

  return [
    readinessLine,
    gapLines,
    roadmapLines,
    projectLines,
    oppLines,
    jobLines,
    mockLines,
    resumeSummary,
  ].join('\n\n');
}

export async function requestAgentReply(
  workspace: CareerWorkspaceState,
  history: ChatMessage[],
  message: string
): Promise<string> {
  const data = await postJson<{ reply: string }>('/api/ai/agent', {
    profile: workspace.profile,
    workspaceContext: serializeWorkspaceContext(workspace),
    history: history.map((m) => ({ role: m.role, content: m.content })),
    message,
  });
  return data.reply;
}

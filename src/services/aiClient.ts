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
  SkillGapReport,
  SkillRecommendation,
  StudentProfile,
} from '../types/career.ts';
import { computeCareerReadiness } from '../utils/readiness.ts';
import { IS_PREVIEW_BUILD, type AiService } from './aiService.ts';
import { liveAiAdapter } from './adapters/liveAdapter.ts';
import { mockAiAdapter } from './adapters/mockAdapter.ts';

export const aiService: AiService = IS_PREVIEW_BUILD ? mockAiAdapter : liveAiAdapter;
export { IS_PREVIEW_BUILD };

export async function fetchCareerHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  if (IS_PREVIEW_BUILD) {
    return { ok: true, aiConfigured: false };
  }
  const res = await fetch('/api/health');
  if (!res.ok) return { ok: false, aiConfigured: false };
  return res.json();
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
        .map((p) => `- ${p.title} [${p.status}] (${(p.techStack ?? []).join(', ')})`)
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

export const requestDiscoverPaths = (profile: StudentProfile, focusArea?: string): Promise<CareerRecommendation[]> =>
  aiService.discoverPaths(profile, focusArea);

export const requestCareerComparison = (
  profile: StudentProfile,
  pathA: string,
  pathB: string
): Promise<CareerComparisonResult> => aiService.comparePaths(profile, pathA, pathB);

export const requestSkillGapAnalysis = (
  profile: StudentProfile,
  targetRole: string,
  projects: PortfolioProject[]
): Promise<SkillGapReport> => aiService.analyzeSkillGaps(profile, targetRole, projects);

export const requestRoadmapPlan = (
  profile: StudentProfile,
  targetGoal: string,
  completedSummary?: string,
  gapFocusSkills?: string[]
): Promise<RoadmapPlan> =>
  aiService.generateRoadmap(profile, targetGoal, completedSummary, gapFocusSkills);

export const requestLearningRecommendations = (
  profile: StudentProfile,
  targetGoal?: string
): Promise<SkillRecommendation[]> => aiService.recommendLearning(profile, targetGoal);

export const requestProjectIdeas = (
  profile: StudentProfile,
  difficulty: string,
  theme?: string
): Promise<PortfolioProject[]> => aiService.generateProjects(profile, difficulty, theme);

export const requestResumeAnalysis = (
  profile: StudentProfile,
  resumeText: string,
  targetRole?: string,
  jobDescription?: string
): Promise<ResumeAnalysisResult> =>
  aiService.analyzeResume(profile, resumeText, targetRole, jobDescription);

export const requestProfessionalIdentityCopy = (
  profile: StudentProfile,
  projects: PortfolioProject[]
) => aiService.generateIdentityCopy(profile, projects);

export const requestInterviewPrep = (
  profile: StudentProfile,
  roleTitle: string,
  requiredSkills: string[],
  roleDescription: string
): Promise<InterviewPrepResult> =>
  aiService.prepareInterview(profile, roleTitle, requiredSkills, roleDescription);

export const requestMockInterviewStart = (
  profile: StudentProfile,
  mode: MockInterviewMode,
  targetRole: string
): Promise<MockInterviewQuestion[]> => aiService.startMockInterview(profile, mode, targetRole);

export const requestMockAnswerEvaluation = (
  profile: StudentProfile,
  mode: MockInterviewMode,
  targetRole: string,
  question: string,
  focusArea: string,
  answer: string
) => aiService.evaluateMockAnswer(profile, mode, targetRole, question, focusArea, answer);

export const requestMockInterviewReport = (
  mode: MockInterviewMode,
  targetRole: string,
  questions: MockInterviewQuestion[]
) => aiService.generateMockReport(mode, targetRole, questions);

export const requestAgentReply = (
  workspace: CareerWorkspaceState,
  history: ChatMessage[],
  message: string
): Promise<string> => aiService.askCareerMentor(workspace, history, message);

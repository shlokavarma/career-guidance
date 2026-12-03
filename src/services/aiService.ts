import type {
  CareerComparisonResult,
  CareerRecommendation,
  CareerWorkspaceState,
  ChatMessage,
  InterviewPrepResult,
  MockInterviewMode,
  MockInterviewQuestion,
  MockInterviewSession,
  PortfolioProject,
  ResumeAnalysisResult,
  RoadmapPlan,
  SkillGapReport,
  SkillRecommendation,
  StudentProfile,
} from '../types/career.ts';

export const IS_PREVIEW_BUILD = import.meta.env.VITE_PREVIEW_MODE === 'true';

export interface AiService {
  readonly mode: 'live' | 'mock';
  readonly isPreview: boolean;
  discoverPaths(profile: StudentProfile, focusArea?: string): Promise<CareerRecommendation[]>;
  comparePaths(
    profile: StudentProfile,
    pathA: string,
    pathB: string
  ): Promise<CareerComparisonResult>;
  analyzeSkillGaps(
    profile: StudentProfile,
    targetRole: string,
    projects: PortfolioProject[]
  ): Promise<SkillGapReport>;
  generateRoadmap(
    profile: StudentProfile,
    targetGoal: string,
    completedSummary?: string,
    gapFocusSkills?: string[]
  ): Promise<RoadmapPlan>;
  recommendLearning(
    profile: StudentProfile,
    targetGoal?: string
  ): Promise<SkillRecommendation[]>;
  generateProjects(
    profile: StudentProfile,
    difficulty: string,
    theme?: string
  ): Promise<PortfolioProject[]>;
  analyzeResume(
    profile: StudentProfile,
    resumeText: string,
    targetRole?: string,
    jobDescription?: string
  ): Promise<ResumeAnalysisResult>;
  generateIdentityCopy(
    profile: StudentProfile,
    projects: PortfolioProject[]
  ): Promise<{
    resumeHeadline: string;
    resumeSummary: string;
    linkedinHeadline: string;
    linkedinAbout: string;
  }>;
  prepareInterview(
    profile: StudentProfile,
    roleTitle: string,
    requiredSkills: string[],
    roleDescription: string
  ): Promise<InterviewPrepResult>;
  startMockInterview(
    profile: StudentProfile,
    mode: MockInterviewMode,
    targetRole: string
  ): Promise<MockInterviewQuestion[]>;
  evaluateMockAnswer(
    profile: StudentProfile,
    mode: MockInterviewMode,
    targetRole: string,
    question: string,
    focusArea: string,
    answer: string
  ): Promise<NonNullable<MockInterviewQuestion['evaluation']>>;
  generateMockReport(
    mode: MockInterviewMode,
    targetRole: string,
    questions: MockInterviewQuestion[]
  ): Promise<NonNullable<MockInterviewSession['finalReport']>>;
  askCareerMentor(
    workspace: CareerWorkspaceState,
    history: ChatMessage[],
    message: string
  ): Promise<string>;
}

export type ProfileMode = 'personal' | 'demo';

export interface StudentProfile {
  name: string;
  college: string;
  degreeBranch: string;
  academicYear: string;
  graduationYear: string;
  preferredLocation?: string;
  interests: string[];
  skills: string[];
  careerGoals: string[];
  weeklyHours: number;
  bio?: string;
  targetRole?: string;
  avatarUrl?: string;
}

export interface CareerRecommendation {
  id: string;
  title: string;
  category: string;
  suitabilityReason: string;
  beginnerExplanation: string;
  requiredSkills: string[];
  matchedSkills: string[];
  missingSkills: string[];
  nextSteps: string[];
  estimatedEntryTimeline: string;
}

export interface CareerPathSide {
  name: string;
  overview: string;
  requiredTechnicalSkills: string[];
  learningPrerequisites: string[];
  suggestedProjects: string[];
  learningMilestones: string[];
  commonJobRoles: string[];
  relevantOpportunities: string[];
  overlapWithStudentSkills: string[];
}

export interface CareerComparisonResult {
  pathA: CareerPathSide;
  pathB: CareerPathSide;
  bestCurrentFit: string;
  fitExplanation: string;
  caveatNote: string;
  generatedAt: string;
}

export type SkillClassification = 'Strong' | 'Intermediate' | 'Basic' | 'Missing';

export interface SkillGapItem {
  id: string;
  skillName: string;
  classification: SkillClassification;
  importance: 'Core' | 'Important' | 'Bonus';
  gapReason: string;
  recommendedAction: string;
}

export interface SkillGapReport {
  targetRole: string;
  summary: string;
  skills: SkillGapItem[];
  recommendedProjects: {
    title: string;
    targetSkills: string[];
    description: string;
  }[];
  generatedAt: string;
}

export interface RoadmapTask {
  id: string;
  title: string;
  description: string;
  taskType: 'Daily Practice' | 'Assignment' | 'Project Checkpoint';
  estimatedHours: number;
  completed: boolean;
}

export interface RoadmapResourceRef {
  title: string;
  url: string;
  type: string;
}

export interface RoadmapPhase {
  id: string;
  phaseNumber: number;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  durationWeeks: number;
  objective: string;
  weeklyMilestone: string;
  projectCheckpoint: string;
  resources?: RoadmapResourceRef[];
  tasks: RoadmapTask[];
}

export interface RoadmapPlan {
  targetGoal: string;
  weeklyHours: number;
  totalWeeks: number;
  summary: string;
  generatedAt: string;
  phases: RoadmapPhase[];
}

export type SkillProgressStatus = 'Not Started' | 'Learning' | 'Completed';

export interface LearningResource {
  title: string;
  type: 'Course' | 'Documentation' | 'Tutorial' | 'Practice';
  provider: string;
  url: string;
  estimatedTime: string;
}

export interface SkillRecommendation {
  id: string;
  skillName: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  whyItMatters: string;
  status: SkillProgressStatus;
  nextTopic: string;
  resources: LearningResource[];
}

export type ProjectStatus = 'Planned' | 'In Progress' | 'Shipped';

export interface PortfolioProject {
  id: string;
  title: string;
  problemStatement: string;
  description: string;
  expectedOutcome?: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  techStack: string[];
  implementationSteps: { id: string; text: string; done: boolean }[];
  status: ProjectStatus;
  repoUrl?: string;
  liveUrl?: string;
  createdAt: string;
}

export type OpportunityCategory =
  | 'Hackathon'
  | 'Competition'
  | 'Scholarship'
  | 'Workshop'
  | 'Conference'
  | 'Student Programme';

export type OpportunityStatus = 'Not Saved' | 'Saved' | 'Preparing' | 'Submitted' | 'Accepted';

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  category: OpportunityCategory;
  deadline: string;
  eligibility: string;
  requiredSkills?: string[];
  locationOrFormat: string;
  description: string;
  externalUrl: string;
  isSampleData: boolean;
  status: OpportunityStatus;
  reminderEnabled?: boolean;
  updatedAt?: string;
}

export interface ResumeData {
  headline: string;
  summary: string;
  rawText: string;
  educationLine: string;
  experienceBullets: string[];
  achievements: string[];
  linkedinHeadline: string;
  linkedinAbout: string;
}

export interface ResumeAnalysisResult {
  overallReadinessNote: string;
  atsFindings: string[];
  strengths: string[];
  missingKeywords: string[];
  jdAlignmentSummary?: string;
  bulletImprovements: { original: string; improved: string; reason: string }[];
  linkedinSuggestions: string[];
  analyzedAt: string;
}

export type JobApplicationStatus =
  | 'Not Tracked'
  | 'Saved'
  | 'Applied'
  | 'Interviewing'
  | 'Offer'
  | 'Archived';

export interface JobListing {
  id: string;
  roleTitle: string;
  company: string;
  location: string;
  roleType: 'Internship' | 'New Grad' | 'Part-Time Co-op';
  eligibility?: string;
  requiredSkills: string[];
  description: string;
  applicationWindow: string;
  externalUrl?: string;
  isSampleData: boolean;
  status: JobApplicationStatus;
  notes?: string;
  reminderEnabled?: boolean;
  updatedAt?: string;
}

export interface ApplicationHistoryEvent {
  id: string;
  itemTitle: string;
  kind: 'Job' | 'Opportunity';
  status: string;
  timestamp: string;
}

export interface InterviewPrepResult {
  roleTitle: string;
  readinessSummary: string;
  skillsToBrushUp: string[];
  technicalQuestions: { question: string; focusArea: string; tip: string }[];
  behavioralQuestions: { question: string; starHint: string }[];
}

export type MockInterviewMode = 'HR' | 'Technical' | 'Behavioral';

export interface MockInterviewQuestion {
  id: string;
  question: string;
  focusArea: string;
  userAnswer?: string;
  evaluation?: {
    relevanceScore: number;
    clarityScore: number;
    technicalScore: number;
    isWeak: boolean;
    strengths: string;
    feedback: string;
    improvedStructure: string;
  };
}

export interface MockInterviewSession {
  id: string;
  mode: MockInterviewMode;
  targetRole: string;
  createdAt: string;
  completedAt?: string;
  questions: MockInterviewQuestion[];
  finalReport?: {
    averageScore: number;
    overallSummary: string;
    strongestAreas: string[];
    weakAreas: string[];
    topicsToRevise: string[];
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface CareerWorkspaceState {
  schemaVersion?: number;
  profile: StudentProfile;
  discoverResults: CareerRecommendation[];
  pathComparison: CareerComparisonResult | null;
  skillGapReport: SkillGapReport | null;
  roadmap: RoadmapPlan | null;
  learningPlan: SkillRecommendation[];
  projects: PortfolioProject[];
  opportunities: OpportunityItem[];
  resume: ResumeData;
  resumeAnalysis: ResumeAnalysisResult | null;
  jobs: JobListing[];
  applicationHistory: ApplicationHistoryEvent[];
  mockInterviews: MockInterviewSession[];
  activityDates: string[];
  agentMessages: ChatMessage[];
}

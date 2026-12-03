import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createDemoWorkspace, createEmptyWorkspace } from '../data/seedData.ts';
import type {
  CareerComparisonResult,
  CareerRecommendation,
  CareerWorkspaceState,
  ChatMessage,
  JobApplicationStatus,
  MockInterviewSession,
  OpportunityItem,
  OpportunityStatus,
  PortfolioProject,
  ProfileMode,
  ProjectStatus,
  ResumeAnalysisResult,
  ResumeData,
  RoadmapPlan,
  SkillGapReport,
  SkillProgressStatus,
  SkillRecommendation,
  StudentProfile,
} from '../types/career.ts';

export const SCHEMA_VERSION = 2;

const MODE_KEY = 'careeros_active_mode_v1';
const PERSONAL_KEY = 'careeros_personal_v1';
const DEMO_KEY = 'careeros_demo_v1';
const THEME_KEY = 'careeros_theme_v1';

export type ThemeMode = 'light' | 'dark';

function normalizePathSide(side: unknown, fallbackName: string) {
  const s = (side && typeof side === 'object' ? side : {}) as Record<string, unknown>;
  return {
    name: typeof s.name === 'string' && s.name.trim() ? s.name : fallbackName,
    overview: typeof s.overview === 'string' ? s.overview : '',
    requiredTechnicalSkills: Array.isArray(s.requiredTechnicalSkills) ? s.requiredTechnicalSkills : [],
    learningPrerequisites: Array.isArray(s.learningPrerequisites) ? s.learningPrerequisites : [],
    suggestedProjects: Array.isArray(s.suggestedProjects) ? s.suggestedProjects : [],
    learningMilestones: Array.isArray(s.learningMilestones) ? s.learningMilestones : [],
    commonJobRoles: Array.isArray(s.commonJobRoles) ? s.commonJobRoles : [],
    relevantOpportunities: Array.isArray(s.relevantOpportunities) ? s.relevantOpportunities : [],
    overlapWithStudentSkills: Array.isArray(s.overlapWithStudentSkills) ? s.overlapWithStudentSkills : [],
  };
}

/**
 * Migrates any persisted or imported CareerOS workspace state from older schema versions
 * (v0/v1) up to the current SCHEMA_VERSION without losing student progress or AI results.
 */
export function migrateWorkspace(
  raw: unknown,
  fallback: () => CareerWorkspaceState
): CareerWorkspaceState {
  const base = fallback();
  if (!raw || typeof raw !== 'object') {
    return { ...base, schemaVersion: SCHEMA_VERSION };
  }

  const parsed = raw as Partial<CareerWorkspaceState> & {
    schemaVersion?: number;
  };
  const sourceVersion = typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 1;

  const parsedProfile = (parsed.profile ?? {}) as Partial<StudentProfile>;
  const parsedResume = (parsed.resume ?? {}) as Partial<ResumeData>;

  const validPathComparison =
    parsed.pathComparison &&
    typeof parsed.pathComparison === 'object' &&
    parsed.pathComparison.pathA &&
    parsed.pathComparison.pathB &&
    typeof parsed.pathComparison.pathA.name === 'string' &&
    typeof parsed.pathComparison.pathB.name === 'string'
      ? {
          pathA: normalizePathSide(parsed.pathComparison.pathA, 'Path A'),
          pathB: normalizePathSide(parsed.pathComparison.pathB, 'Path B'),
          bestCurrentFit: parsed.pathComparison.bestCurrentFit ?? '',
          fitExplanation: parsed.pathComparison.fitExplanation ?? '',
          caveatNote: parsed.pathComparison.caveatNote ?? '',
          generatedAt: parsed.pathComparison.generatedAt ?? new Date().toISOString(),
        }
      : null;

  const validSkillGap =
    parsed.skillGapReport &&
    typeof parsed.skillGapReport === 'object' &&
    Array.isArray(parsed.skillGapReport.skills)
      ? {
          ...parsed.skillGapReport,
          recommendedProjects: Array.isArray(parsed.skillGapReport.recommendedProjects)
            ? parsed.skillGapReport.recommendedProjects
            : [],
        }
      : null;

  const validRoadmap =
    parsed.roadmap &&
    typeof parsed.roadmap === 'object' &&
    Array.isArray(parsed.roadmap.phases)
      ? {
          ...parsed.roadmap,
          phases: parsed.roadmap.phases.map((phase, idx) => ({
            ...phase,
            id: phase.id || `phase-${idx}`,
            level:
              phase.level === 'Beginner' || phase.level === 'Intermediate' || phase.level === 'Advanced'
                ? phase.level
                : ('Intermediate' as const),
            weeklyMilestone: phase.weeklyMilestone || phase.objective || '',
            projectCheckpoint: phase.projectCheckpoint || `Complete Stage ${phase.phaseNumber ?? idx + 1}`,
            resources: Array.isArray(phase.resources) ? phase.resources : [],
            tasks: Array.isArray(phase.tasks)
              ? phase.tasks.map((t, tIdx) => ({
                  ...t,
                  id: t.id || `task-${idx}-${tIdx}`,
                  taskType:
                    t.taskType === 'Daily Practice' ||
                    t.taskType === 'Assignment' ||
                    t.taskType === 'Project Checkpoint'
                      ? t.taskType
                      : ('Daily Practice' as const),
                  completed: Boolean(t.completed),
                }))
              : [],
          })),
        }
      : null;

  const normalizedProfile: StudentProfile = {
    ...base.profile,
    ...parsedProfile,
    preferredLocation:
      sourceVersion < 2 && typeof parsedProfile.preferredLocation !== 'string'
        ? base.profile.preferredLocation ?? 'Remote'
        : parsedProfile.preferredLocation ?? base.profile.preferredLocation,
    interests: Array.isArray(parsedProfile.interests) ? parsedProfile.interests : base.profile.interests,
    skills: Array.isArray(parsedProfile.skills) ? parsedProfile.skills : base.profile.skills,
    careerGoals: Array.isArray(parsedProfile.careerGoals) ? parsedProfile.careerGoals : base.profile.careerGoals,
    weeklyHours:
      typeof parsedProfile.weeklyHours === 'number' && Number.isFinite(parsedProfile.weeklyHours)
        ? parsedProfile.weeklyHours
        : base.profile.weeklyHours,
  };

  return {
    ...base,
    ...parsed,
    schemaVersion: SCHEMA_VERSION,
    profile: normalizedProfile,
    resume: {
      ...base.resume,
      ...parsedResume,
      headline: typeof parsedResume.headline === 'string' ? parsedResume.headline : base.resume.headline,
      summary: typeof parsedResume.summary === 'string' ? parsedResume.summary : base.resume.summary,
      rawText: typeof parsedResume.rawText === 'string' ? parsedResume.rawText : base.resume.rawText,
      educationLine:
        typeof parsedResume.educationLine === 'string'
          ? parsedResume.educationLine
          : base.resume.educationLine,
      linkedinHeadline:
        typeof parsedResume.linkedinHeadline === 'string'
          ? parsedResume.linkedinHeadline
          : base.resume.linkedinHeadline,
      linkedinAbout:
        typeof parsedResume.linkedinAbout === 'string'
          ? parsedResume.linkedinAbout
          : base.resume.linkedinAbout,
      experienceBullets: Array.isArray(parsedResume.experienceBullets)
        ? parsedResume.experienceBullets
        : base.resume.experienceBullets,
      achievements: Array.isArray(parsedResume.achievements)
        ? parsedResume.achievements
        : base.resume.achievements,
    },
    opportunities:
      Array.isArray(parsed.opportunities) && parsed.opportunities.length > 0
        ? parsed.opportunities.map((o) => ({
            ...o,
            requiredSkills: Array.isArray(o.requiredSkills) ? o.requiredSkills : [],
          }))
        : base.opportunities,
    jobs:
      Array.isArray(parsed.jobs) && parsed.jobs.length > 0
        ? parsed.jobs.map((j) => ({
            ...j,
            requiredSkills: Array.isArray(j.requiredSkills) ? j.requiredSkills : [],
          }))
        : base.jobs,
    projects: Array.isArray(parsed.projects)
      ? parsed.projects.map((p) => ({
          ...p,
          techStack: Array.isArray(p.techStack) ? p.techStack : [],
          implementationSteps: Array.isArray(p.implementationSteps) ? p.implementationSteps : [],
        }))
      : base.projects,
    discoverResults: Array.isArray(parsed.discoverResults) ? parsed.discoverResults : [],
    pathComparison: validPathComparison,
    skillGapReport: validSkillGap,
    roadmap: validRoadmap,
    learningPlan: Array.isArray(parsed.learningPlan) ? parsed.learningPlan : [],
    applicationHistory: Array.isArray(parsed.applicationHistory)
      ? parsed.applicationHistory
      : base.applicationHistory,
    mockInterviews: Array.isArray(parsed.mockInterviews) ? parsed.mockInterviews : [],
    activityDates: Array.isArray(parsed.activityDates)
      ? parsed.activityDates
      : base.activityDates,
    agentMessages: Array.isArray(parsed.agentMessages)
      ? parsed.agentMessages
      : base.agentMessages,
  };
}

function safeLoadWorkspace(
  key: string,
  fallback: () => CareerWorkspaceState
): CareerWorkspaceState {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { ...fallback(), schemaVersion: SCHEMA_VERSION };
    const parsed = JSON.parse(raw) as unknown;
    return migrateWorkspace(parsed, fallback);
  } catch {
    return { ...fallback(), schemaVersion: SCHEMA_VERSION };
  }
}

function safeLoadMode(): ProfileMode | null {
  try {
    const raw = localStorage.getItem(MODE_KEY);
    if (raw === 'demo' || raw === 'personal') return raw;
    return null;
  } catch {
    return null;
  }
}

function safeLoadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'dark' || raw === 'light') return raw;
    return 'light';
  } catch {
    return 'light';
  }
}

function withTodayActivity(dates: string[]): string[] {
  const today = new Date().toISOString().slice(0, 10);
  if (dates.includes(today)) return dates;
  return [...dates, today].slice(-60);
}

interface CareerContextValue {
  mode: ProfileMode | null;
  theme: ThemeMode;
  workspace: CareerWorkspaceState;
  hasPersonalProfile: boolean;
  toggleTheme: () => void;
  startDemoMode: () => void;
  startPersonalProfile: (profile: StudentProfile) => void;
  switchMode: (nextMode: ProfileMode) => void;
  resetDemoData: () => void;
  exportWorkspaceJson: () => string;
  importWorkspaceJson: (rawJson: string) => { ok: boolean; error?: string };
  updateProfile: (updates: Partial<StudentProfile>) => void;
  setDiscoverResults: (results: CareerRecommendation[]) => void;
  setPathComparison: (comparison: CareerComparisonResult | null) => void;
  setSkillGapReport: (report: SkillGapReport | null) => void;
  setRoadmap: (roadmap: RoadmapPlan | null) => void;
  toggleRoadmapTask: (phaseId: string, taskId: string) => void;
  setLearningPlan: (skills: SkillRecommendation[]) => void;
  updateSkillStatus: (skillId: string, status: SkillProgressStatus) => void;
  addProject: (project: PortfolioProject) => void;
  restoreProject: (project: PortfolioProject, index?: number) => void;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  updateProjectLinks: (projectId: string, repoUrl: string, liveUrl: string) => void;
  toggleProjectStep: (projectId: string, stepId: string) => void;
  deleteProject: (projectId: string) => void;
  updateOpportunityStatus: (id: string, status: OpportunityStatus) => void;
  toggleOpportunityReminder: (id: string) => void;
  addOpportunity: (item: OpportunityItem) => void;
  updateResume: (updates: Partial<ResumeData>) => void;
  setResumeAnalysis: (analysis: ResumeAnalysisResult | null) => void;
  updateJobStatus: (jobId: string, status: JobApplicationStatus) => void;
  toggleJobReminder: (jobId: string) => void;
  updateJobNotes: (jobId: string, notes: string) => void;
  saveMockInterview: (session: MockInterviewSession) => void;
  appendAgentMessages: (messages: ChatMessage[]) => void;
  clearAgentMessages: () => void;
  restoreAgentMessages: (messages: ChatMessage[]) => void;
}

const CareerContext = createContext<CareerContextValue | null>(null);

export function CareerProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ProfileMode | null>(() => safeLoadMode());
  const [theme, setTheme] = useState<ThemeMode>(() => safeLoadTheme());
  const [personalState, setPersonalState] = useState<CareerWorkspaceState>(() =>
    safeLoadWorkspace(PERSONAL_KEY, () => createEmptyWorkspace())
  );
  const [demoState, setDemoState] = useState<CareerWorkspaceState>(() =>
    safeLoadWorkspace(DEMO_KEY, () => createDemoWorkspace())
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage quota issues
    }
  }, [theme]);

  useEffect(() => {
    try {
      if (mode) {
        localStorage.setItem(MODE_KEY, mode);
      } else {
        localStorage.removeItem(MODE_KEY);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [mode]);

  useEffect(() => {
    try {
      localStorage.setItem(PERSONAL_KEY, JSON.stringify(personalState));
    } catch {
      // Ignore storage quota issues
    }
  }, [personalState]);

  useEffect(() => {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(demoState));
    } catch {
      // Ignore storage quota issues
    }
  }, [demoState]);

  const activeMode: ProfileMode = mode ?? 'demo';
  const workspace = activeMode === 'personal' ? personalState : demoState;
  const hasPersonalProfile = Boolean(personalState.profile.name.trim());

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const updateActiveWorkspace = useCallback(
    (updater: (prev: CareerWorkspaceState) => CareerWorkspaceState) => {
      if (activeMode === 'personal') {
        setPersonalState(updater);
      } else {
        setDemoState(updater);
      }
    },
    [activeMode]
  );

  const startDemoMode = useCallback(() => {
    setMode('demo');
  }, []);

  const startPersonalProfile = useCallback((profile: StudentProfile) => {
    setPersonalState((prev) => {
      const hasExisting = Boolean(prev.profile.name.trim());
      if (hasExisting) {
        return {
          ...prev,
          schemaVersion: SCHEMA_VERSION,
          profile,
          activityDates: withTodayActivity(prev.activityDates),
          resume: {
            ...prev.resume,
            educationLine:
              prev.resume.educationLine ||
              `${profile.degreeBranch} · ${profile.college} (Class of ${profile.graduationYear})`,
          },
        };
      }
      return { ...createEmptyWorkspace(profile), schemaVersion: SCHEMA_VERSION };
    });
    setMode('personal');
  }, []);

  const switchMode = useCallback((nextMode: ProfileMode) => {
    setMode(nextMode);
  }, []);

  const resetDemoData = useCallback(() => {
    setDemoState({ ...createDemoWorkspace(), schemaVersion: SCHEMA_VERSION });
  }, []);

  const exportWorkspaceJson = useCallback(() => {
    return JSON.stringify(
      {
        app: 'CareerOS',
        schemaVersion: SCHEMA_VERSION,
        mode: activeMode,
        exportedAt: new Date().toISOString(),
        workspace,
      },
      null,
      2
    );
  }, [activeMode, workspace]);

  const importWorkspaceJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'Invalid JSON file format.' };
        }
        const candidate =
          parsed.workspace && typeof parsed.workspace === 'object' ? parsed.workspace : parsed;
        const record = candidate as Record<string, unknown>;
        if (!record.profile || typeof record.profile !== 'object') {
          return { ok: false, error: 'This JSON file does not contain a valid CareerOS workspace.' };
        }

        const targetIsDemo = activeMode === 'demo' && mode === 'demo';
        const migrated = migrateWorkspace(candidate, () =>
          targetIsDemo ? createDemoWorkspace() : createEmptyWorkspace()
        );

        if (targetIsDemo) {
          setDemoState(migrated);
        } else {
          setPersonalState(migrated);
          setMode('personal');
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse the selected JSON file.' };
      }
    },
    [activeMode, mode]
  );

  const updateProfile = useCallback(
    (updates: Partial<StudentProfile>) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...updates },
        activityDates: withTodayActivity(prev.activityDates),
      }));
    },
    [updateActiveWorkspace]
  );

  const setDiscoverResults = useCallback(
    (discoverResults: CareerRecommendation[]) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        discoverResults,
        activityDates: withTodayActivity(prev.activityDates),
      }));
    },
    [updateActiveWorkspace]
  );

  const setPathComparison = useCallback(
    (pathComparison: CareerComparisonResult | null) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        pathComparison,
        activityDates: withTodayActivity(prev.activityDates),
      }));
    },
    [updateActiveWorkspace]
  );

  const setSkillGapReport = useCallback(
    (skillGapReport: SkillGapReport | null) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        skillGapReport,
        activityDates: withTodayActivity(prev.activityDates),
      }));
    },
    [updateActiveWorkspace]
  );

  const setRoadmap = useCallback(
    (roadmap: RoadmapPlan | null) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        roadmap,
        activityDates: withTodayActivity(prev.activityDates),
      }));
    },
    [updateActiveWorkspace]
  );

  const toggleRoadmapTask = useCallback(
    (phaseId: string, taskId: string) => {
      updateActiveWorkspace((prev) => {
        if (!prev.roadmap) return prev;
        return {
          ...prev,
          activityDates: withTodayActivity(prev.activityDates),
          roadmap: {
            ...prev.roadmap,
            phases: prev.roadmap.phases.map((phase) =>
              phase.id === phaseId
                ? {
                    ...phase,
                    tasks: phase.tasks.map((task) =>
                      task.id === taskId ? { ...task, completed: !task.completed } : task
                    ),
                  }
                : phase
            ),
          },
        };
      });
    },
    [updateActiveWorkspace]
  );

  const setLearningPlan = useCallback(
    (learningPlan: SkillRecommendation[]) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        learningPlan,
        activityDates: withTodayActivity(prev.activityDates),
      }));
    },
    [updateActiveWorkspace]
  );

  const updateSkillStatus = useCallback(
    (skillId: string, status: SkillProgressStatus) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        activityDates: withTodayActivity(prev.activityDates),
        learningPlan: prev.learningPlan.map((item) =>
          item.id === skillId ? { ...item, status } : item
        ),
      }));
    },
    [updateActiveWorkspace]
  );

  const addProject = useCallback(
    (project: PortfolioProject) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        activityDates: withTodayActivity(prev.activityDates),
        projects: [project, ...prev.projects],
      }));
    },
    [updateActiveWorkspace]
  );

  const restoreProject = useCallback(
    (project: PortfolioProject, index = 0) => {
      updateActiveWorkspace((prev) => {
        if (prev.projects.some((p) => p.id === project.id)) return prev;
        const nextProjects = [...prev.projects];
        const safeIndex = Math.max(0, Math.min(index, nextProjects.length));
        nextProjects.splice(safeIndex, 0, project);
        return {
          ...prev,
          projects: nextProjects,
        };
      });
    },
    [updateActiveWorkspace]
  );

  const updateProjectStatus = useCallback(
    (projectId: string, status: ProjectStatus) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        activityDates: withTodayActivity(prev.activityDates),
        projects: prev.projects.map((p) => (p.id === projectId ? { ...p, status } : p)),
      }));
    },
    [updateActiveWorkspace]
  );

  const updateProjectLinks = useCallback(
    (projectId: string, repoUrl: string, liveUrl: string) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, repoUrl, liveUrl } : p
        ),
      }));
    },
    [updateActiveWorkspace]
  );

  const toggleProjectStep = useCallback(
    (projectId: string, stepId: string) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        activityDates: withTodayActivity(prev.activityDates),
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                implementationSteps: p.implementationSteps.map((s) =>
                  s.id === stepId ? { ...s, done: !s.done } : s
                ),
              }
            : p
        ),
      }));
    },
    [updateActiveWorkspace]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId),
      }));
    },
    [updateActiveWorkspace]
  );

  const updateOpportunityStatus = useCallback(
    (id: string, status: OpportunityStatus) => {
      const today = new Date().toISOString().slice(0, 10);
      updateActiveWorkspace((prev) => {
        const target = prev.opportunities.find((o) => o.id === id);
        const historyEntry =
          target && status !== 'Not Saved'
            ? [
                {
                  id: `hist-${Date.now()}`,
                  itemTitle: target.title,
                  kind: 'Opportunity' as const,
                  status,
                  timestamp: today,
                },
                ...prev.applicationHistory,
              ].slice(0, 40)
            : prev.applicationHistory;

        return {
          ...prev,
          activityDates: withTodayActivity(prev.activityDates),
          applicationHistory: historyEntry,
          opportunities: prev.opportunities.map((o) =>
            o.id === id ? { ...o, status, updatedAt: today } : o
          ),
        };
      });
    },
    [updateActiveWorkspace]
  );

  const toggleOpportunityReminder = useCallback(
    (id: string) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === id ? { ...o, reminderEnabled: !o.reminderEnabled } : o
        ),
      }));
    },
    [updateActiveWorkspace]
  );

  const addOpportunity = useCallback(
    (item: OpportunityItem) => {
      const today = new Date().toISOString().slice(0, 10);
      updateActiveWorkspace((prev) => ({
        ...prev,
        activityDates: withTodayActivity(prev.activityDates),
        applicationHistory: [
          {
            id: `hist-${Date.now()}`,
            itemTitle: item.title,
            kind: 'Opportunity' as const,
            status: item.status,
            timestamp: today,
          },
          ...prev.applicationHistory,
        ].slice(0, 40),
        opportunities: [item, ...prev.opportunities],
      }));
    },
    [updateActiveWorkspace]
  );

  const updateResume = useCallback(
    (updates: Partial<ResumeData>) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        activityDates: withTodayActivity(prev.activityDates),
        resume: { ...prev.resume, ...updates },
      }));
    },
    [updateActiveWorkspace]
  );

  const setResumeAnalysis = useCallback(
    (resumeAnalysis: ResumeAnalysisResult | null) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        activityDates: withTodayActivity(prev.activityDates),
        resumeAnalysis,
      }));
    },
    [updateActiveWorkspace]
  );

  const updateJobStatus = useCallback(
    (jobId: string, status: JobApplicationStatus) => {
      const today = new Date().toISOString().slice(0, 10);
      updateActiveWorkspace((prev) => {
        const target = prev.jobs.find((j) => j.id === jobId);
        const historyEntry =
          target && status !== 'Not Tracked'
            ? [
                {
                  id: `hist-${Date.now()}`,
                  itemTitle: target.roleTitle,
                  kind: 'Job' as const,
                  status,
                  timestamp: today,
                },
                ...prev.applicationHistory,
              ].slice(0, 40)
            : prev.applicationHistory;

        return {
          ...prev,
          activityDates: withTodayActivity(prev.activityDates),
          applicationHistory: historyEntry,
          jobs: prev.jobs.map((j) =>
            j.id === jobId ? { ...j, status, updatedAt: today } : j
          ),
        };
      });
    },
    [updateActiveWorkspace]
  );

  const toggleJobReminder = useCallback(
    (jobId: string) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) =>
          j.id === jobId ? { ...j, reminderEnabled: !j.reminderEnabled } : j
        ),
      }));
    },
    [updateActiveWorkspace]
  );

  const updateJobNotes = useCallback(
    (jobId: string, notes: string) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) => (j.id === jobId ? { ...j, notes } : j)),
      }));
    },
    [updateActiveWorkspace]
  );

  const saveMockInterview = useCallback(
    (session: MockInterviewSession) => {
      updateActiveWorkspace((prev) => {
        const exists = prev.mockInterviews.some((m) => m.id === session.id);
        return {
          ...prev,
          activityDates: withTodayActivity(prev.activityDates),
          mockInterviews: exists
            ? prev.mockInterviews.map((m) => (m.id === session.id ? session : m))
            : [session, ...prev.mockInterviews],
        };
      });
    },
    [updateActiveWorkspace]
  );

  const appendAgentMessages = useCallback(
    (messages: ChatMessage[]) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        agentMessages: [...prev.agentMessages, ...messages],
      }));
    },
    [updateActiveWorkspace]
  );

  const clearAgentMessages = useCallback(() => {
    updateActiveWorkspace((prev) => ({
      ...prev,
      agentMessages: [],
    }));
  }, [updateActiveWorkspace]);

  const restoreAgentMessages = useCallback(
    (messages: ChatMessage[]) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        agentMessages: messages,
      }));
    },
    [updateActiveWorkspace]
  );

  return (
    <CareerContext.Provider
      value={{
        mode,
        theme,
        workspace,
        hasPersonalProfile,
        toggleTheme,
        startDemoMode,
        startPersonalProfile,
        switchMode,
        resetDemoData,
        exportWorkspaceJson,
        importWorkspaceJson,
        updateProfile,
        setDiscoverResults,
        setPathComparison,
        setSkillGapReport,
        setRoadmap,
        toggleRoadmapTask,
        setLearningPlan,
        updateSkillStatus,
        addProject,
        restoreProject,
        updateProjectStatus,
        updateProjectLinks,
        toggleProjectStep,
        deleteProject,
        updateOpportunityStatus,
        toggleOpportunityReminder,
        addOpportunity,
        updateResume,
        setResumeAnalysis,
        updateJobStatus,
        toggleJobReminder,
        updateJobNotes,
        saveMockInterview,
        appendAgentMessages,
        clearAgentMessages,
        restoreAgentMessages,
      }}
    >
      {children}
    </CareerContext.Provider>
  );
}

export function useCareer() {
  const ctx = useContext(CareerContext);
  if (!ctx) {
    throw new Error('useCareer must be used inside CareerProvider');
  }
  return ctx;
}

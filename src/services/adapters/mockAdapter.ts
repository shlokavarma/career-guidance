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
} from '../../types/career.ts';
import type { AiService } from '../aiService.ts';
import { computeCareerReadiness } from '../../utils/readiness.ts';

function fakeDelay(minMs = 420, maxMs = 760): Promise<void> {
  const ms = minMs + Math.floor(Math.random() * (maxMs - minMs));
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function pickSkills(profile: StudentProfile, defaults: string[]): string[] {
  return profile.skills.length > 0 ? profile.skills : defaults;
}

export const mockAiAdapter: AiService = {
  mode: 'mock',
  isPreview: true,

  async discoverPaths(profile: StudentProfile, focusArea?: string): Promise<CareerRecommendation[]> {
    await fakeDelay();
    const known = pickSkills(profile, ['Python', 'Git', 'HTML/CSS']);
    const focus = focusArea?.trim();
    const roleSeed = focus || profile.targetRole || profile.careerGoals[0] || 'Full-Stack Engineering';

    const pool: CareerRecommendation[] = [
      {
        id: `career-mock-1-${Date.now()}`,
        title: focus ? `${focus} Specialist` : 'Full-Stack Software Engineer',
        category: 'Software Development',
        suitabilityReason: `Builds directly on your ${known.slice(0, 3).join(', ')} background and ${profile.weeklyHours} hrs/week availability.`,
        beginnerExplanation:
          'Designs user interfaces, backend REST/GraphQL APIs, and database schemas to ship complete web products.',
        requiredSkills: ['TypeScript', 'React', 'Node.js', 'SQL', 'Testing', 'Git'],
        matchedSkills: known.filter((s) =>
          ['typescript', 'react', 'javascript', 'python', 'sql', 'git'].includes(s.toLowerCase())
        ),
        missingSkills: ['Automated Testing', 'Docker', 'API Auth Patterns'],
        nextSteps: [
          `Build one end-to-end CRUD + auth workflow tied to ${roleSeed} this week.`,
          'Add integration tests and deploy a live demo with a clean README.',
        ],
        estimatedEntryTimeline: '8–12 weeks to internship readiness',
      },
      {
        id: `career-mock-2-${Date.now()}`,
        title: 'Applied AI & LLM Systems Engineer',
        category: 'AI / Machine Learning',
        suitabilityReason:
          'Pairs practical software engineering with structured prompt pipelines, evaluation harnesses, and retrieval workflows.',
        beginnerExplanation:
          'Connects foundation models to real apps using structured JSON outputs, retrieval, and latency/quality checks.',
        requiredSkills: ['Python', 'TypeScript', 'REST APIs', 'Evaluation', 'SQL'],
        matchedSkills: known.filter((s) =>
          ['python', 'typescript', 'sql', 'git'].includes(s.toLowerCase())
        ),
        missingSkills: ['Structured Evaluation', 'Vector Retrieval', 'FastAPI'],
        nextSteps: [
          'Implement a small benchmark evaluating 15 test cases on an API workflow.',
          'Document failure modes and guardrail checks in your project repo.',
        ],
        estimatedEntryTimeline: '10–14 weeks',
      },
      {
        id: `career-mock-3-${Date.now()}`,
        title: 'Data & Analytics Engineer',
        category: 'Data Science',
        suitabilityReason:
          'Strong fit if you enjoy turning messy datasets into reproducible SQL pipelines and clear decision dashboards.',
        beginnerExplanation:
          'Cleans, models, and visualizes structured datasets so product teams can measure real user outcomes.',
        requiredSkills: ['SQL', 'Python', 'Pandas', 'Data Modeling', 'Statistics'],
        matchedSkills: known.filter((s) => ['python', 'sql'].includes(s.toLowerCase())),
        missingSkills: ['Window Functions', 'dbt / Data Modeling', 'A/B Testing'],
        nextSteps: [
          'Complete 10 intermediate SQL window-function exercises.',
          'Publish one notebook analyzing a real public dataset with clear charts.',
        ],
        estimatedEntryTimeline: '8–10 weeks',
      },
      {
        id: `career-mock-4-${Date.now()}`,
        title: 'Cloud & Platform Engineer (Alternative)',
        category: 'Cloud Computing',
        suitabilityReason:
          'Valuable alternative path if you enjoy containers, CI/CD automation, and reliable deployment infrastructure.',
        beginnerExplanation:
          'Automates container builds, cloud deployments, monitoring, and access controls for engineering teams.',
        requiredSkills: ['Linux', 'Docker', 'CI/CD', 'Networking', 'Cloud Run'],
        matchedSkills: known.filter((s) => ['git', 'python', 'linux'].includes(s.toLowerCase())),
        missingSkills: ['Docker Multi-Stage Builds', 'GitHub Actions', 'IAM Basics'],
        nextSteps: [
          'Containerize an existing project with a slim multi-stage Dockerfile.',
          'Set up an automated lint + build GitHub Actions workflow.',
        ],
        estimatedEntryTimeline: '10–16 weeks',
      },
    ];

    return pool;
  },

  async comparePaths(
    profile: StudentProfile,
    pathA: string,
    pathB: string
  ): Promise<CareerComparisonResult> {
    await fakeDelay();
    const known = pickSkills(profile, ['Python', 'Git']);
    const aName = pathA.trim() || 'AI Engineer';
    const bName = pathB.trim() || 'Full-Stack Developer';

    const overlapA = known.filter((s) =>
      ['python', 'sql', 'typescript', 'apis'].some((k) => s.toLowerCase().includes(k))
    );
    const overlapB = known.filter((s) =>
      ['react', 'typescript', 'javascript', 'sql', 'git', 'tailwind'].some((k) =>
        s.toLowerCase().includes(k)
      )
    );

    const bestFit = overlapB.length >= overlapA.length ? bName : aName;

    return {
      pathA: {
        name: aName,
        overview: `Focuses on ${aName} workflows, system evaluation, data pipelines, and production reliability.`,
        requiredTechnicalSkills: ['Python', 'Data Structures', 'APIs', 'Evaluation', 'SQL'],
        learningPrerequisites: [
          'Comfortable writing modular functions and debugging tracebacks',
          'Basic HTTP/JSON API fluency and linear algebra/probability intuition',
        ],
        suggestedProjects: [
          `End-to-end ${aName} benchmark tool with error logging`,
          'Structured extraction pipeline with automated accuracy tests',
        ],
        learningMilestones: [
          'Master core scripting & data handling fundamentals',
          'Build and evaluate one reproducible prototype',
          'Deploy with observability and unit tests',
        ],
        commonJobRoles: [`${aName} Intern`, 'Applied Systems Engineer', 'ML/Data Analyst'],
        relevantOpportunities: ['Kaggle Benchmarks', 'AI Hackathons', 'Open-Source Eval Tooling'],
        overlapWithStudentSkills: overlapA,
      },
      pathB: {
        name: bName,
        overview: `Centers on ${bName} product delivery across frontend interfaces, backend APIs, and databases.`,
        requiredTechnicalSkills: ['TypeScript', 'React', 'Node.js', 'SQL', 'Testing'],
        learningPrerequisites: [
          'Solid HTML/CSS/JavaScript fundamentals and Git branching',
          'Understanding REST status codes and relational schemas',
        ],
        suggestedProjects: [
          `Full-stack ${bName} tracker with authentication and persistent storage`,
          'Accessible SaaS dashboard with automated CI checks',
        ],
        learningMilestones: [
          'Build accessible responsive UI components',
          'Connect typed frontend state to persistent REST endpoints',
          'Ship a containerized deployment with integration tests',
        ],
        commonJobRoles: [`${bName} Intern`, 'Product Software Engineer', 'Junior SWE'],
        relevantOpportunities: ['MLH Hackathons', 'Google Summer of Code', 'Campus Dev Clubs'],
        overlapWithStudentSkills: overlapB,
      },
      bestCurrentFit: bestFit,
      fitExplanation: `Based on your listed skills (${known.slice(0, 4).join(', ')}), ${bestFit} currently has higher immediate overlap, letting you ship portfolio proof faster.`,
      caveatNote:
        'Sample preview guidance: neither path guarantees placement—consistent project shipping and interview practice matter most.',
      generatedAt: new Date().toISOString(),
    };
  },

  async analyzeSkillGaps(
    profile: StudentProfile,
    targetRole: string,
    projects: PortfolioProject[]
  ): Promise<SkillGapReport> {
    await fakeDelay();
    const role = targetRole.trim() || profile.targetRole || 'Full-Stack Software Engineer';
    const userSkillsLower = profile.skills.map((s) => s.toLowerCase());
    const projectStackLower = projects.flatMap((p) => (p.techStack ?? []).map((t) => t.toLowerCase()));

    const candidates: { name: string; importance: 'Core' | 'Important' | 'Bonus'; action: string }[] =
      [
        {
          name: 'TypeScript',
          importance: 'Core',
          action: 'Add strict interfaces and union narrowing across one full module.',
        },
        {
          name: 'React / Component Architecture',
          importance: 'Core',
          action: 'Build reusable accessible forms with loading and error states.',
        },
        {
          name: 'Python / Backend APIs',
          importance: 'Core',
          action: 'Write parameterized REST endpoints with clean input validation.',
        },
        {
          name: 'SQL & Data Modeling',
          importance: 'Core',
          action: 'Design normalized tables with foreign keys and practice JOIN/GROUP BY queries.',
        },
        {
          name: 'Automated Testing',
          importance: 'Important',
          action: 'Add unit + API contract tests covering core user flows and edge cases.',
        },
        {
          name: 'Docker & Cloud Deployment',
          importance: 'Important',
          action: 'Package your app in a multi-stage Dockerfile and verify health checks.',
        },
        {
          name: 'System Design Basics',
          importance: 'Bonus',
          action: 'Diagram caching, rate limiting, and latency trade-offs for a project.',
        },
        {
          name: 'Git Collaboration',
          importance: 'Core',
          action: 'Practice atomic commits, pull request reviews, and clean README docs.',
        },
      ];

    const classify = (skill: string): SkillClassification => {
      const token = skill.toLowerCase().split(' ')[0];
      const inProfile = userSkillsLower.some((s) => s.includes(token) || token.includes(s));
      const inProjects = projectStackLower.some((s) => s.includes(token) || token.includes(s));
      if (inProfile && inProjects) return 'Strong';
      if (inProfile || inProjects) return 'Intermediate';
      if (token === 'automated' || token === 'system') return 'Missing';
      return 'Basic';
    };

    const mapped = candidates.map((c, idx) => {
      const cls = classify(c.name);
      return {
        id: `gap-mock-${Date.now()}-${idx}`,
        skillName: c.name,
        classification: cls,
        importance: c.importance,
        gapReason:
          cls === 'Strong'
            ? 'Demonstrated in both your listed skills and portfolio stack.'
            : cls === 'Intermediate'
              ? 'Listed in your stack; deepen via tested production workflows.'
              : cls === 'Basic'
                ? 'Foundational exposure needed for role-level confidence.'
                : 'Not yet evidenced in your profile or portfolio builds.',
        recommendedAction: c.action,
      };
    });

    const missingOrBasic = mapped
      .filter((m) => m.classification === 'Missing' || m.classification === 'Basic')
      .map((m) => m.skillName);

    return {
      targetRole: role,
      summary: `Evaluated ${profile.skills.length} listed skills and ${projects.length} projects against ${role}. Focus next on ${missingOrBasic.slice(0, 3).join(', ') || 'system depth'}.`,
      skills: mapped,
      recommendedProjects: [
        {
          title: `${role.split(' ')[0]} Reliability & Testing Workbench`,
          targetSkills: missingOrBasic.slice(0, 3).length
            ? missingOrBasic.slice(0, 3)
            : ['Automated Testing', 'Docker'],
          description:
            'Build an interactive test runner and containerized health monitor for student APIs with structured regression reports.',
        },
        {
          title: 'Campus Opportunity Analytics Dashboard',
          targetSkills: ['SQL & Data Modeling', 'TypeScript', 'Docker & Cloud Deployment'],
          description:
            'Design a normalized relational schema with filtered analytics views and automated CI build verification.',
        },
      ],
      generatedAt: new Date().toISOString(),
    };
  },

  async generateRoadmap(
    profile: StudentProfile,
    targetGoal: string,
    completedSummary?: string,
    gapFocusSkills?: string[]
  ): Promise<RoadmapPlan> {
    await fakeDelay(520, 820);
    const goal = targetGoal.trim() || profile.targetRole || 'Full-Stack Software Engineering';
    const focusText =
      gapFocusSkills && gapFocusSkills.length > 0
        ? `Prioritizes your detected gaps (${gapFocusSkills.slice(0, 3).join(', ')}).`
        : 'Balances core foundations, practical builds, and interview readiness.';
    const adaptNote = completedSummary ? ' Adapted from your completed milestones.' : '';
    const hrs = Math.max(2, profile.weeklyHours || 8);

    return {
      targetGoal: goal,
      weeklyHours: hrs,
      totalWeeks: hrs >= 15 ? 8 : 12,
      summary: `${goal} plan paced at ${hrs} hrs/week. ${focusText}${adaptNote}`,
      generatedAt: new Date().toISOString(),
      phases: [
        {
          id: `phase-mock-1-${Date.now()}`,
          phaseNumber: 1,
          title: 'Core Foundations & Tooling Fluency',
          level: 'Beginner',
          durationWeeks: 3,
          objective: `Solidify language syntax, Git workflows, and debugging habits for ${goal}.`,
          weeklyMilestone: 'Complete 4 structured coding exercises and push clean commits daily.',
          projectCheckpoint: 'Ship a single-purpose CLI or utility tool with README docs.',
          resources: [
            { title: 'MDN Web Docs', url: 'https://developer.mozilla.org', type: 'Documentation' },
            { title: 'Git Reference Guide', url: 'https://git-scm.com/doc', type: 'Documentation' },
          ],
          tasks: [
            {
              id: `task-m-1-1-${Date.now()}`,
              title: 'Set up strict TypeScript / Python linting & formatting',
              description: 'Configure editor checks and zero-warning builds before coding.',
              taskType: 'Daily Practice',
              estimatedHours: 2,
              completed: false,
            },
            {
              id: `task-m-1-2-${Date.now()}`,
              title: 'Solve 8 foundational data structure problems',
              description: 'Practice hash maps, arrays, and string parsing with written edge cases.',
              taskType: 'Assignment',
              estimatedHours: Math.max(3, Math.round(hrs * 0.4)),
              completed: false,
            },
            {
              id: `task-m-1-3-${Date.now()}`,
              title: 'Build CLI validator checkpoint',
              description: 'Validate JSON payloads and log clear exit codes.',
              taskType: 'Project Checkpoint',
              estimatedHours: 4,
              completed: false,
            },
          ],
        },
        {
          id: `phase-mock-2-${Date.now()}`,
          phaseNumber: 2,
          title: 'API Integration, State & Persistence',
          level: 'Intermediate',
          durationWeeks: 4,
          objective: 'Connect interactive frontend views to validated backend endpoints and schemas.',
          weeklyMilestone: 'Ship one end-to-end feature weekly with loading & error states.',
          projectCheckpoint: 'Deploy a full-stack mini-app with persistent storage.',
          resources: [
            { title: 'React Official Docs', url: 'https://react.dev', type: 'Documentation' },
            { title: 'Roadmap.sh Guides', url: 'https://roadmap.sh', type: 'Tutorial' },
          ],
          tasks: [
            {
              id: `task-m-2-1-${Date.now()}`,
              title: `Practice ${gapFocusSkills?.[0] || 'REST API'} error handling`,
              description: 'Implement HTTP 400/403/503 status handling and retry UI banners.',
              taskType: 'Daily Practice',
              estimatedHours: 3,
              completed: false,
            },
            {
              id: `task-m-2-2-${Date.now()}`,
              title: 'Design relational/document schema & seed script',
              description: 'Model core entities cleanly with input sanitization.',
              taskType: 'Assignment',
              estimatedHours: 4,
              completed: false,
            },
            {
              id: `task-m-2-3-${Date.now()}`,
              title: 'Ship deployed v1 capstone milestone',
              description: 'Publish repository + live link to your CareerOS portfolio.',
              taskType: 'Project Checkpoint',
              estimatedHours: Math.max(5, Math.round(hrs * 0.5)),
              completed: false,
            },
          ],
        },
        {
          id: `phase-mock-3-${Date.now()}`,
          phaseNumber: 3,
          title: 'Testing, Containers & Portfolio Polish',
          level: 'Advanced',
          durationWeeks: 3,
          objective: 'Demonstrate production readiness through tests, Docker, and ATS alignment.',
          weeklyMilestone: 'Reach 80%+ Career Readiness Score and run 2 mock interviews.',
          projectCheckpoint: 'Containerize capstone project and complete ATS resume check.',
          resources: [
            { title: 'freeCodeCamp Curriculum', url: 'https://www.freecodecamp.org', type: 'Course' },
            { title: 'CS50 OpenCourseWare', url: 'https://cs50.harvard.edu', type: 'Course' },
          ],
          tasks: [
            {
              id: `task-m-3-1-${Date.now()}`,
              title: 'Write automated smoke & validation tests',
              description: 'Cover critical API routes and empty/error edge cases.',
              taskType: 'Assignment',
              estimatedHours: 4,
              completed: false,
            },
            {
              id: `task-m-3-2-${Date.now()}`,
              title: 'Run Technical + Behavioral mock interviews',
              description: 'Review weak-answer feedback and tighten STAR stories.',
              taskType: 'Daily Practice',
              estimatedHours: 3,
              completed: false,
            },
            {
              id: `task-m-3-3-${Date.now()}`,
              title: 'Finalize multi-stage Dockerfile & portfolio case study',
              description: 'Document architecture, trade-offs, and verified outcomes.',
              taskType: 'Project Checkpoint',
              estimatedHours: 4,
              completed: false,
            },
          ],
        },
      ],
    };
  },

  async recommendLearning(
    profile: StudentProfile,
    targetGoal?: string
  ): Promise<SkillRecommendation[]> {
    await fakeDelay();
    const goal = targetGoal?.trim() || profile.targetRole || 'Software Engineering';
    return [
      {
        id: `skill-mock-1-${Date.now()}`,
        skillName: 'TypeScript & Strict Typing',
        level: 'Beginner',
        whyItMatters: `Eliminates runtime bugs across frontend and API boundaries for ${goal}.`,
        status: 'Not Started',
        nextTopic: 'Discriminated unions & generic response wrappers',
        resources: [
          {
            title: 'TypeScript Handbook',
            type: 'Documentation',
            provider: 'TypeScript',
            url: 'https://www.typescriptlang.org/docs/',
            estimatedTime: '4 hrs',
          },
          {
            title: 'MDN JavaScript & Types Guide',
            type: 'Tutorial',
            provider: 'MDN',
            url: 'https://developer.mozilla.org',
            estimatedTime: '3 hrs',
          },
        ],
      },
      {
        id: `skill-mock-2-${Date.now()}`,
        skillName: 'React State & Accessible UI',
        level: 'Intermediate',
        whyItMatters: 'Core requirement for interactive product engineering internships.',
        status: 'Not Started',
        nextTopic: 'Form accessibility, optimistic state & error boundaries',
        resources: [
          {
            title: 'React Learn Guide',
            type: 'Documentation',
            provider: 'React',
            url: 'https://react.dev/learn',
            estimatedTime: '6 hrs',
          },
          {
            title: 'freeCodeCamp Front End Track',
            type: 'Course',
            provider: 'freeCodeCamp',
            url: 'https://www.freecodecamp.org',
            estimatedTime: '8 hrs',
          },
        ],
      },
      {
        id: `skill-mock-3-${Date.now()}`,
        skillName: 'SQL Querying & Schema Design',
        level: 'Intermediate',
        whyItMatters: 'Frequently tested in backend, full-stack, and data intern interviews.',
        status: 'Not Started',
        nextTopic: 'Joins, aggregations, and index trade-offs',
        resources: [
          {
            title: 'Kaggle Intro to SQL',
            type: 'Course',
            provider: 'Kaggle Learn',
            url: 'https://www.kaggle.com/learn/intro-to-sql',
            estimatedTime: '3 hrs',
          },
          {
            title: 'PostgreSQL Documentation',
            type: 'Documentation',
            provider: 'PostgreSQL',
            url: 'https://www.postgresql.org/docs/',
            estimatedTime: '4 hrs',
          },
        ],
      },
      {
        id: `skill-mock-4-${Date.now()}`,
        skillName: 'Containers & Cloud Deployment',
        level: 'Advanced',
        whyItMatters: 'Turns local coursework into live, recruiter-verifiable deployments.',
        status: 'Not Started',
        nextTopic: 'Multi-stage Docker builds and health checks',
        resources: [
          {
            title: 'Docker Getting Started',
            type: 'Tutorial',
            provider: 'Docker Docs',
            url: 'https://docs.docker.com/get-started/',
            estimatedTime: '3 hrs',
          },
          {
            title: 'DevOps Roadmap',
            type: 'Practice',
            provider: 'roadmap.sh',
            url: 'https://roadmap.sh/devops',
            estimatedTime: '2 hrs',
          },
        ],
      },
    ];
  },

  async generateProjects(
    profile: StudentProfile,
    difficulty: string,
    theme?: string
  ): Promise<PortfolioProject[]> {
    await fakeDelay();
    const diff =
      difficulty === 'Beginner' || difficulty === 'Intermediate' || difficulty === 'Advanced'
        ? difficulty
        : 'Intermediate';
    const topic = theme?.trim() || 'Student Productivity';
    const stackBase = pickSkills(profile, ['TypeScript', 'React', 'Python']).slice(0, 3);
    const today = new Date().toISOString().slice(0, 10);

    return [
      {
        id: `idea-mock-1-${Date.now()}`,
        title: `${topic} Smart Triage Workspace`,
        problemStatement: `Students exploring ${topic.toLowerCase()} lose track of deadlines, bugs, and study milestones across fragmented docs.`,
        description:
          'Interactive dashboard that organizes weekly deliverables, tracks priority blockers, and exports clean status summaries.',
        expectedOutcome: 'Demonstrates clean state modeling, responsive UI, and exportable artifacts.',
        difficulty: diff,
        techStack: [...stackBase, 'Tailwind CSS'],
        implementationSteps: [
          { id: `ms-1-1-${Date.now()}`, text: 'Define domain schema and core filter state', done: false },
          { id: `ms-1-2-${Date.now()}`, text: 'Build interactive dashboard and keyboard shortcuts', done: false },
          { id: `ms-1-3-${Date.now()}`, text: 'Add JSON import/export and write README', done: false },
        ],
        status: 'Planned',
        createdAt: today,
      },
      {
        id: `idea-mock-2-${Date.now()}`,
        title: `${topic} API Contract & Benchmark Suite`,
        problemStatement: `Small student teams often ship ${topic.toLowerCase()} APIs without automated regression checks.`,
        description:
          'Lightweight validation runner that checks JSON response schemas, latency percentiles, and clean error codes.',
        expectedOutcome: 'Proves backend reliability habits and automated testing skills.',
        difficulty: diff,
        techStack: ['Python', 'TypeScript', 'Docker'],
        implementationSteps: [
          { id: `ms-2-1-${Date.now()}`, text: 'Implement schema validator and CLI flags', done: false },
          { id: `ms-2-2-${Date.now()}`, text: 'Record response timings and failure diffs', done: false },
          { id: `ms-2-3-${Date.now()}`, text: 'Package with multi-stage Dockerfile', done: false },
        ],
        status: 'Planned',
        createdAt: today,
      },
      {
        id: `idea-mock-3-${Date.now()}`,
        title: `Accessible ${topic} Companion Portal`,
        problemStatement: `Many campus ${topic.toLowerCase()} tools fail keyboard navigation and mobile usability standards.`,
        description:
          'Mobile-first web portal built with semantic landmarks, light/dark themes, and printable summary views.',
        expectedOutcome: 'Highlights frontend engineering craft and inclusive UX awareness.',
        difficulty: diff,
        techStack: [...stackBase, 'Web Accessibility'],
        implementationSteps: [
          { id: `ms-3-1-${Date.now()}`, text: 'Audit color contrast and focus rings', done: false },
          { id: `ms-3-2-${Date.now()}`, text: 'Build mobile bottom navigation and print CSS', done: false },
          { id: `ms-3-3-${Date.now()}`, text: 'Publish live demo and screenshot walkthrough', done: false },
        ],
        status: 'Planned',
        createdAt: today,
      },
    ];
  },

  async analyzeResume(
    profile: StudentProfile,
    resumeText: string,
    targetRole?: string,
    jobDescription?: string
  ): Promise<ResumeAnalysisResult> {
    await fakeDelay();
    const cleaned = resumeText.trim();
    if (cleaned.length < 40) {
      throw new Error('Please paste or populate a resume draft (40+ characters) before running ATS analysis.');
    }
    const role = targetRole?.trim() || profile.targetRole || 'Software Engineering Intern';
    const lowerResume = cleaned.toLowerCase();
    const candidateKeywords = ['typescript', 'react', 'python', 'sql', 'git', 'testing', 'docker', 'api'];
    const jdWords = (jobDescription ?? '')
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter((w) => w.length >= 3);
    const jdUnique = Array.from(new Set(jdWords)).filter((w) =>
      ['typescript', 'react', 'python', 'sql', 'docker', 'aws', 'testing', 'rest', 'node.js', 'ci/cd'].includes(w)
    );
    const checkSet = jdUnique.length > 0 ? jdUnique : candidateKeywords;
    const missingKeywords = checkSet.filter((kw) => !lowerResume.includes(kw));

    const firstBullet =
      cleaned
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.startsWith('-') || l.length > 35) ||
      'Built a web application for students using modern frameworks.';

    return {
      overallReadinessNote: `Your draft covers core academic context for ${role}. Tightening quantified project outcomes and matching missing keywords will improve ATS screening.`,
      jdAlignmentSummary: jobDescription?.trim()
        ? `Checked against your pasted Job Description: ${checkSet.length - missingKeywords.length}/${checkSet.length} target technical terms detected.`
        : `Evaluated against standard ${role} ATS criteria without fabricating unstated credentials.`,
      atsFindings: [
        'Use a clean single-column layout without multi-column tables or graphics.',
        'Lead project bullets with strong action verbs (Built, Implemented, Automated, Tested).',
        cleaned.length < 350
          ? 'Your draft is brief—expand verified project scope and concrete technical choices.'
          : 'Draft length is well-balanced for an early-career single-page resume.',
      ],
      strengths: [
        `Clear educational foundation (${profile.degreeBranch || 'Undergraduate Studies'})`,
        `Relevant listed skills (${profile.skills.slice(0, 4).join(', ') || 'Technical fundamentals'})`,
      ],
      missingKeywords: missingKeywords.length > 0 ? missingKeywords : ['Unit Testing', 'CI/CD'],
      bulletImprovements: [
        {
          original: firstBullet.replace(/^[-•]\s*/, ''),
          improved: `Implemented ${firstBullet.replace(/^[-•]\s*/, '').replace(/\.$/, '')}, structured with typed validation and [measurable outcome, e.g., reduced manual steps].`,
          reason: 'Uses active engineering phrasing and reserves a truthful placeholder where metrics can be verified.',
        },
      ],
      linkedinSuggestions: [
        `Include "${role}" and your top 3 verified technologies in your LinkedIn headline.`,
        'Pin your strongest GitHub repository or live demo in the LinkedIn Featured section.',
      ],
      analyzedAt: new Date().toISOString(),
    };
  },

  async generateIdentityCopy(profile: StudentProfile, projects: PortfolioProject[]) {
    await fakeDelay();
    const topSkills = pickSkills(profile, ['Python', 'TypeScript', 'Git']).slice(0, 4).join(', ');
    const topProj = projects[0]?.title;
    const role = profile.targetRole || profile.careerGoals[0] || 'Software Engineering Internships';

    return {
      resumeHeadline: `${profile.academicYear} ${profile.degreeBranch} · ${topSkills}`,
      resumeSummary: `${profile.academicYear} studying ${profile.degreeBranch} at ${profile.college} (Class of ${profile.graduationYear}) with hands-on experience in ${topSkills}.${topProj ? ` Built ${topProj} to solve real student workflow challenges.` : ''} Seeking ${role}.`,
      linkedinHeadline: `${profile.degreeBranch} @ ${profile.college} | ${topSkills} | Exploring ${role}`,
      linkedinAbout: `I am a ${profile.academicYear.toLowerCase()} in ${profile.degreeBranch} at ${profile.college}, focused on building practical software using ${topSkills}.\n\n${topProj ? `Recently, I worked on ${topProj}, applying structured engineering workflows and clean documentation. ` : ''}I am currently looking for ${role} where I can learn quickly, ship reliable code, and collaborate with strong engineering teams.`,
    };
  },

  async prepareInterview(
    profile: StudentProfile,
    roleTitle: string,
    requiredSkills: string[],
    _roleDescription: string
  ): Promise<InterviewPrepResult> {
    await fakeDelay();
    const gapSkills = requiredSkills.filter(
      (req) => !profile.skills.some((s) => s.toLowerCase() === req.toLowerCase())
    );
    return {
      roleTitle,
      readinessSummary: `You already match ${requiredSkills.length - gapSkills.length}/${requiredSkills.length} listed skills for ${roleTitle}. Focus your prep on articulating project trade-offs clearly.`,
      skillsToBrushUp: gapSkills.length > 0 ? gapSkills : requiredSkills.slice(0, 3),
      technicalQuestions: [
        {
          question: `Walk through how you structured data validation and error handling in a recent ${profile.skills[0] || 'software'} project.`,
          focusArea: requiredSkills[0] || 'System Design',
          tip: 'Explain both the happy path and how invalid inputs or upstream failures are surfaced cleanly.',
        },
        {
          question: `What trade-offs did you consider when choosing your stack for your main portfolio build?`,
          focusArea: 'Architecture Judgment',
          tip: 'Keep it grounded: compare development speed, type safety, and deployment simplicity.',
        },
      ],
      behavioralQuestions: [
        {
          question: 'Tell me about a time a technical bug blocked your progress close to a deadline.',
          starHint: 'Cover Situation, Task, systematic debugging Action, and verified Result.',
        },
      ],
    };
  },

  async startMockInterview(
    profile: StudentProfile,
    mode: MockInterviewMode,
    targetRole: string
  ): Promise<MockInterviewQuestion[]> {
    await fakeDelay();
    const role = targetRole.trim() || profile.targetRole || 'Software Engineering Intern';
    const primarySkill = profile.skills[0] || 'your primary programming language';

    const bank: Record<MockInterviewMode, { question: string; focusArea: string }[]> = {
      HR: [
        {
          question: `Why are you interested in the ${role} path right now, and how does it fit your degree goals?`,
          focusArea: 'Motivation & Role Fit',
        },
        {
          question: 'What kind of team environment and mentorship helps you learn fastest?',
          focusArea: 'Culture & Learning Mindset',
        },
        {
          question: 'Walk me through a project or coursework experience you are most proud of.',
          focusArea: 'Communication Clarity',
        },
        {
          question: `What skills are you actively developing over the next 8 weeks to succeed as a ${role}?`,
          focusArea: 'Self-Awareness & Growth',
        },
      ],
      Technical: [
        {
          question: `In ${primarySkill}, how do you structure input validation and prevent bad data from breaking downstream logic?`,
          focusArea: 'Defensive Engineering',
        },
        {
          question: `Suppose an API endpoint for ${role} starts returning intermittent 503 errors. How do you diagnose and handle it safely?`,
          focusArea: 'Debugging & Reliability',
        },
        {
          question: 'How would you design the state and data schema for a multi-step student workflow tracker?',
          focusArea: 'Data Modeling',
        },
        {
          question: 'Describe how you test edge cases before marking a feature complete.',
          focusArea: 'Testing & Verification',
        },
      ],
      Behavioral: [
        {
          question: 'Describe a situation where you and a teammate disagreed on a technical approach. How did you resolve it?',
          focusArea: 'Collaboration & Conflict',
        },
        {
          question: 'Tell me about a time you had to learn an unfamiliar tool quickly to ship a project.',
          focusArea: 'Adaptability',
        },
        {
          question: 'Share an example of when you took ownership of a broken feature or missed milestone.',
          focusArea: 'Ownership & Accountability',
        },
        {
          question: 'How do you prioritize tasks when exams, coursework, and project deadlines collide?',
          focusArea: 'Time Management',
        },
      ],
    };

    return bank[mode].map((q, idx) => ({
      id: `mq-mock-${Date.now()}-${idx}`,
      question: q.question,
      focusArea: q.focusArea,
    }));
  },

  async evaluateMockAnswer(
    _profile: StudentProfile,
    mode: MockInterviewMode,
    targetRole: string,
    _question: string,
    focusArea: string,
    answer: string
  ) {
    await fakeDelay();
    const trimmed = answer.trim();
    if (trimmed.length < 10) {
      throw new Error('Please provide a fuller answer (at least 10 characters) before submitting for evaluation.');
    }

    const words = trimmed.split(/\s+/).length;
    const hasExample = /project|built|team|api|test|because|result|fixed|learned/i.test(trimmed);
    const relevanceScore = Math.min(9, words >= 18 ? (hasExample ? 8 : 7) : 5);
    const clarityScore = Math.min(9, words >= 25 ? 8 : words >= 12 ? 6 : 4);
    const technicalScore = Math.min(9, hasExample ? (words >= 28 ? 8 : 7) : 5);
    const avg = (relevanceScore + clarityScore + technicalScore) / 3;
    const isWeak = avg < 6.5;

    return {
      relevanceScore,
      clarityScore,
      technicalScore,
      isWeak,
      strengths: isWeak
        ? `Addresses ${focusArea} directly as a starting point.`
        : `Clear, grounded response tailored to ${targetRole} with concrete context.`,
      feedback: isWeak
        ? `Your answer is brief (${words} words). Expand with one specific example, why you chose your approach, and the outcome.`
        : `Strong ${mode} structure. Tightening one measurable detail or edge case would make this response stand out even more.`,
      improvedStructure:
        mode === 'Behavioral'
          ? '1. Situation (1 sentence context) -> 2. Task (your responsibility) -> 3. Action (2 concrete steps you took) -> 4. Result (verified outcome or lesson).'
          : `1. Direct answer summarizing ${focusArea} -> 2. Concrete trade-off or failure mode -> 3. Brief example from your own project.`,
    };
  },

  async generateMockReport(
    mode: MockInterviewMode,
    targetRole: string,
    questions: MockInterviewQuestion[]
  ) {
    await fakeDelay();
    const scored = questions.filter((q) => q.evaluation);
    const avg = scored.length
      ? scored.reduce((sum, q) => {
          const e = q.evaluation!;
          return sum + (e.relevanceScore + e.clarityScore + e.technicalScore) / 3;
        }, 0) / scored.length
      : 6.5;

    const weakAreas = scored
      .filter((q) => q.evaluation?.isWeak)
      .map((q) => q.focusArea);
    const strongAreas = scored
      .filter((q) => q.evaluation && !q.evaluation.isWeak)
      .map((q) => q.focusArea);

    return {
      averageScore: Number(avg.toFixed(1)),
      overallSummary: `Completed ${mode} mock interview for ${targetRole} with an average score of ${avg.toFixed(1)}/10. Continue practicing concise, concrete examples grounded in your builds.`,
      strongestAreas: strongAreas.length > 0 ? strongAreas : ['Engagement & directness'],
      weakAreas: weakAreas.length > 0 ? weakAreas : ['Adding deeper edge-case & outcome detail'],
      topicsToRevise: [
        `${targetRole} core architecture & validation`,
        'Quantifying concrete project results cleanly',
        'Structured STAR storytelling under time limits',
      ],
    };
  },

  async askCareerMentor(
    workspace: CareerWorkspaceState,
    _history: ChatMessage[],
    message: string
  ): Promise<string> {
    await fakeDelay(480, 820);
    const readiness = computeCareerReadiness(workspace);
    const nextAction = readiness.suggestions[0];
    const shipped = workspace.projects.filter((p) => p.status === 'Shipped').length;
    const missing = workspace.skillGapReport?.skills
      .filter((s) => s.classification === 'Missing' || s.classification === 'Basic')
      .map((s) => s.skillName);

    const lower = message.toLowerCase();
    if (lower.includes('ready')) {
      return `Sample AI output — Readiness Check for ${workspace.profile.name || 'you'}:\n\nYour current Career Readiness Score is ${readiness.overallScore}/100 (${readiness.bandLabel}).\n- Shipped projects: ${shipped}\n- Missing/Basic gaps: ${missing?.slice(0, 3).join(', ') || 'Run Skill Gap Detector to benchmark'}\n\nNext best move: ${nextAction ? nextAction.text : 'Keep applying to matched roles and practicing mock interviews.'}`;
    }

    if (lower.includes('resume')) {
      return `Sample AI output — Resume Advice:\n\nYour Resume & Identity score is ${readiness.categories.find((c) => c.id === 'resume')?.score ?? 0}/20.\n1. Ensure your top ${workspace.projects.length} project(s) highlight verified stack choices (${workspace.profile.skills.slice(0, 4).join(', ') || 'core stack'}).\n2. Paste a target Job Description in Profile -> Resume & ATS Studio to spot missing keywords before exporting your PDF.`;
    }

    return `Sample AI output — Personalized Mentor Note:\n\nBased on your ${workspace.profile.weeklyHours} hrs/week plan toward ${workspace.profile.targetRole || workspace.profile.careerGoals[0] || 'your target role'} (Readiness: ${readiness.overallScore}/100):\n- Strengths: ${readiness.strengths[0] || 'Profile active'}\n- Priority focus: ${nextAction ? nextAction.text : 'Ship one more portfolio project and complete a mock interview.'}`;
  },
};

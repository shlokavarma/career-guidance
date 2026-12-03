import avatarStudentDemo from '../assets/images/avatar_student_demo_1796274744497.jpg';
import portfolioBanner from '../assets/images/portfolio_cover_banner_1796274744561.jpg';
import type {
  CareerWorkspaceState,
  JobListing,
  OpportunityItem,
  StudentProfile,
} from '../types/career.ts';

export const DEMO_AVATAR_URL = avatarStudentDemo;
export const PORTFOLIO_BANNER_URL = portfolioBanner;

export const SAMPLE_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: 'opp-mlh-hack',
    title: 'Major League Hacking Global Hack Week',
    organizer: 'Major League Hacking (MLH)',
    category: 'Hackathon',
    deadline: 'Sample Cycle · Monthly Cohort',
    eligibility: 'Open to university & high school students worldwide',
    requiredSkills: ['JavaScript', 'Python', 'Git', 'APIs'],
    locationOrFormat: 'Online / Global',
    description:
      'Week-long beginner-friendly hacking festival with live technical workshops, mentor office hours, and portfolio-ready mini-challenges.',
    externalUrl: 'https://ghw.mlh.io/',
    isSampleData: true,
    status: 'Saved',
    reminderEnabled: true,
    updatedAt: '2026-12-01',
  },
  {
    id: 'opp-gsoc',
    title: 'Google Summer of Code (GSoC)',
    organizer: 'Google Open Source',
    category: 'Student Programme',
    deadline: 'Sample Cycle · Spring Application Window',
    eligibility: 'Students & open-source newcomers (18+)',
    requiredSkills: ['Git', 'Python', 'TypeScript', 'Testing'],
    locationOrFormat: 'Remote · 12-week mentorship',
    description:
      'Paid global program matching new contributors with established open-source organizations to build production software over the summer.',
    externalUrl: 'https://summerofcode.withgoogle.com/',
    isSampleData: true,
    status: 'Preparing',
    reminderEnabled: true,
    updatedAt: '2026-12-02',
  },
  {
    id: 'opp-github-campus',
    title: 'GitHub Campus Experts Program',
    organizer: 'GitHub Education',
    category: 'Student Programme',
    deadline: 'Sample Cycle · Biannual Intake',
    eligibility: 'University students 18+ with GitHub Student Developer Pack',
    requiredSkills: ['Git', 'Community', 'Documentation'],
    locationOrFormat: 'Remote · Community Leadership',
    description:
      'Technical community leadership training covering public speaking, workshop facilitation, and developer advocacy on campus.',
    externalUrl: 'https://education.github.com/experts',
    isSampleData: true,
    status: 'Not Saved',
  },
  {
    id: 'opp-kaggle-comp',
    title: 'Kaggle Featured & Playground ML Competitions',
    organizer: 'Kaggle',
    category: 'Competition',
    deadline: 'Sample Cycle · Rolling Benchmarks',
    eligibility: 'Open to all data science & ML learners',
    requiredSkills: ['Python', 'SQL', 'Machine Learning', 'Data Analysis'],
    locationOrFormat: 'Online',
    description:
      'Hands-on predictive modeling and LLM evaluation competitions with public notebooks, datasets, and peer discussions.',
    externalUrl: 'https://www.kaggle.com/competitions',
    isSampleData: true,
    status: 'Not Saved',
  },
  {
    id: 'opp-ghc-scholarship',
    title: 'Grace Hopper Celebration Student Scholarship',
    organizer: 'AnitaB.org',
    category: 'Scholarship',
    deadline: 'Sample Cycle · Late Spring Deadline',
    eligibility: 'Underrepresented students in computing & tech',
    requiredSkills: ['Computer Science', 'Leadership'],
    locationOrFormat: 'Hybrid · Conference & Career Fair',
    description:
      'Sponsored registration and travel support to attend technical keynotes, mentorship circles, and student recruiting booths.',
    externalUrl: 'https://ghc.anitab.org/',
    isSampleData: true,
    status: 'Not Saved',
  },
  {
    id: 'opp-aws-skills',
    title: 'AWS Educate Cloud Foundations Workshops',
    organizer: 'Amazon Web Services',
    category: 'Workshop',
    deadline: 'Sample Cycle · Self-Paced Labs',
    eligibility: 'Students & early-career cloud learners',
    requiredSkills: ['Cloud', 'Linux', 'Docker', 'Networking'],
    locationOrFormat: 'Online · Free Labs',
    description:
      'Guided cloud architecture labs covering serverless compute, storage, IAM security fundamentals, and deployment basics.',
    externalUrl: 'https://aws.amazon.com/education/awseducate/',
    isSampleData: true,
    status: 'Not Saved',
  },
];

export const SAMPLE_JOBS: JobListing[] = [
  {
    id: 'job-sample-swe',
    roleTitle: 'Software Engineering Intern (Full-Stack)',
    company: 'Northstar Cloud Tools (Sample Listing)',
    location: 'San Francisco, CA / Hybrid',
    roleType: 'Internship',
    eligibility: 'Rising Juniors/Seniors in CS or related technical majors',
    requiredSkills: ['TypeScript', 'React', 'Node.js', 'SQL', 'Git'],
    description:
      'Sample internship role focused on building interactive developer dashboards, REST APIs, and automated integration tests alongside senior engineers.',
    applicationWindow: 'Sample Summer Cohort',
    isSampleData: true,
    status: 'Applied',
    notes: 'Submitted portfolio link after finishing React API project.',
    reminderEnabled: true,
    updatedAt: '2026-11-28',
  },
  {
    id: 'job-sample-ai',
    roleTitle: 'Applied AI Engineering Intern',
    company: 'Veridian Labs (Sample Listing)',
    location: 'Remote (US/Global)',
    roleType: 'Internship',
    eligibility: 'Undergraduate or Master’s students with Python/API project portfolio',
    requiredSkills: ['Python', 'TypeScript', 'REST APIs', 'Prompt Engineering', 'Evaluation'],
    description:
      'Sample role working on structured LLM workflows, retrieval pipelines, and latency/quality evaluation harnesses for student productivity tools.',
    applicationWindow: 'Sample Summer Cohort',
    isSampleData: true,
    status: 'Saved',
    notes: 'Brush up on structured JSON validation and evaluation metrics before applying.',
    reminderEnabled: true,
    updatedAt: '2026-11-30',
  },
  {
    id: 'job-sample-data',
    roleTitle: 'Data & Analytics Engineering Co-op',
    company: 'CivicMetrics (Sample Listing)',
    location: 'Seattle, WA',
    roleType: 'Part-Time Co-op',
    eligibility: 'Students available 15-20 hrs/week during academic term',
    requiredSkills: ['Python', 'SQL', 'Data Visualization', 'Pandas', 'Statistics'],
    description:
      'Sample co-op opportunity cleaning public datasets, building reproducible analytics pipelines, and publishing interactive dashboards.',
    applicationWindow: 'Sample Spring/Fall Co-op',
    isSampleData: true,
    status: 'Not Tracked',
  },
  {
    id: 'job-sample-cloud',
    roleTitle: 'Junior Cloud & DevOps Associate',
    company: 'HarborScale Systems (Sample Listing)',
    location: 'Austin, TX / Hybrid',
    roleType: 'New Grad',
    eligibility: 'Final-year students or recent graduates',
    requiredSkills: ['Docker', 'Linux', 'CI/CD', 'TypeScript', 'Cloud Run'],
    description:
      'Sample entry-level role supporting container builds, observability dashboards, and automated deployment pipelines.',
    applicationWindow: 'Sample New Grad Cycle',
    isSampleData: true,
    status: 'Not Tracked',
  },
];

export const EMPTY_PERSONAL_PROFILE: StudentProfile = {
  name: '',
  college: '',
  degreeBranch: '',
  academicYear: '1st Year (Freshman)',
  graduationYear: '2029',
  preferredLocation: 'Remote / Hybrid',
  interests: [],
  skills: [],
  careerGoals: [],
  weeklyHours: 8,
  bio: '',
  targetRole: '',
};

export function createEmptyWorkspace(
  profile: StudentProfile = EMPTY_PERSONAL_PROFILE
): CareerWorkspaceState {
  const today = new Date().toISOString().slice(0, 10);
  return {
    profile,
    discoverResults: [],
    pathComparison: null,
    skillGapReport: null,
    roadmap: null,
    learningPlan: [],
    projects: [],
    opportunities: SAMPLE_OPPORTUNITIES.map((item) => ({
      ...item,
      status: 'Not Saved',
      reminderEnabled: false,
      updatedAt: undefined,
    })),
    resume: {
      headline: profile.targetRole || '',
      summary: '',
      rawText: '',
      educationLine: profile.college
        ? `${profile.degreeBranch || 'Undergraduate Studies'} · ${profile.college} (Class of ${profile.graduationYear})`
        : '',
      experienceBullets: [],
      achievements: [],
      linkedinHeadline: '',
      linkedinAbout: '',
    },
    resumeAnalysis: null,
    jobs: SAMPLE_JOBS.map((job) => ({
      ...job,
      status: 'Not Tracked',
      notes: '',
      reminderEnabled: false,
      updatedAt: undefined,
    })),
    applicationHistory: [],
    mockInterviews: [],
    activityDates: profile.name.trim() ? [today] : [],
    agentMessages: [],
  };
}

export function createDemoWorkspace(): CareerWorkspaceState {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);

  const profile: StudentProfile = {
    name: 'Maya Chen',
    college: 'Pacific Institute of Technology',
    degreeBranch: 'B.S. Computer Science',
    academicYear: '3rd Year (Junior)',
    graduationYear: '2027',
    preferredLocation: 'Remote / San Francisco',
    interests: ['Full-Stack Web', 'Applied AI', 'Developer Tools', 'Hackathons'],
    skills: ['TypeScript', 'React', 'Python', 'SQL', 'Git', 'Tailwind CSS'],
    careerGoals: ['Full-Stack AI Engineer', 'Summer Software Engineering Internship'],
    weeklyHours: 12,
    bio: 'Junior CS student building accessible developer tools and AI-assisted learning applications.',
    targetRole: 'Full-Stack AI Software Engineer Intern',
    avatarUrl: DEMO_AVATAR_URL,
  };

  return {
    profile,
    discoverResults: [],
    pathComparison: null,
    skillGapReport: null,
    roadmap: null,
    learningPlan: [],
    projects: [
      {
        id: 'proj-demo-1',
        title: 'Campus Study Group Matcher',
        problemStatement:
          'First-year STEM students struggle to find peers taking the same technical courses with matching study schedules.',
        description:
          'Full-stack web app that pairs students by course syllabus, availability blocks, and preferred learning style with shared milestone checklists.',
        expectedOutcome: 'Demonstrates full-stack TypeScript API design, state management, and responsive UI.',
        difficulty: 'Intermediate',
        techStack: ['React', 'TypeScript', 'Node.js', 'Express', 'Tailwind CSS'],
        implementationSteps: [
          { id: 's1', text: 'Design student availability & course schema', done: true },
          { id: 's2', text: 'Build matching algorithm and REST API endpoints', done: true },
          { id: 's3', text: 'Implement responsive weekly calendar grid UI', done: true },
          { id: 's4', text: 'Deploy container to Cloud Run with health checks', done: false },
        ],
        status: 'Shipped',
        repoUrl: 'https://github.com/example-student/campus-study-matcher',
        liveUrl: 'https://study-matcher-demo.example.dev',
        createdAt: '2026-10-14',
      },
      {
        id: 'proj-demo-2',
        title: 'API Latency & Schema Regression Watch',
        problemStatement:
          'Student hackathon backends often break silently when external JSON payloads change structure.',
        description:
          'Lightweight CLI and dashboard that validates REST endpoints against expected JSON schemas and measures p95 response times.',
        expectedOutcome: 'Shows automated testing, Python API tooling, and CI pipeline skills.',
        difficulty: 'Beginner',
        techStack: ['Python', 'FastAPI', 'Docker', 'GitHub Actions'],
        implementationSteps: [
          { id: 's2-1', text: 'Create CLI runner for endpoint health checks', done: true },
          { id: 's2-2', text: 'Add JSON schema diff reporting', done: false },
          { id: 's2-3', text: 'Package as GitHub Action workflow', done: false },
        ],
        status: 'In Progress',
        createdAt: '2026-11-19',
      },
    ],
    opportunities: SAMPLE_OPPORTUNITIES,
    resume: {
      headline: 'Junior CS Student · Full-Stack TypeScript, React & Applied AI',
      summary:
        'Computer Science undergraduate with hands-on experience building TypeScript/React web applications and Python APIs. Seeking a 2027 Summer Software Engineering Internship.',
      rawText: `MAYA CHEN
Pacific Institute of Technology | B.S. Computer Science (Expected May 2027)
Skills: TypeScript, React, Python, SQL, Tailwind CSS, Git, Node.js

PROJECTS
Campus Study Group Matcher — Built a full-stack student pairing app in React, TypeScript, and Express; reduced manual scheduling friction across 45 beta testers during midterms.
Hackathon Notes Summarizer — Created a Python backend service converting lecture transcripts into structured study outlines.

EXPERIENCE
Undergraduate Teaching Assistant, Intro to Data Structures (Aug 2025 – Present)
- Led weekly lab sessions for 30 students covering recursion, trees, and graph traversal.
- Reviewed 120+ student assignments and wrote automated unit test suites in Python.`,
      educationLine: 'B.S. Computer Science · Pacific Institute of Technology (Class of 2027)',
      experienceBullets: [
        'Led weekly Data Structures lab sessions for 30 undergraduates covering recursion, trees, and graph algorithms.',
        'Built Campus Study Group Matcher in React and TypeScript, supporting 45 student beta testers during midterms.',
      ],
      achievements: [
        'Top 10 Finalist — Campus Fall Hackathon (Built accessible study companion in 36 hours)',
        'Dean’s Honors List (2024–2026)',
      ],
      linkedinHeadline:
        'CS Junior @ Pacific Institute of Technology | Full-Stack TypeScript & Applied AI | Seeking Summer 2027 SWE Internships',
      linkedinAbout:
        'I am a Computer Science junior passionate about turning messy student workflows into fast, reliable software. Recently I built a full-stack study matching platform in React and TypeScript and serve as an undergraduate TA for Data Structures.',
    },
    resumeAnalysis: null,
    jobs: SAMPLE_JOBS,
    applicationHistory: [
      {
        id: 'hist-demo-1',
        itemTitle: 'Software Engineering Intern (Full-Stack)',
        kind: 'Job',
        status: 'Applied',
        timestamp: '2026-11-28',
      },
      {
        id: 'hist-demo-2',
        itemTitle: 'Google Summer of Code (GSoC)',
        kind: 'Opportunity',
        status: 'Preparing',
        timestamp: '2026-12-02',
      },
    ],
    mockInterviews: [],
    activityDates: [twoDaysAgo, yesterday, today],
    agentMessages: [
      {
        id: 'msg-welcome-demo',
        role: 'assistant',
        content:
          'Welcome to your Demo CareerOS workspace, Maya. I have access to your CS junior profile, shipped projects, skill gap reports, roadmap progress, saved opportunities, and active internship tracker. Ask me what to learn this week, how to tighten your resume, or whether you are ready to apply.',
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

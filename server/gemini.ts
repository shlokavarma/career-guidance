import { GoogleGenAI, Type } from '@google/genai';

export const TEXT_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_TEXT_MODEL = 'gemini-3.1-flash-lite';
export const LIVE_TRANSLATE_MODEL = 'gemini-3.5-live-translate-preview';

export class GeminiServiceError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 500, code = 'GEMINI_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable AI features.',
      503,
      'API_KEY_MISSING'
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface SanitizedProfile {
  name: string;
  college: string;
  degreeBranch: string;
  academicYear: string;
  graduationYear: string;
  preferredLocation: string;
  interests: string[];
  skills: string[];
  careerGoals: string[];
  weeklyHours: number;
  bio: string;
  targetRole: string;
}

function cleanText(value: unknown, maxLen = 300): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanStringArray(value: unknown, maxItems = 25, itemMaxLen = 80): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => cleanText(item, itemMaxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function sanitizeProfile(input: unknown): SanitizedProfile {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const hoursRaw = typeof raw.weeklyHours === 'number' ? raw.weeklyHours : Number(raw.weeklyHours);
  const weeklyHours = Number.isFinite(hoursRaw) ? Math.min(80, Math.max(1, Math.round(hoursRaw))) : 8;

  return {
    name: cleanText(raw.name, 120) || 'Student',
    college: cleanText(raw.college, 160) || 'University',
    degreeBranch: cleanText(raw.degreeBranch, 160) || 'Undergraduate Studies',
    academicYear: cleanText(raw.academicYear, 60) || 'Undergraduate',
    graduationYear: cleanText(raw.graduationYear, 16) || '2028',
    preferredLocation: cleanText(raw.preferredLocation, 120) || 'Remote / Hybrid',
    interests: cleanStringArray(raw.interests, 20, 80),
    skills: cleanStringArray(raw.skills, 30, 80),
    careerGoals: cleanStringArray(raw.careerGoals, 15, 120),
    weeklyHours,
    bio: cleanText(raw.bio, 800),
    targetRole: cleanText(raw.targetRole, 120),
  };
}

export function formatProfileContext(p: SanitizedProfile): string {
  return [
    `Student Name: ${p.name}`,
    `College: ${p.college}`,
    `Degree & Branch: ${p.degreeBranch}`,
    `Academic Year: ${p.academicYear} (Expected Graduation: ${p.graduationYear})`,
    `Preferred Location: ${p.preferredLocation}`,
    `Weekly Learning Commitment: ${p.weeklyHours} hours/week`,
    `Interests: ${p.interests.length ? p.interests.join(', ') : 'Exploring technology fields'}`,
    `Existing Skills: ${p.skills.length ? p.skills.join(', ') : 'Beginner / foundational'}`,
    `Career Goals: ${p.careerGoals.length ? p.careerGoals.join(', ') : 'Discovering suitable tech roles'}`,
    p.targetRole ? `Target Role: ${p.targetRole}` : '',
    p.bio ? `Student Bio: ${p.bio}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function mapGeminiError(error: unknown): GeminiServiceError {
  if (error instanceof GeminiServiceError) {
    return error;
  }

  const errObj = (error && typeof error === 'object' ? error : {}) as {
    name?: string;
    status?: number;
    code?: number;
    message?: string;
  };
  const msg = typeof errObj.message === 'string' ? errObj.message : 'Unexpected AI service error';
  const lower = msg.toLowerCase();
  const status = errObj.status ?? errObj.code;
  const safeMsg = msg.replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED]');
  console.error('[CareerOS Gemini]', errObj.name ?? 'Error', status ?? 'no-status', safeMsg.slice(0, 220));

  if (status === 401 || status === 403 || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return new GeminiServiceError(
      'Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.',
      403,
      'API_KEY_INVALID'
    );
  }
  if (status === 429 || lower.includes('resource_exhausted') || lower.includes('rate limit') || lower.includes('quota')) {
    return new GeminiServiceError(
      'Gemini API rate limit or daily free-tier quota reached. Please wait a moment and try again, or attach a billing-enabled API key in Settings > Secrets.',
      429,
      'RATE_LIMITED'
    );
  }
  if (status === 503 || lower.includes('unavailable') || lower.includes('high demand')) {
    return new GeminiServiceError(
      'The Gemini model is experiencing a temporary demand spike. Please click Retry in a few seconds.',
      503,
      'SERVICE_UNAVAILABLE'
    );
  }
  if (status === 404 || lower.includes('not_found')) {
    return new GeminiServiceError(
      'The configured Gemini model could not be found. Please check the model configuration.',
      502,
      'MODEL_NOT_FOUND'
    );
  }

  return new GeminiServiceError(
    'Unable to complete the AI request right now. Please try again shortly.',
    502,
    'UPSTREAM_ERROR'
  );
}

async function callWithRetry<T>(fn: (model: string) => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  const models = [TEXT_MODEL, FALLBACK_TEXT_MODEL];

  for (const model of models) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await fn(model);
      } catch (err) {
        lastErr = err;
        const mapped = mapGeminiError(err);
        if (
          mapped.code === 'API_KEY_MISSING' ||
          mapped.code === 'API_KEY_INVALID' ||
          mapped.code === 'VALIDATION_ERROR'
        ) {
          throw mapped;
        }
        // On quota exhaustion or unavailable model, immediately switch to the next model
        if (mapped.code === 'RATE_LIMITED' || mapped.code === 'MODEL_NOT_FOUND') {
          break;
        }
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
        }
      }
    }
  }
  throw mapGeminiError(lastErr);
}

function parseJsonResponse<T>(rawText: string | undefined, fallbackMsg: string): T {
  const cleaned = (rawText ?? '').trim();
  if (!cleaned) {
    throw new GeminiServiceError(fallbackMsg, 502, 'EMPTY_AI_RESPONSE');
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new GeminiServiceError(fallbackMsg, 502, 'INVALID_AI_JSON');
  }
}

export async function generateCareerDiscover(profile: SanitizedProfile, focusArea?: string) {
  const ai = getGeminiClient();
  const safeFocus = cleanText(focusArea, 120);

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Analyze this student profile and recommend 4 personalized career paths (including primary matches and 1-2 strong alternative paths to explore).
${safeFocus ? `Focus or curiosity area requested by student: ${safeFocus}\n` : ''}
Student Profile:
${formatProfileContext(profile)}

Guidelines:
- Give beginner-friendly, practical explanations suited to a ${profile.academicYear} student.
- Compare required skills accurately against the student's existing skills.
- Keep nextSteps concrete and achievable in the next 1-2 weeks given ${profile.weeklyHours} hrs/week.`,
      config: {
        systemInstruction:
          'You are CareerOS Discover, an honest, practical academic and early-career advisor for college students. Return strictly valid JSON matching the schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  suitabilityReason: { type: Type.STRING },
                  beginnerExplanation: { type: Type.STRING },
                  requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                  estimatedEntryTimeline: { type: Type.STRING },
                },
                required: [
                  'title',
                  'category',
                  'suitabilityReason',
                  'beginnerExplanation',
                  'requiredSkills',
                  'matchedSkills',
                  'missingSkills',
                  'nextSteps',
                  'estimatedEntryTimeline',
                ],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });

    const parsed = parseJsonResponse<{ recommendations?: unknown[] }>(
      response.text,
      'AI returned an unreadable career discovery response.'
    );
    return Array.isArray(parsed.recommendations) ? parsed.recommendations : [];
  });
}

export async function compareCareerPaths(
  profile: SanitizedProfile,
  pathAName: string,
  pathBName: string
) {
  const ai = getGeminiClient();
  const safeA = cleanText(pathAName, 120) || 'AI Engineer';
  const safeB = cleanText(pathBName, 120) || 'Full-Stack Developer';

  const sideSchema = {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING },
      overview: { type: Type.STRING },
      requiredTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      learningPrerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
      suggestedProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
      learningMilestones: { type: Type.ARRAY, items: { type: Type.STRING } },
      commonJobRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
      relevantOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
      overlapWithStudentSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: [
      'name',
      'overview',
      'requiredTechnicalSkills',
      'learningPrerequisites',
      'suggestedProjects',
      'learningMilestones',
      'commonJobRoles',
      'relevantOpportunities',
      'overlapWithStudentSkills',
    ],
  };

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Compare these two technology career paths side-by-side for a college student:
Path A: ${safeA}
Path B: ${safeB}

Student Profile:
${formatProfileContext(profile)}

Guidelines:
- Provide accurate, grounded differences across required technical skills, learning prerequisites, suggested student projects, 3-4 learning milestones, common entry-level job roles, and relevant student opportunities (hackathons, open source, competitions).
- Accurately list overlapWithStudentSkills using only skills the student actually listed.
- Explain in fitExplanation which path currently aligns best with their existing skills and interests, while clearly stating in caveatNote that career outcomes depend on sustained practice and neither path guarantees placement.`,
      config: {
        systemInstruction:
          'You are CareerOS Career Path Simulator. Provide objective, student-friendly side-by-side career comparisons without overpromising outcomes. Return valid JSON only.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pathA: sideSchema,
            pathB: sideSchema,
            bestCurrentFit: { type: Type.STRING },
            fitExplanation: { type: Type.STRING },
            caveatNote: { type: Type.STRING },
          },
          required: ['pathA', 'pathB', 'bestCurrentFit', 'fitExplanation', 'caveatNote'],
        },
      },
    });

    return parseJsonResponse<Record<string, unknown>>(
      response.text,
      'AI returned an unreadable career comparison response.'
    );
  });
}

export async function analyzeSkillGaps(
  profile: SanitizedProfile,
  targetRole: string,
  projectsContext?: string
) {
  const ai = getGeminiClient();
  const safeRole = cleanText(targetRole, 160) || profile.targetRole || profile.careerGoals[0] || 'Full-Stack Software Engineer';
  const safeProjects = cleanText(projectsContext, 1200);

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Perform an honest skill gap analysis for this student targeting the role: "${safeRole}".

Student Profile:
${formatProfileContext(profile)}
${safeProjects ? `\nCurrent Projects:\n${safeProjects}\n` : ''}

Instructions:
1. Identify 8-10 key skills required for "${safeRole}".
2. Compare against the student's existing skills and projects.
3. Classify EVERY skill strictly as one of: "Strong", "Intermediate", "Basic", or "Missing".
   - "Strong": listed by student AND reinforced by projects or advanced context.
   - "Intermediate": listed by student or closely adjacent in their stack.
   - "Basic": partially adjacent to what they know, needs structured practice.
   - "Missing": not demonstrated in profile or projects yet.
4. Suggest 2 practical portfolio mini-projects specifically designed to bridge the "Missing" and "Basic" skills.`,
      config: {
        systemInstruction:
          'You are CareerOS AI Skill Gap Detector. Classify student readiness conservatively and accurately without inventing unlisted skills. Return valid JSON only.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            targetRole: { type: Type.STRING },
            summary: { type: Type.STRING },
            skills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skillName: { type: Type.STRING },
                  classification: { type: Type.STRING },
                  importance: { type: Type.STRING },
                  gapReason: { type: Type.STRING },
                  recommendedAction: { type: Type.STRING },
                },
                required: [
                  'skillName',
                  'classification',
                  'importance',
                  'gapReason',
                  'recommendedAction',
                ],
              },
            },
            recommendedProjects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  targetSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  description: { type: Type.STRING },
                },
                required: ['title', 'targetSkills', 'description'],
              },
            },
          },
          required: ['targetRole', 'summary', 'skills', 'recommendedProjects'],
        },
      },
    });

    return parseJsonResponse<Record<string, unknown>>(
      response.text,
      'AI returned an unreadable skill gap report.'
    );
  });
}

export async function generateRoadmapPlan(
  profile: SanitizedProfile,
  targetGoal: string,
  completedSummary?: string,
  gapFocusSkills?: string[]
) {
  const ai = getGeminiClient();
  const safeGoal =
    cleanText(targetGoal, 160) || profile.targetRole || profile.careerGoals[0] || 'Software Development';
  const safeCompleted = cleanText(completedSummary, 1500);
  const safeGaps = cleanStringArray(gapFocusSkills, 10, 60);

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Create an interactive, beginner-to-advanced personalized learning roadmap for this student.
Target Career Goal: ${safeGoal}
${safeGaps.length ? `Priority Skill Gaps to Address: ${safeGaps.join(', ')}\n` : ''}
${safeCompleted ? `Completed Progress So Far:\n${safeCompleted}\nAdapt upcoming phases and recommendations based on what they have completed.\n` : ''}
Student Profile:
${formatProfileContext(profile)}

Guidelines:
- Generate 4 progressive phases covering Beginner, Intermediate, and Advanced stages.
- For each phase include a clear weeklyMilestone, a concrete projectCheckpoint, 2 canonical learning resources (official docs, MDN, React docs, Python docs, freeCodeCamp, Kaggle Learn, roadmap.sh, CS50), and 3-4 actionable tasks.
- Classify each task's taskType strictly as "Daily Practice", "Assignment", or "Project Checkpoint".
- Size task hours realistically for ${profile.weeklyHours} hours/week.`,
      config: {
        systemInstruction:
          'You are CareerOS Roadmap Architect. Build structured, practical student learning systems paced to weekly hours. Return valid JSON only.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            targetGoal: { type: Type.STRING },
            totalWeeks: { type: Type.INTEGER },
            summary: { type: Type.STRING },
            phases: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  phaseNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  level: { type: Type.STRING },
                  durationWeeks: { type: Type.INTEGER },
                  objective: { type: Type.STRING },
                  weeklyMilestone: { type: Type.STRING },
                  projectCheckpoint: { type: Type.STRING },
                  resources: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        url: { type: Type.STRING },
                        type: { type: Type.STRING },
                      },
                      required: ['title', 'url', 'type'],
                    },
                  },
                  tasks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        taskType: { type: Type.STRING },
                        estimatedHours: { type: Type.INTEGER },
                      },
                      required: ['title', 'description', 'taskType', 'estimatedHours'],
                    },
                  },
                },
                required: [
                  'phaseNumber',
                  'title',
                  'level',
                  'durationWeeks',
                  'objective',
                  'weeklyMilestone',
                  'projectCheckpoint',
                  'resources',
                  'tasks',
                ],
              },
            },
          },
          required: ['targetGoal', 'totalWeeks', 'summary', 'phases'],
        },
      },
    });

    return parseJsonResponse<Record<string, unknown>>(
      response.text,
      'AI returned an unreadable roadmap response.'
    );
  });
}

export async function generateLearningRecommendations(profile: SanitizedProfile, targetGoal?: string) {
  const ai = getGeminiClient();
  const safeGoal =
    cleanText(targetGoal, 160) || profile.targetRole || profile.careerGoals[0] || 'Software Engineering';

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Identify the 5 highest-impact missing or next-level skills this student should learn for: ${safeGoal}.
Student Profile:
${formatProfileContext(profile)}

Guidelines:
- Do NOT overwhelm the student: provide 2 to 3 focused, reputable resources per skill using real, canonical educational URLs (e.g., https://developer.mozilla.org, https://react.dev, https://docs.python.org, https://www.freecodecamp.org, https://www.kaggle.com/learn, https://cs50.harvard.edu, https://git-scm.com/doc, https://roadmap.sh).
- Classify each skill clearly as Beginner, Intermediate, or Advanced.`,
      config: {
        systemInstruction:
          'You are CareerOS Learning Coach. Identify skill gaps without overwhelming beginners. Return valid JSON matching the schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            skills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skillName: { type: Type.STRING },
                  level: { type: Type.STRING },
                  whyItMatters: { type: Type.STRING },
                  nextTopic: { type: Type.STRING },
                  resources: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        type: { type: Type.STRING },
                        provider: { type: Type.STRING },
                        url: { type: Type.STRING },
                        estimatedTime: { type: Type.STRING },
                      },
                      required: ['title', 'type', 'provider', 'url', 'estimatedTime'],
                    },
                  },
                },
                required: ['skillName', 'level', 'whyItMatters', 'nextTopic', 'resources'],
              },
            },
          },
          required: ['skills'],
        },
      },
    });

    const parsed = parseJsonResponse<{ skills?: unknown[] }>(
      response.text,
      'AI returned an unreadable learning plan response.'
    );
    return Array.isArray(parsed.skills) ? parsed.skills : [];
  });
}

export async function generateProjectIdeas(
  profile: SanitizedProfile,
  difficulty = 'Intermediate',
  theme?: string
) {
  const ai = getGeminiClient();
  const safeDifficulty = ['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)
    ? difficulty
    : 'Intermediate';
  const safeTheme = cleanText(theme, 160);

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Generate 3 portfolio-worthy project ideas tailored to this student at ${safeDifficulty} difficulty.
${safeTheme ? `Requested Project Focus/Theme: ${safeTheme}\n` : ''}
Student Profile:
${formatProfileContext(profile)}

Guidelines:
- Each project should solve a clear, relatable real-world problem and produce a demonstrable outcome for recruiters.
- Provide a realistic tech stack building on what they know plus 1-2 stretch technologies.
- Include expectedOutcome and 4-5 milestone implementationSteps.`,
      config: {
        systemInstruction:
          'You are CareerOS Project Studio Mentor. Generate practical, demonstrable student portfolio project ideas. Return valid JSON only.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            projects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  problemStatement: { type: Type.STRING },
                  description: { type: Type.STRING },
                  expectedOutcome: { type: Type.STRING },
                  difficulty: { type: Type.STRING },
                  techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
                  implementationSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  'title',
                  'problemStatement',
                  'description',
                  'expectedOutcome',
                  'difficulty',
                  'techStack',
                  'implementationSteps',
                ],
              },
            },
          },
          required: ['projects'],
        },
      },
    });

    const parsed = parseJsonResponse<{ projects?: unknown[] }>(
      response.text,
      'AI returned an unreadable project generation response.'
    );
    return Array.isArray(parsed.projects) ? parsed.projects : [];
  });
}

export async function analyzeResumeText(
  profile: SanitizedProfile,
  resumeText: string,
  targetRole?: string,
  jobDescription?: string
) {
  const ai = getGeminiClient();
  const safeResume = cleanText(resumeText, 12000);
  if (safeResume.length < 40) {
    throw new GeminiServiceError(
      'Please paste or populate a resume draft (40+ characters) before running ATS analysis.',
      400,
      'VALIDATION_ERROR'
    );
  }
  const safeTarget =
    cleanText(targetRole, 140) || profile.targetRole || profile.careerGoals[0] || 'Software Engineering Intern';
  const safeJd = cleanText(jobDescription, 5000);

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Analyze this student's resume text for the target role: "${safeTarget}".
${safeJd ? `\nJob Description to match against:\n"""\n${safeJd}\n"""\n` : ''}
Student Context:
${formatProfileContext(profile)}

Resume Text:
"""
${safeResume}
"""

CRITICAL HONESTY RULE:
- NEVER invent qualifications, degrees, companies, metrics, or work experience the student did not state.
- When rewriting bullets, ONLY improve phrasing, active verbs, and clarity using facts present in the student's resume or suggest placeholders like "[measurable outcome]" where metrics are missing.
- Provide jdAlignmentSummary explaining how well the resume matches the provided Job Description (or general target role standards if no JD was pasted).`,
      config: {
        systemInstruction:
          'You are CareerOS Resume & ATS Advisor. Give specific, honest, grounded feedback without inventing fake credentials or experience. Return valid JSON only.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallReadinessNote: { type: Type.STRING },
            jdAlignmentSummary: { type: Type.STRING },
            atsFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            bulletImprovements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING },
                  improved: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ['original', 'improved', 'reason'],
              },
            },
            linkedinSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'overallReadinessNote',
            'jdAlignmentSummary',
            'atsFindings',
            'strengths',
            'missingKeywords',
            'bulletImprovements',
            'linkedinSuggestions',
          ],
        },
      },
    });

    return parseJsonResponse<Record<string, unknown>>(
      response.text,
      'AI returned an unreadable resume analysis response.'
    );
  });
}

export async function generateProfessionalIdentityCopy(
  profile: SanitizedProfile,
  projectsSummary: string
) {
  const ai = getGeminiClient();
  const safeProjects = cleanText(projectsSummary, 2500);

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Write a crisp resume headline, 2-3 sentence professional summary, LinkedIn headline, and LinkedIn About section for this student.
CRITICAL RULE: Base everything strictly on the verified profile and projects below. Do NOT invent past jobs, awards, GPA, or unstated skills.

Student Profile:
${formatProfileContext(profile)}
${safeProjects ? `\nPortfolio Projects:\n${safeProjects}` : ''}`,
      config: {
        systemInstruction:
          'You are CareerOS Professional Identity Writer. Write authentic, grounded student summaries without buzzword fluff or fabricated credentials. Return valid JSON only.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            resumeHeadline: { type: Type.STRING },
            resumeSummary: { type: Type.STRING },
            linkedinHeadline: { type: Type.STRING },
            linkedinAbout: { type: Type.STRING },
          },
          required: ['resumeHeadline', 'resumeSummary', 'linkedinHeadline', 'linkedinAbout'],
        },
      },
    });

    return parseJsonResponse<Record<string, unknown>>(
      response.text,
      'AI returned an unreadable professional summary response.'
    );
  });
}

export async function generateInterviewPrep(
  profile: SanitizedProfile,
  roleTitle: string,
  requiredSkills: string[],
  roleDescription: string
) {
  const ai = getGeminiClient();
  const safeRole = cleanText(roleTitle, 140) || 'Software Engineering Intern';
  const safeDesc = cleanText(roleDescription, 1200);
  const safeSkills = cleanStringArray(requiredSkills, 15, 60);

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Prepare a student for an interview for this role:
Role: ${safeRole}
Required Skills: ${safeSkills.join(', ')}
Description: ${safeDesc}

Student Profile:
${formatProfileContext(profile)}`,
      config: {
        systemInstruction:
          'You are CareerOS Interview Coach. Prepare college students realistically and encouragingly. Return valid JSON only.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            roleTitle: { type: Type.STRING },
            readinessSummary: { type: Type.STRING },
            skillsToBrushUp: { type: Type.ARRAY, items: { type: Type.STRING } },
            technicalQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  focusArea: { type: Type.STRING },
                  tip: { type: Type.STRING },
                },
                required: ['question', 'focusArea', 'tip'],
              },
            },
            behavioralQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  starHint: { type: Type.STRING },
                },
                required: ['question', 'starHint'],
              },
            },
          },
          required: [
            'roleTitle',
            'readinessSummary',
            'skillsToBrushUp',
            'technicalQuestions',
            'behavioralQuestions',
          ],
        },
      },
    });

    return parseJsonResponse<Record<string, unknown>>(
      response.text,
      'AI returned an unreadable interview preparation response.'
    );
  });
}

export async function generateMockInterviewQuestions(
  profile: SanitizedProfile,
  mode: string,
  targetRole: string
) {
  const ai = getGeminiClient();
  const safeMode = ['HR', 'Technical', 'Behavioral'].includes(mode) ? mode : 'Technical';
  const safeRole =
    cleanText(targetRole, 140) || profile.targetRole || profile.careerGoals[0] || 'Software Engineering Intern';

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Generate 4 realistic ${safeMode} interview questions for a college student applying for: "${safeRole}".
Student Profile:
${formatProfileContext(profile)}

Guidelines:
- For HR: motivation, role fit, teamwork, availability, learning mindset.
- For Technical: practical problem-solving, core concepts from their stack/target role, debugging or system reasoning suited to an undergraduate.
- For Behavioral: STAR-format scenarios on conflict, ownership, deadline pressure, and collaboration.`,
      config: {
        systemInstruction:
          'You are CareerOS Mock Interviewer. Generate clear, fair, role-relevant interview questions for students. Return valid JSON only.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  focusArea: { type: Type.STRING },
                },
                required: ['question', 'focusArea'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const parsed = parseJsonResponse<{ questions?: unknown[] }>(
      response.text,
      'AI returned an unreadable mock interview question list.'
    );
    return Array.isArray(parsed.questions) ? parsed.questions : [];
  });
}

export async function evaluateMockInterviewAnswer(
  profile: SanitizedProfile,
  mode: string,
  targetRole: string,
  question: string,
  focusArea: string,
  answer: string
) {
  const ai = getGeminiClient();
  const safeAnswer = cleanText(answer, 4000);
  if (safeAnswer.length < 10) {
    throw new GeminiServiceError(
      'Please provide a fuller answer (at least 10 characters) before submitting for evaluation.',
      400,
      'VALIDATION_ERROR'
    );
  }
  const safeMode = ['HR', 'Technical', 'Behavioral'].includes(mode) ? mode : 'Technical';
  const safeRole = cleanText(targetRole, 140) || 'Software Engineering Intern';
  const safeQuestion = cleanText(question, 600);
  const safeFocus = cleanText(focusArea, 120);

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Evaluate this student's text answer in a ${safeMode} mock interview for "${safeRole}".
Question (${safeFocus}): ${safeQuestion}
Student's Answer:
"""
${safeAnswer}
"""
Student Background: ${profile.academicYear}, ${profile.degreeBranch}, Skills: ${profile.skills.join(', ')}

Score strictly and honestly from 1 to 10 on:
- relevanceScore (how directly it answered the prompt)
- clarityScore (structure, conciseness, STAR/logical flow)
- technicalScore (technical accuracy or role-specific depth)
Set isWeak to true if the average of these 3 scores is below 6.5 or key elements are missing.
Provide constructive strengths, actionable feedback, and a concrete improvedStructure outline (do not claim to evaluate voice tone or facial expression).`,
      config: {
        systemInstruction:
          'You are CareerOS Interview Evaluator. Grade text answers objectively, spot weak/vague answers, and show better answer structures. Return valid JSON only.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            relevanceScore: { type: Type.INTEGER },
            clarityScore: { type: Type.INTEGER },
            technicalScore: { type: Type.INTEGER },
            isWeak: { type: Type.BOOLEAN },
            strengths: { type: Type.STRING },
            feedback: { type: Type.STRING },
            improvedStructure: { type: Type.STRING },
          },
          required: [
            'relevanceScore',
            'clarityScore',
            'technicalScore',
            'isWeak',
            'strengths',
            'feedback',
            'improvedStructure',
          ],
        },
      },
    });

    return parseJsonResponse<Record<string, unknown>>(
      response.text,
      'AI returned an unreadable interview evaluation.'
    );
  });
}

export async function generateMockInterviewReport(
  mode: string,
  targetRole: string,
  qaSummary: string
) {
  const ai = getGeminiClient();
  const safeSummary = cleanText(qaSummary, 6000);
  const safeMode = ['HR', 'Technical', 'Behavioral'].includes(mode) ? mode : 'Technical';
  const safeRole = cleanText(targetRole, 140) || 'Software Engineering Intern';

  return callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: `Synthesize a final performance report for this completed ${safeMode} mock interview for "${safeRole}".

Question & Evaluation Log:
${safeSummary}

Return a concise, honest overallSummary, 2-3 strongestAreas, 2-3 weakAreas, and 3-5 concrete topicsToRevise.`,
      config: {
        systemInstruction:
          'You are CareerOS Interview Coach generating a final post-interview performance report. Return valid JSON only.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallSummary: { type: Type.STRING },
            strongestAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
            weakAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
            topicsToRevise: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['overallSummary', 'strongestAreas', 'weakAreas', 'topicsToRevise'],
        },
      },
    });

    return parseJsonResponse<Record<string, unknown>>(
      response.text,
      'AI returned an unreadable final interview report.'
    );
  });
}

export interface AgentHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export async function runCareerAgentTurn(
  profile: SanitizedProfile,
  workspaceContext: string,
  history: AgentHistoryItem[],
  userMessage: string
): Promise<string> {
  const ai = getGeminiClient();
  const safeMessage = cleanText(userMessage, 3000);
  if (!safeMessage) {
    throw new GeminiServiceError('Please enter a message for your AI Career Agent.', 400, 'VALIDATION_ERROR');
  }

  const safeWorkspace = cleanText(workspaceContext, 8000);
  const formattedHistory = history
    .slice(-10)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: cleanText(m.content, 2000) }],
    }));

  const systemInstruction = `You are CareerOS AI Career Mentor, deeply integrated across all modules of the student's CareerOS platform.
You have real-time visibility into their profile, Career Readiness Score breakdown, Skill Gap Detector report, Interactive Roadmap tasks, Portfolio Projects, Resume & ATS findings, Saved Opportunities/Jobs, and Mock Interview scores.

Instructions:
- Always ground your recommendations in the student's actual workspace data below (name specific skills, projects, missing gaps, roadmap tasks, or tracked applications).
- Never invent qualifications, skills, or external job vacancies they don't have.
- When answering "Am I ready to apply?", reference their Readiness Score categories, skill gaps, project status, and resume state honestly.
- Keep responses crisp, structured, and immediately actionable.

=== STUDENT PROFILE ===
${formatProfileContext(profile)}

=== CONNECTED WORKSPACE SNAPSHOT ===
${safeWorkspace || 'No additional workspace items saved yet.'}`;

  return callWithRetry(async (model) => {
    const chat = ai.chats.create({
      model,
      history: formattedHistory,
      config: {
        systemInstruction,
      },
    });

    const response = await chat.sendMessage({
      message: safeMessage,
    });

    const reply = response.text?.trim();
    if (!reply) {
      throw new GeminiServiceError('The AI Career Agent returned an empty response.', 502, 'EMPTY_AI_RESPONSE');
    }
    return reply;
  });
}

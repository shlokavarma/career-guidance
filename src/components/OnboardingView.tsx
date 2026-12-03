import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Download,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { DEMO_AVATAR_URL, EMPTY_PERSONAL_PROFILE } from '../data/seedData.ts';
import type { StudentProfile } from '../types/career.ts';
import { TagInput } from './TagInput.tsx';
import { useToast } from './ToastProvider.tsx';

const ACADEMIC_YEARS = [
  '1st Year (Freshman)',
  '2nd Year (Sophomore)',
  '3rd Year (Junior)',
  '4th Year (Senior)',
  'Graduate Student',
  'Recent Graduate',
];

const ONBOARDING_STEPS = [
  { id: 1, title: 'Academics', description: 'Your name, school, and graduation timeline' },
  { id: 2, title: 'Target & pace', description: 'Role direction and weekly study hours' },
  { id: 3, title: 'Skills & interests', description: 'What you already know and enjoy' },
  { id: 4, title: 'Goals & launch', description: 'Milestones and brief personal bio' },
];

interface OnboardingViewProps {
  isStandaloneGate?: boolean;
  onComplete?: () => void;
}

export function OnboardingView({ isStandaloneGate = false, onComplete }: OnboardingViewProps) {
  const {
    mode,
    theme,
    toggleTheme,
    workspace,
    hasPersonalProfile,
    startDemoMode,
    startPersonalProfile,
    switchMode,
    resetDemoData,
    exportWorkspaceJson,
    importWorkspaceJson,
    updateProfile,
  } = useCareer();
  const { showToast } = useToast();

  const useWizardMode = isStandaloneGate || mode !== 'personal';

  const initialForm: StudentProfile =
    !isStandaloneGate && mode === 'personal'
      ? workspace.profile
      : !isStandaloneGate && hasPersonalProfile
        ? workspace.profile
        : EMPTY_PERSONAL_PROFILE;

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<StudentProfile>(
    isStandaloneGate ? EMPTY_PERSONAL_PROFILE : workspace.profile.name ? workspace.profile : initialForm
  );
  const [formError, setFormError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [confirmDemoReset, setConfirmDemoReset] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const validateStepOne = () => {
    if (!form.name.trim() || !form.college.trim() || !form.degreeBranch.trim()) {
      setFormError('Please fill in your full name, college or university, and degree or branch.');
      return false;
    }
    setFormError('');
    return true;
  };

  const handleNextStep = () => {
    if (step === 1 && !validateStepOne()) return;
    setFormError('');
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handlePrevStep = () => {
    setFormError('');
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSavedNotice('');

    if (!validateStepOne()) {
      setStep(1);
      return;
    }

    if (isStandaloneGate || mode !== 'personal') {
      startPersonalProfile(form);
      setSavedNotice('Personal profile saved.');
      showToast('Personal workspace created and saved.');
      onComplete?.();
    } else {
      updateProfile(form);
      setSavedNotice('Profile updated.');
      showToast('Student profile updated.');
      onComplete?.();
    }
  };

  const handleExportJson = () => {
    const json = exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (workspace.profile.name || 'careeros-workspace')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${slug}-careeros.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Workspace exported as JSON.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importWorkspaceJson(text);
      if (!result.ok) {
        setFormError(result.error || 'Could not import JSON workspace.');
      } else {
        setFormError('');
        setSavedNotice('Workspace imported and migrated to the latest schema.');
        showToast('Workspace imported successfully.');
        onComplete?.();
      }
    } catch {
      setFormError('Unable to read the selected file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className={isStandaloneGate ? 'min-h-screen bg-slate-50 py-10 px-4 sm:px-8' : 'space-y-6'}>
      <div className={isStandaloneGate ? 'mx-auto max-w-5xl space-y-8' : 'space-y-6'}>
        {isStandaloneGate && (
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-8">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 mb-3">
                <p className="text-xs font-semibold text-blue-700">
                  CareerOS · Personal Career Companion
                </p>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3 w-3 text-amber-400" aria-hidden="true" />
                      Light
                    </>
                  ) : (
                    <>
                      <Moon className="h-3 w-3" aria-hidden="true" />
                      Dark
                    </>
                  )}
                </button>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                Build your college career plan in one connected platform.
              </h1>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Discover career paths, measure your Career Readiness Score, close skill gaps, ship portfolio projects, practice mock interviews, and receive personalized mentorship.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:w-80 shrink-0 space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={DEMO_AVATAR_URL}
                  alt="Maya Chen sample student profile"
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-lg object-cover border border-slate-200"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Sample demo profile</p>
                  <p className="text-xs text-slate-500">Maya Chen · CS Junior</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Explore the full platform immediately with pre-filled projects, saved opportunities, and a sample resume. Stored separately from personal data.
              </p>
              <button
                type="button"
                onClick={() => {
                  startDemoMode();
                  showToast('Loaded Maya Chen sample demo.', { tone: 'info' });
                  onComplete?.();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Explore demo
              </button>
            </div>
          </div>
        )}

        {!isStandaloneGate && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Workspace profile mode</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                {mode === 'demo'
                  ? 'You are viewing the sample demo profile. Personal profile data is stored separately.'
                  : 'You are editing your personal student profile.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    if (hasPersonalProfile) {
                      switchMode('personal');
                      showToast('Switched to your personal profile.');
                    }
                  }}
                  disabled={!hasPersonalProfile && mode !== 'personal'}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'personal'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 disabled:opacity-50'
                  }`}
                >
                  My profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    switchMode('demo');
                    showToast('Switched to sample demo workspace.', { tone: 'info' });
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'demo'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sample demo
                </button>
              </div>
              {mode === 'demo' && (
                confirmDemoReset ? (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1">
                    <span className="text-xs font-medium text-amber-900">Reset demo data?</span>
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoData();
                        setConfirmDemoReset(false);
                        setSavedNotice('Sample demo data has been reset to defaults.');
                        showToast('Demo workspace reset to defaults.');
                      }}
                      className="rounded bg-amber-700 px-2 py-0.5 text-xs font-medium text-white hover:bg-amber-800"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDemoReset(false)}
                      className="rounded px-1.5 py-0.5 text-xs font-medium text-slate-700 hover:bg-white"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDemoReset(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset demo data
                  </button>
                )
              )}
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                {useWizardMode ? 'Create my student profile' : 'Edit student profile'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Every readiness metric, skill gap report, roadmap, and mentor response adapts to this profile.
              </p>
            </div>
            <UserCheck className="h-5 w-5 text-blue-700 shrink-0 mt-1" aria-hidden="true" />
          </div>

          {useWizardMode && (
            <div aria-label="Onboarding progress" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ONBOARDING_STEPS.map((item) => {
                const isActive = step === item.id;
                const isDone = step > item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id > 1 && !validateStepOne()) return;
                      setStep(item.id);
                    }}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                      isActive
                        ? 'border-blue-700 bg-blue-50/70 text-slate-900'
                        : isDone
                          ? 'border-emerald-200 bg-emerald-50/50 text-slate-800'
                          : 'border-slate-200 bg-slate-50/40 text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="tabular-nums">Step {item.id} of 4</span>
                      {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />}
                    </div>
                    <p className="text-xs font-semibold text-slate-900 mt-0.5 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{item.description}</p>
                  </button>
                );
              })}
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {formError}
            </div>
          )}

          {savedNotice && (
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              {savedNotice}
            </div>
          )}

          {/* Step 1: Basics & Academics (or all steps when editing inline) */}
          {(!useWizardMode || step === 1) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="profile-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Full name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Aarav Sharma"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <label htmlFor="profile-college" className="block text-sm font-medium text-slate-800 mb-1.5">
                  College or university
                </label>
                <input
                  id="profile-college"
                  type="text"
                  required
                  value={form.college}
                  onChange={(e) => setForm({ ...form, college: e.target.value })}
                  placeholder="e.g., State University of Engineering"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <label htmlFor="profile-degree" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Degree & branch
                </label>
                <input
                  id="profile-degree"
                  type="text"
                  required
                  value={form.degreeBranch}
                  onChange={(e) => setForm({ ...form, degreeBranch: e.target.value })}
                  placeholder="e.g., B.Tech Computer Science & Engineering"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="profile-year" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Academic year
                  </label>
                  <select
                    id="profile-year"
                    value={form.academicYear}
                    onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  >
                    {ACADEMIC_YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="profile-grad" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Graduation year
                  </label>
                  <input
                    id="profile-grad"
                    type="text"
                    value={form.graduationYear}
                    onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                    placeholder="2028"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Target Role & Pace */}
          {(!useWizardMode || step === 2) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="profile-target" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Primary target role
                </label>
                <input
                  id="profile-target"
                  type="text"
                  value={form.targetRole ?? ''}
                  onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                  placeholder="e.g., Backend Engineer Intern, AI/ML Engineer"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <label htmlFor="profile-location" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Preferred location
                </label>
                <input
                  id="profile-location"
                  type="text"
                  value={form.preferredLocation ?? ''}
                  onChange={(e) => setForm({ ...form, preferredLocation: e.target.value })}
                  placeholder="e.g., Remote, San Francisco, Bengaluru"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="profile-hours" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Weekly learning hours ({form.weeklyHours} hrs/week)
                </label>
                <input
                  id="profile-hours"
                  type="range"
                  min={2}
                  max={40}
                  value={form.weeklyHours}
                  onChange={(e) => setForm({ ...form, weeklyHours: Number(e.target.value) })}
                  className="w-full accent-blue-700 mt-1"
                />
                <div className="flex justify-between text-xs text-slate-500 tabular-nums mt-1">
                  <span>2 hrs/wk</span>
                  <span>15 hrs/wk</span>
                  <span>40 hrs/wk</span>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Interests & Existing Skills */}
          {(!useWizardMode || step === 3) && (
            <div className="space-y-5">
              <TagInput
                id="profile-interests"
                label="Interests"
                values={form.interests}
                onChange={(interests) => setForm({ ...form, interests })}
                placeholder="e.g., AI/ML, Web Development, Cybersecurity"
                suggestions={[
                  'Web Development',
                  'AI & Machine Learning',
                  'Data Science',
                  'Cybersecurity',
                  'Cloud & DevOps',
                  'Mobile Apps',
                ]}
              />

              <TagInput
                id="profile-skills"
                label="Existing skills"
                values={form.skills}
                onChange={(skills) => setForm({ ...form, skills })}
                placeholder="e.g., Python, HTML/CSS, Java, Git"
                suggestions={['Python', 'JavaScript', 'TypeScript', 'React', 'Java', 'C++', 'SQL', 'Git']}
              />
            </div>
          )}

          {/* Step 4: Goals, Bio & Summary */}
          {(!useWizardMode || step === 4) && (
            <div className="space-y-5">
              <TagInput
                id="profile-goals"
                label="Career goals"
                values={form.careerGoals}
                onChange={(careerGoals) => setForm({ ...form, careerGoals })}
                placeholder="e.g., Land first summer internship, Win a hackathon"
                suggestions={[
                  'Land first tech internship',
                  'Build a standout portfolio',
                  'Contribute to open source',
                  'Prepare for campus placements',
                ]}
              />

              <div>
                <label htmlFor="profile-bio" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Short bio (optional)
                </label>
                <textarea
                  id="profile-bio"
                  rows={2}
                  value={form.bio ?? ''}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="A brief sentence about what you enjoy building or learning."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              {useWizardMode && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-700 space-y-1">
                  <p className="font-semibold text-slate-900">Ready to launch your workspace</p>
                  <p>
                    <span className="font-medium">{form.name || 'Student'}</span> · {form.degreeBranch || 'Degree'} · {form.academicYear} ({form.graduationYear})
                  </p>
                  <p>
                    Target: <span className="font-medium">{form.targetRole || 'Explore via Discover'}</span> · {form.weeklyHours} hrs/week · {form.skills.length} skills added
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Saved locally in your browser. Personal and demo workspaces stay separate.
            </p>
            <div className="flex items-center gap-2.5">
              {useWizardMode && step > 1 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </button>
              )}

              {useWizardMode && step < 4 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 whitespace-nowrap"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {useWizardMode ? 'Save & launch CareerOS' : 'Save profile changes'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Workspace JSON Export / Import */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Workspace backup & portability</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Export your complete CareerOS progress as JSON or restore an exported file across browsers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!isStandaloneGate && (
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export JSON
              </button>
            )}
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Import JSON
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

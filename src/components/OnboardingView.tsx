import React, { useState } from 'react';
import { ArrowRight, Compass, RotateCcw, Sparkles, UserCheck } from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { DEMO_AVATAR_URL, EMPTY_PERSONAL_PROFILE } from '../data/seedData.ts';
import type { StudentProfile } from '../types/career.ts';
import { TagInput } from './TagInput.tsx';

const ACADEMIC_YEARS = [
  '1st Year (Freshman)',
  '2nd Year (Sophomore)',
  '3rd Year (Junior)',
  '4th Year (Senior)',
  'Graduate Student',
  'Recent Graduate',
];

interface OnboardingViewProps {
  isStandaloneGate?: boolean;
  onComplete?: () => void;
}

export function OnboardingView({ isStandaloneGate = false, onComplete }: OnboardingViewProps) {
  const {
    mode,
    workspace,
    hasPersonalProfile,
    startDemoMode,
    startPersonalProfile,
    switchMode,
    resetDemoData,
    updateProfile,
  } = useCareer();

  const initialForm: StudentProfile =
    !isStandaloneGate && mode === 'personal'
      ? workspace.profile
      : !isStandaloneGate && hasPersonalProfile
        ? workspace.profile
        : EMPTY_PERSONAL_PROFILE;

  const [form, setForm] = useState<StudentProfile>(
    isStandaloneGate ? EMPTY_PERSONAL_PROFILE : workspace.profile.name ? workspace.profile : initialForm
  );
  const [formError, setFormError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSavedNotice('');

    if (!form.name.trim() || !form.college.trim() || !form.degreeBranch.trim()) {
      setFormError('Please fill in your name, college, and degree or branch.');
      return;
    }

    if (isStandaloneGate || mode !== 'personal') {
      startPersonalProfile(form);
      setSavedNotice('Personal profile saved.');
      onComplete?.();
    } else {
      updateProfile(form);
      setSavedNotice('Profile updated.');
      onComplete?.();
    }
  };

  return (
    <div className={isStandaloneGate ? 'min-h-screen bg-slate-50 py-10 px-4 sm:px-8' : 'space-y-6'}>
      <div className={isStandaloneGate ? 'mx-auto max-w-5xl space-y-8' : 'space-y-6'}>
        {isStandaloneGate && (
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-blue-700 mb-2">
                CareerOS · Personal Career Companion
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                Build your college career plan in one connected platform.
              </h1>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Discover career paths, measure your Career Readiness Score, close skill gaps, ship portfolio projects, practice mock interviews, and receive personalized mentorship.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:w-80 shrink-0">
              <div className="flex items-center gap-3 mb-3">
                <img
                  src={DEMO_AVATAR_URL}
                  alt="Maya Chen sample student profile"
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-lg object-cover border border-slate-200"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Sample Demo Profile</p>
                  <p className="text-xs text-slate-500">Maya Chen · CS Junior</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                Explore the full platform immediately with pre-filled projects, saved opportunities, and a sample resume. Stored separately from personal data.
              </p>
              <button
                type="button"
                onClick={() => {
                  startDemoMode();
                  onComplete?.();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Explore Demo Workspace
              </button>
            </div>
          </div>
        )}

        {!isStandaloneGate && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Workspace Profile Mode</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                {mode === 'demo'
                  ? 'You are viewing the Sample Demo Profile. Personal profile data is stored separately.'
                  : 'You are editing your Personal Student Profile.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    if (hasPersonalProfile) {
                      switchMode('personal');
                    }
                  }}
                  disabled={!hasPersonalProfile && mode !== 'personal'}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'personal'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 disabled:opacity-50'
                  }`}
                >
                  My Profile
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('demo')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'demo'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sample Demo
                </button>
              </div>
              {mode === 'demo' && (
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setSavedNotice('Sample demo data has been reset to defaults.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset Demo Data
                </button>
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
                {isStandaloneGate || mode !== 'personal'
                  ? 'Create My Student Profile'
                  : 'Edit Student Profile'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Every readiness metric, skill gap report, roadmap, and mentor response adapts to this profile.
              </p>
            </div>
            <UserCheck className="h-5 w-5 text-blue-700 shrink-0 mt-1" aria-hidden="true" />
          </div>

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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="profile-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                Full Name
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
                College / University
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
                Degree & Branch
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
                  Academic Year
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
                  Graduation Year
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

            <div>
              <label htmlFor="profile-target" className="block text-sm font-medium text-slate-800 mb-1.5">
                Primary Target Role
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
                Preferred Location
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
                Weekly Learning Hours ({form.weeklyHours} hrs/week)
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
            label="Existing Skills"
            values={form.skills}
            onChange={(skills) => setForm({ ...form, skills })}
            placeholder="e.g., Python, HTML/CSS, Java, Git"
            suggestions={['Python', 'JavaScript', 'TypeScript', 'React', 'Java', 'C++', 'SQL', 'Git']}
          />

          <TagInput
            id="profile-goals"
            label="Career Goals"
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
              Short Bio (Optional)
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

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Saved locally in your browser. Personal and Demo workspaces never overwrite each other.
            </p>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {isStandaloneGate || mode !== 'personal' ? 'Save & Launch CareerOS' : 'Save Profile Changes'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

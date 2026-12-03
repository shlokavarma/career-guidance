import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  Award,
  Check,
  Copy,
  FileDown,
  FileText,
  Flame,
  Loader2,
  Printer,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import {
  requestProfessionalIdentityCopy,
  requestResumeAnalysis,
} from '../services/aiClient.ts';
import { computeAchievements } from '../utils/achievements.ts';
import { OnboardingView } from '../components/OnboardingView.tsx';
import { CardSkeleton, ErrorBanner, SampleAiBadge } from '../components/StatusAlert.tsx';
import { useToast } from '../components/ToastProvider.tsx';

type ProfileTab = 'resume' | 'achievements' | 'account';

export function IdentityPage() {
  const { workspace, updateResume, setResumeAnalysis } = useCareer();
  const { showToast } = useToast();
  const { profile, resume, resumeAnalysis, projects } = workspace;

  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const resolveInitialTab = (): ProfileTab => {
    if (location.pathname === '/identity') return 'resume';
    const t = searchParams.get('tab');
    if (t === 'achievements' || t === 'account' || t === 'resume') return t;
    return 'resume';
  };

  const [tab, setTab] = useState<ProfileTab>(resolveInitialTab);
  const [targetRole, setTargetRole] = useState(
    profile.targetRole || profile.careerGoals[0] || 'Software Engineering Intern'
  );
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [generatingCopy, setGeneratingCopy] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  useEffect(() => {
    if (location.pathname === '/identity') {
      setTab('resume');
      return;
    }
    const t = searchParams.get('tab');
    if (t === 'achievements' || t === 'account' || t === 'resume') {
      setTab(t);
    }
  }, [location.pathname, searchParams]);

  const switchTab = (next: ProfileTab) => {
    setTab(next);
    setSearchParams(next === 'resume' ? {} : { tab: next });
  };

  const handleAnalyzeResume = async () => {
    setAnalyzing(true);
    setError('');
    try {
      const result = await requestResumeAnalysis(
        profile,
        resume.rawText,
        targetRole,
        jobDescription
      );
      setResumeAnalysis(result);
      showToast('ATS and job description analysis complete.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze resume text.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateCopy = async () => {
    setGeneratingCopy(true);
    setError('');
    try {
      const copy = await requestProfessionalIdentityCopy(profile, projects);
      updateResume({
        headline: copy.resumeHeadline,
        summary: copy.resumeSummary,
        linkedinHeadline: copy.linkedinHeadline,
        linkedinAbout: copy.linkedinAbout,
      });
      showToast('Resume summary and LinkedIn copy updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate professional summaries.');
    } finally {
      setGeneratingCopy(false);
    }
  };

  const handleBuildDraftFromProfile = () => {
    const shippedOrActive = projects.slice(0, 4);
    const edu =
      resume.educationLine ||
      `${profile.degreeBranch || 'Undergraduate Studies'} | ${profile.college || 'University'} (Expected ${profile.graduationYear})`;

    const draft = [
      `${profile.name.toUpperCase() || 'STUDENT NAME'}`,
      edu,
      `Skills: ${profile.skills.join(', ') || 'Add verified skills in Profile'}`,
      '',
      resume.summary ? `PROFESSIONAL SUMMARY\n${resume.summary}\n` : '',
      shippedOrActive.length
        ? `PROJECTS\n${shippedOrActive
            .map(
              (p) =>
                `- ${p.title} (${p.techStack.join(', ')}) — ${p.description}${p.repoUrl ? ` [${p.repoUrl}]` : ''}`
            )
            .join('\n')}`
        : '',
      resume.experienceBullets.length
        ? `\nEXPERIENCE\n${resume.experienceBullets.map((b) => `- ${b}`).join('\n')}`
        : '',
      resume.achievements.length
        ? `\nACHIEVEMENTS\n${resume.achievements.map((a) => `- ${a}`).join('\n')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    updateResume({ rawText: draft, educationLine: edu });
    showToast('Resume draft populated from your verified profile.');
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1800);
      showToast('Copied to clipboard.');
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadText = () => {
    const content = resume.rawText.trim() || `${profile.name}\n${resume.educationLine}\n\n${resume.summary}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(profile.name || 'student').toLowerCase().replace(/\s+/g, '-')}-resume.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded resume text file.');
  };

  const { badges, earnedCount, streakDays } = computeAchievements(workspace);

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => switchTab('resume')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'resume'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Resume &amp; ATS Studio
          </button>
          <button
            type="button"
            onClick={() => switchTab('achievements')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'achievements'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            Achievements ({earnedCount}/{badges.length})
          </button>
          <button
            type="button"
            onClick={() => switchTab('account')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'account'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Student Profile &amp; Mode
          </button>
        </div>
      </div>

      {/* TAB 1: RESUME, ATS & LINKEDIN STUDIO */}
      {tab === 'resume' && (
        <div className="space-y-6">
          <div className="no-print rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    Resume &amp; Professional Identity Studio
                  </h2>
                  <SampleAiBadge />
                </div>
                <p className="text-sm text-slate-600 mt-1">
                  Assemble your resume strictly from verified profile data, match against job descriptions for ATS keywords, review AI-generated summaries, and export a clean PDF.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleBuildDraftFromProfile}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Populate from Profile
                </button>
                <button
                  type="button"
                  disabled={generatingCopy}
                  onClick={handleGenerateCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
                >
                  {generatingCopy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Generate Summary &amp; LinkedIn
                </button>
                <button
                  type="button"
                  onClick={() => setShowPdfPreview(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Preview &amp; Download PDF
                </button>
              </div>
            </div>
          </div>

          {error && <ErrorBanner message={error} />}

          <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Resume Editor & Job Description Matcher */}
            <div className="lg:col-span-7 space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-7">
                    <label htmlFor="resume-target-role" className="block text-xs font-medium text-slate-700 mb-1">
                      Target Role for ATS Analysis
                    </label>
                    <input
                      id="resume-target-role"
                      type="text"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <button
                      type="button"
                      disabled={analyzing}
                      onClick={handleAnalyzeResume}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
                    >
                      {analyzing ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                      )}
                      Run ATS &amp; JD Match
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="resume-jd-text" className="block text-xs font-medium text-slate-700 mb-1">
                    Optional Job Description (for keyword &amp; alignment check)
                  </label>
                  <textarea
                    id="resume-jd-text"
                    rows={3}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste a target internship or job description here to compare required keywords against your resume..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50/40 p-3 text-xs text-slate-800 focus:bg-white focus:border-blue-700 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="resume-raw-text" className="text-sm font-medium text-slate-800">
                      Editable Resume Text Draft
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleDownloadText}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                      >
                        <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                        Download .txt
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText('resume', resume.rawText)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                      >
                        {copiedId === 'resume' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copy Text
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <textarea
                    id="resume-raw-text"
                    rows={13}
                    value={resume.rawText}
                    onChange={(e) => updateResume({ rawText: e.target.value })}
                    placeholder="Paste your resume text here, or click 'Populate from Profile' above..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50/40 p-3.5 font-mono text-xs text-slate-800 leading-relaxed focus:bg-white focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </section>

              {/* Editable AI Summary & LinkedIn Copy */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Editable Professional Summary &amp; LinkedIn Profile
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Review and edit AI-generated summaries before including them in your PDF resume or LinkedIn.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="resume-headline" className="block text-xs font-medium text-slate-700 mb-1">
                      Resume Headline
                    </label>
                    <input
                      id="resume-headline"
                      type="text"
                      value={resume.headline}
                      onChange={(e) => updateResume({ headline: e.target.value })}
                      placeholder="e.g., Computer Science Student · Full-Stack TypeScript & Python"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="resume-summary" className="block text-xs font-medium text-slate-700 mb-1">
                      Professional Summary
                    </label>
                    <textarea
                      id="resume-summary"
                      rows={2}
                      value={resume.summary}
                      onChange={(e) => updateResume({ summary: e.target.value })}
                      placeholder="2-3 grounded sentences summarizing your degree, skills, and career target."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="linkedin-headline" className="text-xs font-medium text-slate-700">
                        LinkedIn Headline
                      </label>
                      {resume.linkedinHeadline && (
                        <button
                          type="button"
                          onClick={() => copyText('li-head', resume.linkedinHeadline)}
                          className="text-xs text-blue-700 hover:underline"
                        >
                          {copiedId === 'li-head' ? 'Copied' : 'Copy'}
                        </button>
                      )}
                    </div>
                    <input
                      id="linkedin-headline"
                      type="text"
                      value={resume.linkedinHeadline}
                      onChange={(e) => updateResume({ linkedinHeadline: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="linkedin-about" className="text-xs font-medium text-slate-700">
                        LinkedIn About Bio
                      </label>
                      {resume.linkedinAbout && (
                        <button
                          type="button"
                          onClick={() => copyText('li-about', resume.linkedinAbout)}
                          className="text-xs text-blue-700 hover:underline"
                        >
                          {copiedId === 'li-about' ? 'Copied' : 'Copy'}
                        </button>
                      )}
                    </div>
                    <textarea
                      id="linkedin-about"
                      rows={4}
                      value={resume.linkedinAbout}
                      onChange={(e) => updateResume({ linkedinAbout: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* Right: ATS & JD Feedback */}
            <div className="lg:col-span-5 space-y-4">
              {analyzing && <CardSkeleton rows={3} />}

              {!analyzing && !resumeAnalysis && (
                <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-2xs text-center space-y-2.5">
                  <FileText className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    ATS Compatibility &amp; JD Feedback
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Click &ldquo;Run ATS &amp; JD Match&rdquo; to evaluate your resume against the target role and optional job description without inventing unverified claims.
                  </p>
                </div>
              )}

              {!analyzing && resumeAnalysis && (
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-blue-700">AI ATS Review</p>
                      <SampleAiBadge />
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                      Readiness Summary
                    </h3>
                    <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                      {resumeAnalysis.overallReadinessNote}
                    </p>
                  </div>

                  {resumeAnalysis.jdAlignmentSummary && (
                    <div className="pt-4 border-t border-slate-100">
                      <h4 className="text-xs font-semibold text-blue-900 mb-1">
                        Job Description Alignment
                      </h4>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {resumeAnalysis.jdAlignmentSummary}
                      </p>
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-semibold text-slate-800 mb-2">
                      ATS &amp; Structure Findings
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {resumeAnalysis.atsFindings.map((f, i) => (
                        <li key={i}>· {f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-semibold text-amber-800 mb-1.5">
                      Missing Target Keywords
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {resumeAnalysis.missingKeywords.join(' · ')}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <h4 className="text-xs font-semibold text-slate-800">
                      Bullet Upgrades (Grounded in Your Draft)
                    </h4>
                    {resumeAnalysis.bulletImprovements.map((b, i) => (
                      <div key={i} className="rounded-lg bg-slate-50 p-3 space-y-1.5 text-xs">
                        <p className="text-slate-500 line-through">{b.original}</p>
                        <p className="font-medium text-slate-900">{b.improved}</p>
                        <p className="text-slate-600">{b.reason}</p>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-semibold text-slate-800 mb-2">
                      LinkedIn Optimization Tips
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {resumeAnalysis.linkedinSuggestions.map((tip, i) => (
                        <li key={i}>· {tip}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Printable ATS PDF Resume Preview Modal */}
          {showPdfPreview && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto print:static print:block print:bg-white print:p-0 print:overflow-visible">
              <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-8 print:my-0 print:max-w-none print:rounded-none print:shadow-none">
                <div className="no-print flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      ATS Resume PDF Preview
                    </h3>
                    <p className="text-xs text-slate-600">
                      Review your formatted resume below, then click Print / Save as PDF.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      Save as PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPdfPreview(false)}
                      aria-label="Close resume preview"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
                    >
                      <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Clean Single-Column Printable Resume Sheet */}
                <div className="p-8 sm:p-10 text-slate-900 space-y-5 bg-white">
                  <header className="border-b-2 border-slate-900 pb-3">
                    <h1 className="font-display text-2xl font-bold tracking-tight">
                      {profile.name || 'Student Name'}
                    </h1>
                    {resume.headline && (
                      <p className="text-sm font-medium text-slate-700 mt-0.5">{resume.headline}</p>
                    )}
                    <p className="text-xs text-slate-600 mt-1">
                      {profile.college} · {profile.degreeBranch} · Class of {profile.graduationYear}
                      {profile.preferredLocation ? ` · ${profile.preferredLocation}` : ''}
                    </p>
                  </header>

                  {resume.summary && (
                    <section className="space-y-1">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Summary
                      </h2>
                      <p className="text-xs leading-relaxed text-slate-800">{resume.summary}</p>
                    </section>
                  )}

                  {profile.skills.length > 0 && (
                    <section className="space-y-1">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Technical Skills
                      </h2>
                      <p className="text-xs text-slate-800">{profile.skills.join(' · ')}</p>
                    </section>
                  )}

                  {projects.length > 0 && (
                    <section className="space-y-2">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Projects
                      </h2>
                      {projects.slice(0, 4).map((p) => (
                        <div key={p.id} className="space-y-0.5">
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-900">{p.title}</span>
                            <span className="text-slate-600">{p.techStack.join(', ')}</span>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">{p.description}</p>
                        </div>
                      ))}
                    </section>
                  )}

                  {resume.experienceBullets.length > 0 && (
                    <section className="space-y-1">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Experience
                      </h2>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-800">
                        {resume.experienceBullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {resume.achievements.length > 0 && (
                    <section className="space-y-1">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Achievements
                      </h2>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-800">
                        {resume.achievements.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CAREER ACHIEVEMENT SYSTEM */}
      {tab === 'achievements' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Career Achievement System
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Badges and streaks unlock automatically from completed roadmap milestones, shipped projects, ATS reviews, and mock interviews.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-center">
                <div className="flex items-center justify-center gap-1 text-amber-600">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                    {streakDays}d
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">Streak</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-center">
                <p className="font-mono text-base font-bold text-blue-800 tabular-nums">
                  {earnedCount}/{badges.length}
                </p>
                <p className="text-[11px] text-slate-500">Badges</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {badges.map((badge) => (
              <article
                key={badge.id}
                className={`rounded-xl border p-5 space-y-2.5 transition-colors ${
                  badge.earned
                    ? 'border-blue-200 bg-white shadow-2xs'
                    : 'border-slate-200 bg-slate-50/70 opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-500">{badge.category}</span>
                  <span
                    className={`font-mono font-semibold ${
                      badge.earned ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {badge.earned ? 'Earned' : 'Locked'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Award
                    className={`h-4 w-4 shrink-0 ${
                      badge.earned ? 'text-blue-700' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {badge.title}
                  </h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{badge.description}</p>
                <p className="font-mono text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  {badge.progressText}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: STUDENT PROFILE & WORKSPACE MODE */}
      {tab === 'account' && <OnboardingView />}
    </div>
  );
}

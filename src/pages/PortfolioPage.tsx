import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Printer } from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { PORTFOLIO_BANNER_URL } from '../data/seedData.ts';

export function PortfolioPage() {
  const { workspace } = useCareer();
  const { profile, projects, resume } = workspace;

  const showcased = projects.filter((p) => p.status === 'Shipped' || p.status === 'In Progress');

  return (
    <div className="space-y-8">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/build"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Build Studio
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print / Save PDF
        </button>
      </div>

      <article className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="h-48 sm:h-56 w-full bg-slate-900 relative">
          <img
            src={PORTFOLIO_BANNER_URL}
            alt="Student portfolio studio header"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 text-white">
            <p className="text-xs font-medium text-slate-200">
              {profile.degreeBranch} · {profile.college} · Class of {profile.graduationYear}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              {profile.name || 'Student Portfolio'}
            </h2>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 border-b border-slate-100 pb-8">
            <div className="lg:col-span-2 space-y-2">
              <h3 className="text-xs font-semibold text-slate-500">About</h3>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {resume.summary ||
                  profile.bio ||
                  `${profile.academicYear} studying ${profile.degreeBranch} at ${profile.college}, focused on ${profile.targetRole || 'building practical software projects'}.`}
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-500">Core Skills</h3>
              <p className="text-sm text-slate-800 leading-relaxed">
                {profile.skills.length > 0 ? profile.skills.join(' · ') : 'Add skills in Profile'}
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Featured Projects ({showcased.length})
            </h3>

            {showcased.length === 0 ? (
              <p className="text-sm text-slate-600">
                Mark a project as &ldquo;In Progress&rdquo; or &ldquo;Shipped&rdquo; in Build to feature it on your public portfolio.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {showcased.map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-blue-700">
                        {proj.status} <span aria-hidden="true">·</span> {proj.difficulty}
                      </p>
                      <h4 className="font-display text-base font-semibold text-slate-900">
                        {proj.title}
                      </h4>
                      <p className="text-xs text-slate-700 leading-relaxed">{proj.description}</p>
                      <p className="text-xs text-slate-500 pt-1">
                        Stack: {proj.techStack.join(' · ')}
                      </p>
                    </div>

                    {(proj.repoUrl || proj.liveUrl) && (
                      <div className="flex flex-wrap gap-3 pt-3 border-t border-slate-200/70 text-xs font-medium">
                        {proj.repoUrl && proj.repoUrl.startsWith('http') && (
                          <a
                            href={proj.repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900"
                          >
                            Source Code
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                        {proj.liveUrl && proj.liveUrl.startsWith('http') && (
                          <a
                            href={proj.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-slate-800 hover:text-slate-950"
                          >
                            Live Demo
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}

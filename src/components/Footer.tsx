import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { meta } = useApp();

  const refreshedDate = meta?.generatedAt
    ? new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', year: 'numeric' }).format(
        new Date(meta.generatedAt)
      )
    : null;

  return (
    <footer className="mt-16 border-t border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="max-w-lg space-y-2">
            <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
              TO Kids Drop-In
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Independent parent-built guide to kids &amp; family drop-in activities across Toronto. Contains
              information licensed under the{' '}
              <a
                href="https://open.toronto.ca/open-data-licence/"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-teal-700 underline hover:text-teal-600 dark:text-teal-400"
              >
                Open Government Licence – Toronto
              </a>{' '}
              from City of Toronto Parks &amp; Recreation and Toronto Public Library Open Data.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Schedules refresh automatically twice a week
              {refreshedDate ? ` · Last updated ${refreshedDate}` : ''}. Always double-check holiday or
              same-day closures on the official centre or library page.
            </p>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Link to="/" className="hover:text-teal-700 dark:hover:text-teal-400">
              Today
            </Link>
            <Link to="/programs" className="hover:text-teal-700 dark:hover:text-teal-400">
              Programs
            </Link>
            <Link to="/venues" className="hover:text-teal-700 dark:hover:text-teal-400">
              Venues
            </Link>
            <a
              href="https://open.toronto.ca/dataset/registered-programs-and-drop-in-courses-offering/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-teal-700 dark:hover:text-teal-400"
            >
              Parks &amp; Rec Data
            </a>
            <a
              href="https://open.toronto.ca/dataset/library-branch-programs-and-events-feed/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-teal-700 dark:hover:text-teal-400"
            >
              TPL Data
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

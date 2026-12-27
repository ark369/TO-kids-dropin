import { useEffect, useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_META } from '../lib/filters';
import { ScheduleExplorer } from '../components/ScheduleExplorer';

export function ProgramDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { meta, programBySlug, sessions, todayIso, recordProgramVisit } = useApp();

  const program = slug ? programBySlug.get(slug) : undefined;

  useEffect(() => {
    if (program) {
      document.title = `${program.title} Drop-In Schedule in Toronto — TO Kids Drop-In`;
      recordProgramVisit(program.slug);
    }
  }, [program, recordProgramVisit]);

  const scopedSessions = useMemo(
    () => (slug ? sessions.filter((s) => s.programSlug === slug) : []),
    [sessions, slug]
  );

  const defaultDate = useMemo(() => {
    if (!meta) return todayIso;
    if (todayIso >= meta.startDate && todayIso <= meta.endDate) return todayIso;
    return meta.startDate;
  }, [meta, todayIso]);

  const selectedDate = searchParams.get('date') || defaultDate;

  function handleDateChange(date: string) {
    const next = new URLSearchParams(searchParams);
    next.set('date', date);
    setSearchParams(next, { replace: true });
  }

  if (!program) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Program not found</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          This program may not have scheduled kids sessions in the current 4-week window.
        </p>
        <Link
          to="/programs"
          className="mt-5 inline-flex rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
        >
          Back to all programs
        </Link>
      </div>
    );
  }

  const catMeta = CATEGORY_META[program.category];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <Link to="/" className="hover:text-teal-700 dark:hover:text-teal-400">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/programs" className="hover:text-teal-700 dark:hover:text-teal-400">
          Programs
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-slate-800 dark:text-slate-200">{program.title}</span>
      </nav>

      {/* Title Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-3xl" aria-hidden="true">
              {program.emoji}
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {program.title}
            </h1>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${catMeta.badgeClass}`}>
              {program.category}
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {scopedSessions.length.toLocaleString()} scheduled sessions across Toronto over the next 4 weeks.
          </p>
        </div>

        <Link
          to={`/?date=${selectedDate}#schedule`}
          className="inline-flex items-center gap-1 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800 sm:self-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          See all activities on this day &rarr;
        </Link>
      </div>

      {/* Full Schedule Explorer (List + Map + Filters) */}
      <ScheduleExplorer
        scopedSessions={scopedSessions}
        selectedDate={selectedDate}
        onDateChange={handleDateChange}
        hideProgramLink
      />
    </div>
  );
}

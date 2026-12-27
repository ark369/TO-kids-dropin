import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { ParentControlsBar } from './components/ParentControlsBar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ProgramsPage } from './pages/ProgramsPage';
import { ProgramDetailPage } from './pages/ProgramDetailPage';
import { VenuesPage } from './pages/VenuesPage';
import { VenueDetailPage } from './pages/VenueDetailPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function AppShell() {
  const { loading, error } = useApp();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <ScrollToTop />
      <Header />
      <ParentControlsBar />

      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-6xl space-y-4 px-4 py-12 sm:px-6">
            <div className="h-9 w-72 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-96 max-w-full animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-800/80" />
            <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="mx-auto max-w-xl px-4 py-16 text-center">
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 dark:border-rose-900 dark:bg-rose-950/50">
              <h1 className="text-lg font-extrabold text-rose-900 dark:text-rose-200">
                Could not load Toronto drop-in schedules
              </h1>
              <p className="mt-2 text-sm text-rose-700 dark:text-rose-300">{error}</p>
            </div>
          </div>
        ) : (
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/programs" element={<ProgramsPage />} />
            <Route path="/programs/:slug" element={<ProgramDetailPage />} />
            <Route path="/venues" element={<VenuesPage />} />
            <Route path="/venues/:slug" element={<VenueDetailPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
  return (
    <BrowserRouter basename={base}>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </BrowserRouter>
  );
}

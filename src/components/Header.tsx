import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Moon, Search, Sun, X, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Header() {
  const { programs, venues, theme, toggleTheme } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { programs: [], venues: [] };
    return {
      programs: programs
        .filter((p) => p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
        .slice(0, 5),
      venues: venues
        .filter(
          (v) =>
            v.name.toLowerCase().includes(q) ||
            v.neighbourhood.toLowerCase().includes(q) ||
            v.district.toLowerCase().includes(q) ||
            v.address.toLowerCase().includes(q)
        )
        .slice(0, 6),
    };
  }, [query, programs, venues]);

  const hasResults = searchResults.programs.length > 0 || searchResults.venues.length > 0;

  function goToResult(path: string) {
    setQuery('');
    setSearchOpen(false);
    setMobileSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(path);
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-85 dark:text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-lg text-white shadow-sm">
              <MapPin className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight">TO Kids Drop-In</span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block dark:text-slate-400">
                Toronto Rec &amp; Library
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              Today
            </NavLink>
            <NavLink to="/programs" className={navLinkClass}>
              Programs
            </NavLink>
            <NavLink to="/venues" className={navLinkClass}>
              Venues
            </NavLink>
          </nav>
        </div>

        {/* Desktop Search + Actions */}
        <div className="flex items-center gap-2">
          <div ref={searchBoxRef} className="relative hidden w-72 lg:w-80 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="global-search-input"
              type="search"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search programs, centres, libraries..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:bg-slate-900"
            />
            {searchOpen && query.trim().length > 0 && (
              <div className="absolute right-0 mt-2 w-full min-w-[320px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                {!hasResults ? (
                  <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                    No matching programs or venues.
                  </p>
                ) : (
                  <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                    {searchResults.programs.length > 0 && (
                      <div className="p-2">
                        <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Programs
                        </div>
                        {searchResults.programs.map((p) => (
                          <button
                            key={p.slug}
                            type="button"
                            onClick={() => goToResult(`/programs/${p.slug}`)}
                            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              <span className="mr-2">{p.emoji}</span>
                              {p.title}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">{p.category}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.venues.length > 0 && (
                      <div className="p-2">
                        <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Venues
                        </div>
                        {searchResults.venues.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => goToResult(`/venues/${v.slug}`)}
                            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <div className="min-w-0">
                              <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                                {v.name}
                              </div>
                              <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                                {v.neighbourhood} · {v.district}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                v.source === 'tpl'
                                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                  : 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                              }`}
                            >
                              {v.source === 'tpl' ? 'Library' : 'Centre'}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile search button */}
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((v) => !v);
              setMobileMenuOpen(false);
            }}
            aria-label="Toggle search"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 md:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Theme toggle */}
          <button
            id="theme-toggle-btn"
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen((v) => !v);
              setMobileSearchOpen(false);
            }}
            aria-label="Open navigation"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 md:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Search Panel */}
      {mobileSearchOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search programs, centres, libraries..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          {query.trim().length > 0 && (
            <div className="mt-2 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              {!hasResults ? (
                <p className="px-3 py-2.5 text-sm text-slate-500">No matches found.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {searchResults.programs.map((p) => (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => goToResult(`/programs/${p.slug}`)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm"
                    >
                      <span>
                        {p.emoji} {p.title}
                      </span>
                      <span className="text-xs text-slate-500">{p.category}</span>
                    </button>
                  ))}
                  {searchResults.venues.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => goToResult(`/venues/${v.slug}`)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm"
                    >
                      <span className="truncate">{v.name}</span>
                      <span className="text-xs text-slate-500">{v.district}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mobile Nav Panel */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="flex flex-col gap-1 border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-slate-950"
        >
          <NavLink to="/" end className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
            Today
          </NavLink>
          <NavLink to="/programs" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
            Programs
          </NavLink>
          <NavLink to="/venues" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
            Venues (Centres &amp; Libraries)
          </NavLink>
        </nav>
      )}
    </header>
  );
}

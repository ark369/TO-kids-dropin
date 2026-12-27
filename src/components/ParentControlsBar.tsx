import { useState } from 'react';
import { LocateFixed, MapPin, X, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { lookupTorontoPostalCode } from '../data/torontoFsa';
import type { AgePreset, SourceFilter } from '../types';

const PRESETS: { id: AgePreset; label: string }[] = [
  { id: 'all', label: 'All kids' },
  { id: '0-3', label: '0–3' },
  { id: '3-5', label: '3–5' },
  { id: '6-12', label: '6–12' },
  { id: 'family', label: 'Family' },
];

const EXACT_AGES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function ParentControlsBar() {
  const {
    kidAges,
    toggleKidAge,
    clearKidAges,
    agePreset,
    setAgePreset,
    sourceFilter,
    setSourceFilter,
    dropInOnly,
    setDropInOnly,
    userLocation,
    setUserLocation,
  } = useApp();

  const [postalInput, setPostalInput] = useState(userLocation?.postalPrefix ?? '');
  const [locError, setLocError] = useState<string | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [exactOpen, setExactOpen] = useState(kidAges.length > 0);

  function handlePostalSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = postalInput.trim();
    if (!trimmed) {
      setUserLocation(null);
      setLocError(null);
      return;
    }
    const found = lookupTorontoPostalCode(trimmed);
    if (!found) {
      setLocError('Enter a Toronto postal code starting with M (e.g. M4C or M5V).');
      return;
    }
    setLocError(null);
    setUserLocation({
      lat: found.info.lat,
      lng: found.info.lng,
      label: `${found.fsa} · ${found.info.area}`,
      kind: 'postal',
      postalPrefix: found.fsa,
    });
  }

  function handleNearMe() {
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported in this browser — enter a postal code instead.');
      return;
    }
    setLocLoading(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocLoading(false);
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Near me (GPS)',
          kind: 'gps',
        });
      },
      () => {
        setLocLoading(false);
        setLocError('Location permission denied — enter a Toronto postal code (e.g. M4C) instead.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  const sourceOptions: { id: SourceFilter; label: string }[] = [
    { id: 'all', label: 'All sources' },
    { id: 'pfr', label: 'Community Centres' },
    { id: 'tpl', label: 'Libraries' },
  ];

  return (
    <section
      aria-label="Quick parent filters"
      className="border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900/70"
    >
      <div className="mx-auto max-w-6xl space-y-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Location control */}
          <div className="flex flex-wrap items-center gap-2">
            {userLocation ? (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200">
                <MapPin className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                <span className="max-w-[200px] truncate">{userLocation.label}</span>
                <button
                  type="button"
                  onClick={() => {
                    setUserLocation(null);
                    setPostalInput('');
                  }}
                  aria-label="Clear location"
                  className="ml-0.5 rounded-full p-0.5 hover:bg-teal-200/60 dark:hover:bg-teal-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <form onSubmit={handlePostalSubmit} className="flex items-center gap-1.5">
                <button
                  id="near-me-btn"
                  type="button"
                  onClick={handleNearMe}
                  disabled={locLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:bg-teal-950"
                >
                  <LocateFixed className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  {locLoading ? 'Locating…' : 'Near me'}
                </button>
                <div className="flex items-center">
                  <input
                    id="postal-code-input"
                    type="text"
                    value={postalInput}
                    onChange={(e) => {
                      setPostalInput(e.target.value.toUpperCase());
                      if (locError) setLocError(null);
                    }}
                    placeholder="Postal (e.g. M4C)"
                    maxLength={7}
                    aria-label="Toronto postal code"
                    className="w-32 rounded-l-xl border border-r-0 border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <button
                    id="postal-code-submit"
                    type="submit"
                    className="rounded-r-xl border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-teal-600 hover:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-teal-600"
                  >
                    Go
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Source filter pills + Drop-in only toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Activity source"
              className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-800/80"
            >
              {sourceOptions.map((opt) => (
                <button
                  key={opt.id}
                  id={`source-filter-${opt.id}`}
                  type="button"
                  onClick={() => setSourceFilter(opt.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    sourceFilter === opt.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label
              htmlFor="dropin-only-toggle"
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 select-none hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <input
                id="dropin-only-toggle"
                type="checkbox"
                checked={dropInOnly}
                onChange={(e) => setDropInOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-teal-600 accent-teal-600"
              />
              Drop-in only
            </label>
          </div>
        </div>

        {locError && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
            {locError}
          </p>
        )}

        {/* Kids Ages Row */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            Kids&apos; ages:
          </span>

          {/* Quick presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS.map((preset) => {
              const active = kidAges.length === 0 && agePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  id={`age-preset-${preset.id}`}
                  type="button"
                  onClick={() => setAgePreset(preset.id)}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-teal-700'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}

            <button
              id="exact-ages-toggle"
              type="button"
              onClick={() => setExactOpen((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                kidAges.length > 0
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                  : 'border border-dashed border-slate-300 bg-transparent text-slate-600 hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:text-slate-400'
              }`}
            >
              {kidAges.length > 0 ? `Exact: ${kidAges.join(', ')} yrs` : 'Pick exact age(s)'}
              {exactOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>

            {kidAges.length > 0 && (
              <button
                type="button"
                onClick={clearKidAges}
                className="text-xs font-medium text-slate-500 underline hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Expandable Exact Kid Age Chips */}
        {exactOpen && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
            <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Tap your kid&apos;s age(s):
            </span>
            {EXACT_AGES.map((age) => {
              const selected = kidAges.includes(age);
              return (
                <button
                  key={age}
                  id={`exact-age-${age}`}
                  type="button"
                  onClick={() => toggleKidAge(age)}
                  className={`h-7 min-w-[2.1rem] rounded-lg px-2 text-xs font-bold transition-all ${
                    selected
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {age === 0 ? '<1' : age}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

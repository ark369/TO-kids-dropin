# TO Kids Drop-In

A fast, static, mobile-first guide to **kids & family drop-in activities in Toronto**, combining official **City of Toronto Parks & Recreation** schedules and **Toronto Public Library** kids programs in one searchable site with interactive maps and postal-code distance sorting.

Hosted statically on **GitHub Pages**: `https://ark369.github.io/TO-kids-dropin/`

## Features

- **Kids (0–12) & Family Curation:** Includes kids-designated sessions (`0–5`, `1–12`, `6–12`, etc.) plus family-friendly all-ages drop-ins (Leisure Swim, Leisure Skate, Indoor Playgrounds, Open Gym, Family Sports), while excluding adult-skewed `0+`/`7+` sessions like Lane Swim, Weight Room, and Aquafit.
- **City of Toronto + Toronto Public Library:** Combines community centres and library branches in one schedule, with a **Source filter** (`All` / `Community Centres` / `Libraries`) and a **Drop-in only** toggle (defaults to ON; toggle off to also see free registration-required TPL events).
- **Exact Kid-Age Filtering:** Tap your kids' exact ages (e.g., `4` and `8`) or quick presets (`0–3`, `3–5`, `6–12`, `Family`), persisted in `localStorage`.
- **Interactive Map & Distance Sorting:** Toggle `List` / `Map` (Leaflet + OpenStreetMap) on any schedule or venues view, and use **Near me** (GPS) or a **Toronto postal code** (`M1B`–`M9W`, 100% static FSA lookup) to sort nearest first.
- **Saved Favourites & Recent Programs:** Star favourite centres/branches and revisit recently viewed programs — all stored locally in your browser with no account required.
- **Automated Freshness:** GitHub Actions refreshes live Toronto Open Data twice weekly and redeploys automatically to GitHub Pages.

## Local Development

```bash
npm install
npm run fetch-data   # Fetches live Toronto Open Data into public/data/
npm run dev          # Starts local dev server
```

### Scripts

- `npm run fetch-data` — Pulls fresh PFR + TPL Open Data via the Toronto CKAN API and regenerates `public/data/*.json`
- `npm test` — Runs Vitest unit tests
- `npm run typecheck` — Runs TypeScript checks
- `npm run build` — Builds the production static site to `dist/`

## Data Sources & Licence

Contains information licensed under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-licence/):
- [Registered Programs and Drop In Courses Offering](https://open.toronto.ca/dataset/registered-programs-and-drop-in-courses-offering/)
- [Parks and Recreation Facilities](https://open.toronto.ca/dataset/parks-and-recreation-facilities/)
- [Library Branch Programs and Events Feed](https://open.toronto.ca/dataset/library-branch-programs-and-events-feed/)
- [Library Branch General Information](https://open.toronto.ca/dataset/library-branch-general-information/)

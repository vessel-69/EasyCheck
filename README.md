# EasyCheck

**Know who follows you back.**

EasyCheck is a local-first Instagram follower analysis tool. It compares the followers
and following lists from your own Instagram data export and shows exactly which accounts
you follow that don't follow you back.

Everything (file reading, parsing, normalisation, comparison, and history) happens in
the browser. No Instagram password, no session cookies, no follower-list uploads, and no
EasyCheck account are required.

---

## What's implemented

This repository is the Phase 1 MVP from the PRD, plus the local-first history features
from Phase 2.

- **Comparison engine**: exact set comparison (`following − followers`), case-insensitive,
  de-duplicated, deterministic, and independent of the UI and data source.
- **Instagram export import**: JSON and HTML exports, including paged follower files
  (`followers_1.json`, `followers_2.json`, …), auto-detected and merged.
- **Manual import**: paste username lists when you don't have files.
- **Completeness model**: every dataset and result is labelled `complete`, `partial`,
  `incomplete`, or `failed`. Partial data is never presented as a full picture.
- **Results dashboard**: five statistics, search, sort, copy, and CSV/TXT/JSON export for
  each category (not following back, mutual, follows you).
- **Local history**: IndexedDB storage, per-profile grouping, snapshot deletion, and
  change detection between consecutive snapshots.
- **Settings**: light/dark/system theme, auto-save preference, history export, per-check
  deletion, and a full local-data reset.
- **PWA**: installable manifest, generated icons, offline shell, and cached static assets.
- **Accessibility**: keyboard-focusable controls, labelled inputs, ARIA tabs, live
  announcements, reduced-motion support, and responsive layouts.
- **Tests**: 32 tests covering the engine, parsers, export, and snapshot diffing.

## Why a profile URL isn't enough

Instagram's official APIs expose follower and following **counts**, not the complete
username lists. Unauthorized automated collection is restricted by Instagram.

EasyCheck therefore does not scrape profiles or pretend a public URL yields a complete
comparison. A profile link is accepted as a label, and the interface explains the limit
before directing you to your own export. If a compliant public-profile data provider
becomes available, it can be added behind the same `ParsedDataset` interface without
touching the comparison engine.

## Getting started

Requires Node.js 20+ (developed on Node 26).

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

### Production

```bash
npm run build
npm start
```

The MVP has no backend and no database. All pages are prerendered static routes; the
comparison runs client-side. Deploy the output to Vercel or any Node host that can serve
Next.js. The service worker registers only in production builds.

### Checks

```bash
npm test        # engine, parsers, export, diff
npm run lint
npm run typecheck
npm run check   # all of the above
npm run icons         # regenerate PWA raster icons (no image dependencies)
npm run icons:lucide  # re-vendor the Lucide SVG set from its CDN
```

## How to get your export

1. Instagram → **Accounts Center** → **Your information and permissions**.
2. **Download your information** → **Download or transfer information**.
3. Select your account → **Some of your information**.
4. Select **Followers and following** → export as **JSON** (HTML also works).
5. Unzip the archive and open the `followers_and_following` folder.
6. Upload `followers_1.json` (plus any additional follower pages) and `following.json`.

## Architecture

```
src/
  lib/
    types.ts          Shared data model (ParsedDataset, ComparisonResult, …)
    username.ts       Handle/URL normalisation and validation
    engine.ts         Pure comparison engine + completeness rules
    diff.ts           Snapshot change detection
    parsers/          JSON, HTML, manual, detection, file import
    db.ts             IndexedDB history (no full export files stored)
    export.ts         CSV / TXT / JSON serialisation
    settings.ts       Cached localStorage settings store
    use-settings.ts   useSyncExternalStore hooks
    format.ts         Numbers, dates, bytes, avatars
  components/         UI, dashboard, history, settings
  app/                Next.js App Router routes (/, /check, /history, /settings)
tests/                node:test suites
scripts/              dependency-free PWA icon generator
```

Data flow:

```
File / paste → parser → ParsedDataset → validation → normalisation
             → comparison engine → ComparisonResult → dashboard
                                                  → IndexedDB (optional)
```

`compareDatasets` only accepts `ParsedDataset` values. A new data source (for example an
authorized integration) implements the same interface and gets the full dashboard,
history, and export functionality for free.

### Completeness rules

- `complete`: records parsed, no unreadable entries.
- `partial`: some records had no usable username; they are excluded and counted.
- `incomplete`: a dataset is empty or missing.
- `failed`: records existed but none produced a usable username.

The overall result takes the worst status of the two datasets. Empty lists are never
silently treated as a definitive comparison.

## Privacy & security

- Imported files are read with the browser File API and never uploaded.
- No password form, no session-cookie collection, no scraping.
- No analytics, advertising, or third-party trackers.
- History stores usernames, relationship status, counts, and timestamps, not the raw
  export files. It lives in IndexedDB and can be deleted per entry or entirely.
- All processing is local; the PWA can show saved results offline.
- EasyCheck never follows, unfollows, or messages anyone.

Only analyze accounts you own or are explicitly authorized to analyze.

## Limitations / next phases

- Public-profile comparison requires a compliant data provider; not included.
- EasyCheck accounts, synced history, and cross-device access are Phase 3 and are not
  part of this local-first release. History can be exported as JSON and moved manually.
- Native wrappers are not included; the PWA covers desktop and mobile installation.
- Profile pictures are not fetched. Local monogram avatars keep the tool private and
  avoid leaking usernames to third-party image hosts.

## License

No license has been declared for this prototype. Add one before distributing.

## Credits

Icons are vendored from [Lucide](https://lucide.dev) (ISC licence). `scripts/fetch-lucide-icons.mjs`
downloads the SVGs once from the Lucide CDN and writes them into `src/components/icons.tsx`,
so the app ships them locally and makes no third-party icon requests at runtime.

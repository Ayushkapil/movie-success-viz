# Web app

Vite + React + TypeScript (strict) + Visx + Framer Motion + Tailwind CSS, deployed on Vercel.

## Commands

Run from this folder. Node 26 (see `.nvmrc` in the repo root).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest: encodings, formatters, same marks in both modes, data contract
npm run typecheck  # tsc -b over app, tests and config
npm run build      # typecheck, then a production build in dist/
npm run figures    # PDF, SVG and PNG of every view into ../docs/figures (needs Chrome)
```

## Layout

- `public/data/`: the pipeline outputs (committed; regenerate with `data/build.py`).
- `src/types/data.ts`: one type per data file. `data.test.ts` checks each JSON file
  against its type: every field, no extra ones, right types.
- `src/lib/useData.ts`: fetches and decodes a data file once, cached per session.
- `src/lib/encodings.ts`: pure functions from (mode, size, data summary) to scales and
  layout. The only place honest and misleading differ. Never filters rows.
- `src/lib/theme.ts`: SVG color tokens and the genre palette.
- `src/content/copy.ts`: every user-facing string. Numbers come from the data.
- `src/components/`: page shell and the scroll engine (`Section`, `ScrollStep`,
  `ModeToggle`).
- `figures.html`, `src/figures/` and `scripts/export-figures.mjs`: the static figure export.
  Dev server only; not in the production build.
- `src/views/`: one file per view. Each exports a sized `ViewNChart` (used by the tests)
  and a responsive `ViewN({ data, mode })`.

## How the scroll engine works

Each section has a sticky chart and a column of steps. The step crossing the middle of the
viewport is active and sets the mode. On the last ("Explore") step the toggle unlocks and
the reader controls the mode; scrolling back hands control back to the scroll.

## Deploy

Vercel project with Root Directory `web`. Vite is detected automatically (build
`npm run build`, output `dist`).

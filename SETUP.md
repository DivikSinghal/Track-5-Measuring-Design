# Track 5 — Setup & Run

Runnable scaffold for the Track 5 unified workbench: a deterministic UX metric
engine plus an interactive dashboard, built with Vite + React + TypeScript +
Tailwind. See `README.md` for the product/standard spec; this file is just how
to run it.

## Prerequisites

- Node.js 18+ (tested on Node 22)
- npm (ships with Node)

## Install & run

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default http://localhost:5173).

## Other commands

| Command             | What it does                                         |
| ------------------- | ---------------------------------------------------- |
| `npm run dev`       | Start the dev server with hot reload                 |
| `npm run build`     | Type-check and produce a production build in `dist/` |
| `npm run preview`   | Serve the built `dist/` locally                      |
| `npm run typecheck` | Type-check only, no build                            |

## Optional: AI narration

Every metric is computed by the deterministic engine, so the app is fully
usable with no setup. The only thing a key unlocks is the optional "Rewrite
with AI" narration and report drafting.

1. Copy `.env.example` to `.env`
2. Set `ANTHROPIC_API_KEY=...`
3. Restart `npm run dev`

The key is read by the Vite dev proxy (`vite.config.ts`) and attached as the
`x-api-key` header server-side, so it never reaches the browser bundle. The app
calls `/api/anthropic/v1/messages`, which the proxy forwards to the real
Anthropic Messages API. Without a key (or in a plain production build), the AI
calls fail gracefully and the deterministic summary is shown instead.

> The dev proxy is for local development only. For a real deployment, route the
> Anthropic (and JIRA) calls through your own backend instead of exposing the
> key client-side.

## How it's wired

```
index.html
└── src/main.tsx          # mounts the app, installs the storage shim
    ├── src/storage.ts     # localStorage-backed `window.storage` fallback (ticket persistence)
    ├── src/index.css      # Tailwind entry
    └── src/Track5Unified.tsx  # the whole app: engine + dashboard + intake
```

- **Persistence**: added/bulk tickets are saved via `window.storage`. In a plain
  browser this scaffold backs it with `localStorage` (see `src/storage.ts`), so
  tickets survive reloads. "Reset" clears them.
- **Determinism boundary**: all `M-*` metrics come from the engine in
  `Track5Unified.tsx`; the LLM calls only narrate over fixed numbers.

## Known gaps (from the spec)

- **Figma not connected** — Track 3/4 design metrics are simulated or entered
  manually until a Figma connector is wired.
- **JIRA auto-fetch** depends on a live Atlassian connector; the offline JSON
  bulk path is fully deterministic.
- **Sample data is seeded** and stable across renders; replace the seed/`DATA`
  with live feeds for production.

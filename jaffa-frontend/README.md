# Jaffa frontend

A lightweight React and TypeScript match browser, built with Vite. No UI, routing, icon, or font dependencies are added.

## Local development

Start the backend in one terminal:

```bash
cd /home/raaghul/projects/jaffa
.venv/bin/python -m uvicorn api:app --reload
```

Start the frontend in another:

```bash
cd /home/raaghul/projects/jaffa-web/jaffa-frontend
npm install
npm run dev
```

Open the URL Vite prints (normally http://localhost:5173). Vite proxies `/v1` requests to `http://127.0.0.1:8000` during development and local preview.

## Pages and data

- `/`: instant text search, season/team filters, and 20 more results per click.
- `/about`: the project, workflow, model limitations, and data attribution.
- `/matches/:id`: a historical over grid, facing-batter initials, multi-change scenario editor, eligible-player pickers, simulation results, and expandable batting/bowling scorecards.

`api/matches.ts` fetches `/v1/match-index` once per page session and shares the in-flight request. The homepage downloads only metadata. Failed requests can be retried. Search text is prepared once, includes team abbreviations and former names, and is filtered locally without per-keystroke API requests. Search and filter state survives in-app navigation.

The match workspace and its styles are loaded separately from the homepage. Opening a match fetches its recorded deliveries; up to three match responses are cached in memory. Changing innings, selecting a delivery, and opening a player picker use local data. Only pressing Run sends a simulation request; duplicate submissions are blocked while it runs. No prediction trace is fetched on page load.

Player pickers use branch-history eligibility (including replacements and planned bowling quotas). The backend remains authoritative and validation errors appear beside the controls. Delivery IDs include wides and no-balls; only legal deliveries can be edited. Results retain the submitted scenario and are marked when the draft changes. Simulation seed 42 keeps identical requests reproducible.

Use Add change to scenario to keep an edit before selecting another moment. Each innings preserves a separate draft. Running also includes the current valid unsaved edit. The backend resolves recorded delivery IDs to legal-ball positions before the earliest edit. Later edits target whoever is facing at that position, not necessarily the historical batter. Planned bowlers have their future overs reserved in the automatic bowling selection. Illegal, duplicate, over-quota, or consecutive-over assignments are rejected.

Results have Overview, Players, and Example scorecard views. Player averages include zeros for non-participants and the retained history; dismissed players at the branch have fixed contributions. Bowling economy uses combined runs and legal balls across the batch. The example is actual run #1 (coupled across both simulated innings), with generic simulated dismissals rather than invented fielders. The application report counts applied, unreached, and unavailable-incoming-batter edits. A later wicket with an unavailable incoming batter leaves the sampled delivery unchanged.

Compare with unchanged scenario is off by default. It runs an additional batch from the same retained checkpoint, using the same simulation count and seed. It therefore costs extra inference; player summaries and the example scorecard alone do not require extra model passes.

Results include a lightweight SVG historical-versus-simulated run graph. Grey shows the recorded innings, green the median, and the band the 10th–90th percentiles. Hover/tap or use the checkpoint slider to inspect scores. First-innings edits offer separate innings/chase graph views, with the chase labelled as using simulated targets. The final-total histogram is an expandable detail.

The backend records score progression during the existing simulation, with no extra inference requests. It returns per-over aggregates plus exact change/endpoints. Finished innings keep their final score in later checkpoints, so early finishes remain represented in the band. Older responses without progression data show a prompt to rerun with the updated backend.

## Checks and production

```bash
npm test
npm run lint
npm run build
npm run preview
```

The production build is in `dist/`. Set `VITE_API_URL` to the backend's public HTTPS origin before building to call a separately hosted API. Vite embeds this public URL into the build; changing it requires rebuilding. Leave it unset to use relative `/v1` requests with the local Vite proxy or a production reverse proxy. A separately hosted API must allow the frontend origin through CORS.

`public/_redirects` supplies an `index.html` fallback for Railway Websites so refreshing `/about` and `/matches/123` works. Deploy as a static website with output directory `dist` and no start command. See [the Railway deployment walkthrough](../deploy/railway-frontend.md) for the exact frontend settings and backend CORS update. The Vite proxy is only for development and local preview.

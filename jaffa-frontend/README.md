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
cd /home/raaghul/projects/jaffa-web/my-react-app
npm install
npm run dev
```

Open the URL Vite prints (normally http://localhost:5173). Vite proxies `/v1` requests to `http://127.0.0.1:8000` during development and local preview.

## Pages and data

- `/`: instant text search, season/team filters, and 20 more results per click.
- `/about`: the project, workflow, model limitations, and data attribution.
- `/matches/:id`: a historical over grid, facing-batter initials, one-change scenario editor, eligible-player pickers, simulation results, and expandable batting/bowling scorecards.

`api/matches.ts` fetches `/v1/match-index` once per page session and shares the in-flight request. The homepage downloads only metadata. Failed requests can be retried. Search text is prepared once, includes team abbreviations and former names, and is filtered locally without per-keystroke API requests. Search and filter state survives in-app navigation.

The match workspace and its styles are loaded separately from the homepage. Opening a match fetches its recorded deliveries; up to three match responses are cached in memory. Changing innings, selecting a delivery, and opening a player picker use local data. Only pressing Run sends a simulation request; duplicate submissions are blocked while it runs. No prediction trace is fetched on page load.

Player pickers use retained-history eligibility (including replacements and bowling quotas). The backend remains authoritative and validation errors appear beside the controls. Delivery IDs include wides and no-balls; only legal deliveries can be edited. Results retain the submitted scenario and are marked when the draft changes. Simulation seed 42 keeps identical requests reproducible.

## Checks and production

```bash
npm test
npm run lint
npm run build
npm run preview
```

The production build is in `dist/`. Configure the production web server to forward `/v1` to the Jaffa backend and serve `index.html` for frontend routes such as `/about` and `/matches/123`. Enable HTTP compression on the server for smaller asset and metadata transfers. The Vite proxy is only for development and local preview.

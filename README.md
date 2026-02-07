# Client Check

Client Check is a lightweight troubleshooting kit: a static HTML/CSS/JS client that captures browser/device/network details and an optional Node/Express API for deeper IP/DNS/security/performance checks. Together they produce ticket-ready summaries for support engineers.

## Architecture
- **Static client** (`static/`): pure HTML/CSS/JS, no build step, runs from file:// or any static host.
- **Backend API** (`server/`): Express routes for IP/DNS/security/perf/reporting. Can be used locally or deployed.
- Use the static page alone for offline diagnostics, or point it at a deployed API to enrich results.

## Typical workflow
1. Open `static/index.html` (locally or hosted).
2. The page collects client info automatically (browser, display, features, network/perf hints).
3. If a backend URL is configured, the UI can call `/api/ip-info`, `/api/dns/*`, `/api/security/*`, `/api/perf/*` for deeper checks.
4. Send the gathered pieces to `/api/report/compile` to get structured JSON plus a plain-text summary to paste into tickets/chats.

## Quick Start
### Static page
- Open `static/index.html` directly in a browser, or serve the folder (`python -m http.server 8000`, `npx serve static`, any static host).
- Works offline: refresh to re-run checks; copy text/JSON for sharing.
- To use a remote backend, set `window.CLIENT_CHECK_API_BASE_URL = 'https://your-api-host'` before running checks (or define it before `check.js` loads).

### Backend API
- `cd server && npm install`
- Run locally: `npm start` (defaults to `PORT=4000`; override with `PORT=8080 npm start`).
- Dev mode: `npm run dev` (nodemon).
- Optional provider env vars for richer results: `IPLOOKUP_*` (GeoIP/ASN/proxy hints) and `THREATLOOKUP_*` (threat lists). See `server/README-server.md` for full options.

## API map (summary)
See `server/README-server.md` for full responses and options.
- `/api/health`, `/api/request-info` — service status and request echo.
- `/api/ip-info` — GeoIP/ASN/proxy hints (provider-backed, best-effort).
- `/api/dns/lookup`, `/api/dns/propagation` — DNS records and public resolver comparisons.
- `/api/security/https-check`, `/api/security/port-scan`, `/api/security/threat-check` — TLS/security headers, lightweight port scan, optional threat lookup.
- `/api/perf/http-check`, `/api/perf/lighthouse-stub` — HTTP redirect/timing trace and Lighthouse placeholder.
- `/api/report/compile` — combine collected data into JSON + ticket-ready text (PDF stub via `?format=pdf`).

## Static-only usage
- For quick client-side diagnostics, just open `static/index.html`; all checks run in-browser with no backend.
- To target a hosted API, set `window.CLIENT_CHECK_API_BASE_URL` (e.g., `window.CLIENT_CHECK_API_BASE_URL = 'https://check.example.com';`) before clicking **Prepare Report** or define it ahead of loading `check.js`.

## Feature history by milestone
- **Milestone 1:** Static client checker MVP with refresh + copy text/JSON.
- **Milestone 2:** Express backend foundation (`/api/health`, `/api/request-info`).
- **Milestone 3:** IP/network intelligence (`/api/ip-info`).
- **Milestone 4:** DNS/domain tools (`/api/dns/lookup`, `/api/dns/propagation`).
- **Milestone 5:** SSL/security tools (`/api/security/https-check`, `/api/security/port-scan`, `/api/security/threat-check`).
- **Milestone 6:** Performance/audit tools (`/api/perf/http-check`, `/api/perf/lighthouse-stub`).
- **Milestone 7:** Reporting/export schema and `/api/report/compile` with UI integration.
- **Milestone 8:** Documentation and deployment guidance (this doc, server README, static usage notes).

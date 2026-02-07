# Client Check

Static-first tool for inspecting client-side browser and device capabilities.

## Milestone 1: Static Client Checker (MVP)
- Pure HTML/CSS/JS (no build tools or external deps).
- Runs directly from the `static/` folder—open `static/index.html` in any modern browser.
- Collects browser/platform, display, feature/API support, network (client-side), performance, and basic hardware info.
- Provides "Copy as text" and "Copy JSON" buttons for quick sharing.

### How to use
1. Open `static/index.html` (double-click the file or serve the `static/` folder with any static file host).
2. Data is gathered automatically after the page loads. Click **Refresh** to re-run checks.
3. Use **Copy as text** for a readable summary, or **Copy JSON** for structured data. If clipboard access is blocked/unavailable, an error message will be shown.

### Notes
- All checks are client-side only; no external network calls are made.
- Some APIs (clipboard, permissions) may require a secure context or explicit user allowance; the UI reports unavailability instead of throwing errors.

## Milestone 2: Server Backend Foundation
- Express API lives in `server/` (see `server/README-server.md`).
- Endpoints (all under `/api`):
  - `GET /health` → basic status/uptime
  - `GET /request-info` → echo limited request details (method, path, safe headers, best-effort IP)
- CORS is permissive for now to allow the static page to call the API; tighten for production.

## Milestone 3: IP & Network Intelligence
- Server adds `GET /api/ip-info` for GeoIP/ASN/reverse DNS/proxy hints (provider-configurable; see `server/README-server.md`).

## Milestone 4: DNS & Domain Tools
- Server adds DNS/domain diagnostics under `/api/dns`:
  - `GET /api/dns/lookup?host=example.com` → A, AAAA, CNAME, MX, NS, TXT (partial failures noted but not fatal)
  - `GET /api/dns/propagation?host=example.com` → best-effort A/AAAA comparison across common public resolvers
- See `server/README-server.md` for response details.

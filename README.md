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
4. If the backend is reachable, click **Prepare Report (JSON/Text)** to send the current client snapshot to `/api/report/compile` and receive a ticket-friendly text block. If the backend is offline, a clear error is shown and the other buttons continue to work.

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

## Milestone 5: SSL & Security Tools
- Server adds security-focused diagnostics under `/api/security`:
  - `GET /api/security/https-check?url=https://example.com` → TLS protocol/cipher, certificate details (CN, SANs, issuer, validity/expiry, fingerprint), ALPN, and common security headers.
  - `GET /api/security/port-scan?host=example.com&ports=80,443` → lightweight TCP connect scan over a small, documented port list.
  - `GET /api/security/threat-check?host=example.com` → optional provider-based blacklist/threat lookup; returns a diagnostic note when unconfigured.
- Best-effort checks only; see `server/README-server.md` for examples and limitations.

## Milestone 6: Performance & Audit Tools
- Backend adds `/api/perf/http-check?url=...` for redirect chain tracing, per-hop timings (DNS/TCP/TLS/TTFB/total), and final-response compression/cache analysis.
- Stub endpoint `/api/perf/lighthouse-stub?url=...` validates input and documents how Lighthouse could be wired in later.
- Details and example responses are in `server/README-server.md`.

## Milestone 7: Reporting & Export
- Unified diagnostic report schema (`clientInfo`, `ipInfo`, `dnsInfo`, `securityInfo`, `perfInfo`, `notes`) documented in `server/README-server.md`.
- Backend adds `POST /api/report/compile` to assemble reports and return both structured JSON and a plain-text, multi-section summary. `?format=pdf` is wired as a stub (HTTP 501) for future PDF rendering.
- Frontend adds a **Prepare Report (JSON/Text)** button that builds a `clientInfo` payload from the static checks, calls the compile endpoint (same-origin by default; override by setting `window.CLIENT_CHECK_API_BASE_URL` before `check.js` loads), displays the returned text in a read-only box, and offers a copy shortcut. If the backend is offline/unreachable, the UI shows a clear error while existing offline-friendly features continue to work.
- Workflow: static page collects client data → (optionally) fetch IP/DNS/Security/Perf details → send the pieces to `/api/report/compile` → paste the returned text into tickets/emails/chats.

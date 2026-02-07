# Client Check Server (Milestones 2-7)

Lightweight Express.js backend that complements the static client checker. Provides health, request introspection, IP/network intelligence, DNS/domain diagnostics, basic security tooling (TLS, security headers, lightweight port scan, optional threat lookup), performance probes, and now report aggregation/export helpers.

## Getting Started

```bash
cd server
npm install
npm start
```

- The server listens on `PORT` (default `4000`).
- CORS is permissive (`origin: '*'`) to support the static page. **TODO:** tighten this for production deployments.
- Trusts proxy headers (`X-Forwarded-*`) so `req.ip` works when behind load balancers.

### Development Mode

```bash
npm run dev
```
Uses `nodemon` for auto-restart on changes.

## API Endpoints

Base path: `/api`

- `GET /api/health`
  - Returns service status and uptime.
  - Example:
    ```json
    {
      "status": "ok",
      "uptimeSeconds": 12.345,
      "timestamp": "2026-02-07T18:51:00.000Z"
    }
    ```

- `GET /api/request-info`
  - Returns a minimal view of the incoming request.
  - Example:
    ```json
    {
      "ip": "203.0.113.10",
      "method": "GET",
      "path": "/api/request-info",
      "headers": {
        "host": "localhost:4000",
        "user-agent": "curl/8.0.1",
        "accept": "*/*",
        "x-forwarded-for": "203.0.113.10",
        "x-forwarded-proto": "https"
      }
    }
    ```

- `GET /api/ip-info`
  - Returns best-effort IP and network intelligence for the caller.
  - Fields: `ip`, `ipChain` (from forwarding headers), `geo` (country, region, city, latitude, longitude, timezone), `asn` (asn, name, route), `reverseDns` (PTR results or null), `proxyHints` (if provider supplies VPN/proxy/hosting flags), `rawProviderResponse` (trimmed subset), and `note` (status/diagnostic string or null).
  - Example response (with provider configured):
    ```json
    {
      "ip": "203.0.113.10",
      "ipChain": ["203.0.113.10"],
      "geo": {
        "country": "US",
        "region": "California",
        "city": "San Francisco",
        "latitude": 37.777,
        "longitude": -122.42,
        "timezone": "America/Los_Angeles"
      },
      "asn": {
        "asn": "AS1234",
        "name": "Example ISP",
        "route": "203.0.113.0/24"
      },
      "reverseDns": ["example-customer.isp.net"],
      "proxyHints": {"vpn": false, "proxy": false, "tor": false},
      "rawProviderResponse": {
        "country": "US",
        "region": "California",
        "city": "San Francisco",
        "loc": "37.777,-122.42",
        "org": "AS1234 Example ISP",
        "asn": {"asn": "AS1234", "name": "Example ISP", "route": "203.0.113.0/24"},
        "privacy": {"vpn": false, "proxy": false}
      },
      "note": null
    }
    ```
  - If no provider is configured, `geo`, `asn`, and `proxyHints` return `null` with `note: "ipLookupProvider: not configured"`.

- `GET /api/dns/lookup?host=example.com`
  - Performs DNS lookups for A, AAAA, CNAME, MX, NS, and TXT records.
  - Always attempts all record types; partial failures are reported in `meta.note` instead of throwing.
  - Example response:
    ```json
    {
      "host": "example.com",
      "records": {
        "A": ["93.184.216.34"],
        "AAAA": [],
        "CNAME": [],
        "MX": [{"exchange": "mx1.example.com", "priority": 10}],
        "NS": ["ns1.example.com", "ns2.example.com"],
        "TXT": ["v=spf1 ~all"]
      },
      "meta": {
        "queriedAt": "2026-02-07T19:05:00.000Z",
        "note": "Partial results: AAAA: ENODATA"
      }
    }
    ```

- `GET /api/dns/propagation?host=example.com`
  - Best-effort A/AAAA comparison across common public resolvers (Cloudflare, Google, Quad9).
  - Useful for a quick propagation/consistency check; not a full authoritative analysis.
  - Example response:
    ```json
    {
      "host": "example.com",
      "resolvers": [
        {"resolver": "Cloudflare", "servers": ["1.1.1.1"], "A": ["93.184.216.34"], "AAAA": []},
        {"resolver": "Google", "servers": ["8.8.8.8"], "A": ["93.184.216.34"], "AAAA": [], "errors": ["AAAA: ENODATA"]}
      ],
      "meta": {
        "queriedAt": "2026-02-07T19:05:00.000Z",
        "note": "Best-effort propagation check across common public resolvers (A/AAAA only)."
      }
    }
    ```

- `GET /api/security/https-check?url=https://example.com`
  - Analyzes TLS/certificate and common security headers for an HTTPS endpoint. Optional `port` query param overrides the port (default `443`).
  - Output fields include: `target` (url, host, port), `tls` (protocol, cipher name, cipherSuite details, ALPN), `certificate` (CN, SANs, issuer, validity, expiry info, fingerprint), `securityHeaders` (HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, X-XSS-Protection), and `meta` with `checkedAt` and optional `note` for partial failures.
  - Example response (truncated):
    ```json
    {
      "target": {"url": "https://example.com/", "host": "example.com", "port": 443},
      "tls": {"protocol": "TLSv1.3", "cipher": "TLS_AES_256_GCM_SHA384", "cipherSuite": {"name": "TLS_AES_256_GCM_SHA384", "standardName": "TLS_AES_256_GCM_SHA384", "version": "TLSv1.3"}, "alpnProtocol": "h2"},
      "certificate": {
        "subjectCN": "www.example.org",
        "subjectAltNames": ["www.example.org", "example.org"],
        "issuer": "Example CA R3",
        "validFrom": "Feb  1 00:00:00 2026 GMT",
        "validTo": "May  1 23:59:59 2026 GMT",
        "daysUntilExpiry": 83,
        "isExpired": false,
        "fingerprint": "AB:CD:..."
      },
      "securityHeaders": {
        "strict-transport-security": "max-age=63072000; includeSubDomains; preload",
        "content-security-policy": null,
        "x-frame-options": "SAMEORIGIN",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer-when-downgrade",
        "permissions-policy": null,
        "x-xss-protection": null
      },
      "meta": {"checkedAt": "2026-02-07T20:00:00.000Z"}
    }
    ```

- `GET /api/security/port-scan?host=example.com&ports=80,443,8080`
  - Lightweight TCP connect scan for a small set of ports. If `ports` is omitted, defaults to `[21,22,25,80,443,465,587,993,995,8080,8443]`.
  - Returns `host`, `ports` array (`port`, `status` = `open`|`closed`|`filtered`|`error`, plus `error` code when available), and `meta.note` indicating this is best-effort only.

- `GET /api/security/threat-check?host=example.com`
  - Optional provider-based blacklist/threat lookup. Controlled by `THREATLOOKUP_*` environment variables. If no provider is configured, the endpoint responds with a `note` explaining that.
  - Fields: `host`, `listed` (boolean or null), `sources` (array of lists/engines if provided), `riskScore` (numeric if provided), `rawProviderResponse`, and `note` for diagnostics.

- `GET /api/perf/http-check?url=http://example.com`
  - Follows redirects (max 5), captures per-hop status/headers/timings, and analyzes compression/cache headers on the final response.

- `GET /api/perf/lighthouse-stub?url=https://example.com`
  - URL validation only; returns `{ notImplemented: true, ... }` plus guidance on adding Lighthouse later.

- `POST /api/report/compile`
  - Accepts a JSON body with any subset of `clientInfo`, `ipInfo`, `dnsInfo`, `securityInfo`, `perfInfo`, and `notes` (string or string array).
  - Returns `{ "json": <reportObject>, "text": "<multi-section plain text summary>" }`.
  - Optional `?format=pdf` currently responds with HTTP `501` and `{ error: "not_implemented" }` as a stub for future PDF rendering.

### IP lookup provider configuration

The IP lookup service is pluggable. Configure via environment variables:

- `IPLOOKUP_API_URL` (or `IPINFO_API_URL`): Base URL to query. `{ip}` placeholder will be replaced if present; otherwise `/<ip>` is appended.
- `IPLOOKUP_API_KEY` (or `IPINFO_API_KEY`): API token/key (optional for public endpoints).
- `IPLOOKUP_API_KEY_PARAM` (default `token`): Query param name for the key.
- `IPLOOKUP_API_KEY_HEADER`: If set, the key is sent via this header instead of a query param.
- `IPLOOKUP_TIMEOUT_MS`: Optional fetch timeout (default 4000ms).

If no provider URL is set, the endpoint responds gracefully with null provider data and a diagnostic note instead of erroring.

### Threat lookup provider configuration (optional)

- `THREATLOOKUP_API_URL`: Base URL for the provider. `{host}` or `{target}` placeholder will be replaced if present; otherwise `?target=<host>` is appended.
- `THREATLOOKUP_API_KEY`: Optional API token/key.
- `THREATLOOKUP_API_KEY_PARAM` (default `apikey`): Query param name for the key if no header is provided.
- `THREATLOOKUP_API_KEY_HEADER`: If set, the key is sent via this header instead of a query param.
- `THREATLOOKUP_TIMEOUT_MS`: Optional fetch timeout (default 4000ms).

If not configured, `/api/security/threat-check` returns `note: "threatLookupProvider: not configured"` and leaves provider fields null.

### Performance & audit endpoints (`/api/perf`)

- `GET /api/perf/http-check?url=http://example.com`
  - Validates the input URL (http/https) and follows redirects up to 5 hops.
  - Each hop returns `statusCode`, `isRedirect`, a curated `headersSubset` (content-type, content-length, location, cache headers, content-encoding, server, date), and best-effort timings: DNS lookup, TCP connect, TLS handshake (if HTTPS), time to first byte, and total time.
  - Response bodies are **not stored**; a 128KB read cap is in place to avoid large transfers, and `note: "body_truncated"` is set when triggered.
  - The final response adds `compression` (from `content-encoding` or `none`) and a parsed `cache` object (cache-control, expires, etag, last-modified, max-age/s-maxage flags, and an `isCacheable` hint).
  - Metadata includes `startedAt`, `completedAt`, `totalHops`, `maxRedirects`, and notes when the chain hit safety limits (timeouts, invalid redirect targets, max redirects).
  - Safeguards: ~8s per-hop timeout, ~20s overall chain budget, and a 128KB body-read cap.
  - Timing caveats: measurements come from socket events and are best-effort; some fields may be `null` (e.g., IP literals skip DNS). `totalTimeMs` stops when the response closes or is truncated, so large bodies may show totals close to TTFB.
  - Example (truncated):
    ```json
    {
      "target": {"input": "http://example.com", "normalized": "http://example.com/"},
      "chain": [
        {
          "index": 1,
          "url": "http://example.com/",
          "statusCode": 301,
          "isRedirect": true,
          "headersSubset": {"location": "https://example.com/"},
          "timings": {"dnsLookupMs": 12.5, "tcpConnectMs": 20.1, "tlsHandshakeMs": null, "timeToFirstByteMs": 36.2, "totalTimeMs": 38.0}
        },
        {
          "index": 2,
          "url": "https://example.com/",
          "statusCode": 200,
          "isRedirect": false,
          "headersSubset": {"content-type": "text/html", "content-encoding": "gzip", "cache-control": "max-age=600"},
          "timings": {"dnsLookupMs": 10.1, "tcpConnectMs": 18.9, "tlsHandshakeMs": 30.2, "timeToFirstByteMs": 55.4, "totalTimeMs": 80.7}
        }
      ],
      "final": {
        "url": "https://example.com/",
        "statusCode": 200,
        "compression": "gzip",
        "cache": {"cacheControl": "max-age=600", "etag": "\"abc123\"", "isCacheable": true, "maxAgeSeconds": 600, "hasEtag": true, "hasLastModified": false},
        "timings": {"dnsLookupMs": 10.1, "tcpConnectMs": 18.9, "tlsHandshakeMs": 30.2, "timeToFirstByteMs": 55.4, "totalTimeMs": 80.7}
      },
      "meta": {"startedAt": "2026-02-07T21:15:00.000Z", "completedAt": "2026-02-07T21:15:01.000Z", "totalHops": 2, "maxRedirects": 5}
    }
    ```

- `GET /api/perf/lighthouse-stub?url=https://example.com`
  - URL validation only. Returns `{ notImplemented: true, message: "...", target: { input, normalized } }` with guidance to integrate Lighthouse later (e.g., via Puppeteer/Chrome worker jobs).

## Reporting & export (`/api/report`)

A unified report wrapper that can combine client-side info with any backend diagnostics you already fetched.

Schema (informal TypeScript-style):

```ts
type DiagnosticReport = {
  schemaVersion: "1.0.0";
  generatedAt: string;
  clientInfo?: ClientInfo | null; // typically from the static checker
  ipInfo?: Record<string, any> | null; // reuses /api/ip-info shape
  dnsInfo?: Record<string, any> | null; // reuses /api/dns/* shapes
  securityInfo?: Record<string, any> | null; // reuses /api/security/* shapes
  perfInfo?: Record<string, any> | null; // reuses /api/perf/* shapes
  notes?: string[]; // free-form notes/comments
};

type ClientInfo = {
  collectedAt?: string;
  browser?: {
    name?: string;
    version?: string;
    engine?: string;
    os?: string;
    osVersion?: string;
    language?: string;
    timezone?: string;
    timezoneOffsetMinutes?: number;
    userAgent?: string;
  };
  display?: {
    screen?: { width?: number; height?: number; colorDepth?: number };
    viewport?: { width?: number; height?: number };
    devicePixelRatio?: number;
    orientation?: string;
    touchSupport?: boolean;
    maxTouchPoints?: number;
  };
  features?: Record<string, any>; // matches static checker output
  network?: {
    online?: boolean;
    doNotTrack?: string | null;
    connection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean };
  };
  performance?: {
    loadTimeMs?: number | null;
    domContentLoadedMs?: number | null;
    resourceCount?: number | null;
    totalTransferSizeBytes?: number | null;
  };
  hardware?: { hardwareConcurrency?: number | null; deviceMemory?: number | null; gpu?: { renderer?: string; vendor?: string } | null };
};
```

### Example: compile a report

Request:
```bash
curl -X POST http://localhost:4000/api/report/compile \\
  -H "Content-Type: application/json" \\
  -d '{"clientInfo": {"browser": {"name": "Chrome", "version": "121"}}, "notes": ["User reports slowness on Wi‑Fi."]}'
```

Response (200):
```json
{
  "json": {
    "schemaVersion": "1.0.0",
    "generatedAt": "2026-02-07T22:00:00.000Z",
    "clientInfo": {"browser": {"name": "Chrome", "version": "121"}},
    "ipInfo": null,
    "dnsInfo": null,
    "securityInfo": null,
    "perfInfo": null,
    "notes": ["User reports slowness on Wi-Fi."]
  },
  "text": "Client Check Diagnostic Report\nGenerated: ...\n..."
}
```

PDF stub: `POST /api/report/compile?format=pdf` currently returns HTTP `501` with `{ "error": "not_implemented", "message": "PDF export stub; future work" }` to show the plumbing for a future PDF renderer.

## Docker

Build and run:

```bash
cd server
# Build image
docker build -t client-check-server .

# Run container
docker run -p 4000:4000 -e PORT=4000 client-check-server
```

The container exposes port `4000` by default; override with `-e PORT=...` if needed.

# Client Check Server (Milestones 2-4)

Lightweight Express.js backend that complements the static client checker. Provides health, request introspection, IP/network intelligence, and DNS/domain diagnostics.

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

### IP lookup provider configuration

The IP lookup service is pluggable. Configure via environment variables:

- `IPLOOKUP_API_URL` (or `IPINFO_API_URL`): Base URL to query. `{ip}` placeholder will be replaced if present; otherwise `/<ip>` is appended.
- `IPLOOKUP_API_KEY` (or `IPINFO_API_KEY`): API token/key (optional for public endpoints).
- `IPLOOKUP_API_KEY_PARAM` (default `token`): Query param name for the key.
- `IPLOOKUP_API_KEY_HEADER`: If set, the key is sent via this header instead of a query param.
- `IPLOOKUP_TIMEOUT_MS`: Optional fetch timeout (default 4000ms).

If no provider URL is set, the endpoint responds gracefully with null provider data and a diagnostic note instead of erroring.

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

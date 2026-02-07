# Client Check Server (Milestone 2)

Lightweight Express.js backend that complements the static client checker. Provides basic health and request introspection endpoints.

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

Error handling: unexpected errors return HTTP 500 with `{ "error": "Internal server error" }`.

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

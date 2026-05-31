# Deployment

This app ships with a production Docker setup for container platforms such as
AWS, Fly.io, Render, or any host that can run Docker. The setup is not tied to a
specific provider.

Local development should still use `npm run dev`. A bind-mounted Docker
development stack is a separate concern from this production image.

## Production Image

Build the image with the default non-secret local placeholder values:

```bash
docker build -t qgraph-frontend:prod .
```

To build a deployable image for a specific environment, pass the public values
as build args:

```bash
docker build -t qgraph-frontend:prod \
  --build-arg NEXT_PUBLIC_API_URL=https://api.qgraph.org \
  --build-arg NEXT_PUBLIC_SITE_URL=https://qgraph.org \
  --build-arg NEXT_PUBLIC_ENABLE_SENTRY=false \
  --build-arg NEXT_PUBLIC_LOG_LEVEL=info \
  .
```

The Dockerfile uses Next.js standalone output. The runtime image starts the
generated `server.js` with `node`, runs as a non-root user, and listens on port
`3000`.

## Production Compose

Create a local production env file from the example:

```bash
cp .env.production.example .env.production
```

Edit `.env.production` for the target environment, then build and run:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up --build -d
```

Stop the container with:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml down
```

The Compose service publishes `127.0.0.1:3000:3000`, uses
`restart: unless-stopped`, and health-checks
`http://127.0.0.1:3000/api/health` from inside the container. Binding the host
port to `127.0.0.1` keeps the frontend off the public network interface while
still letting a same-host reverse proxy such as Caddy reach it.
That restart policy makes Docker restart the frontend after a VPS/EC2 reboot or
transient container crash. If you manually stop the container, it stays stopped
until you start it again.

## Environment Variables

The frontend uses `NEXT_PUBLIC_API_URL` for the Django backend origin. It does
not call the separate AI service directly.

| Variable | When used | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Build-time public config | Django API origin. Required. |
| `NEXT_PUBLIC_SITE_URL` | Build-time public config | Public frontend origin for metadata and canonical URLs. |
| `NEXT_PUBLIC_ENABLE_SENTRY` | Build-time public config | Enables Sentry when set to `true`. |
| `NEXT_PUBLIC_SENTRY_DSN` | Build-time public config | Browser Sentry DSN. Optional. |
| `NEXT_PUBLIC_LOG_LEVEL` | Build-time public config | `debug`, `info`, `warn`, `error`, or `silent`. |
| `SENTRY_DSN` | Runtime server env | Server/edge Sentry DSN. Optional. |
| `PORT` | Runtime container env | Port for the standalone Next.js server. Defaults to `3000`. |
| `HOSTNAME` | Runtime container env | Bind address for the server. Defaults to `0.0.0.0`. |
| `NODE_ENV` | Runtime container env | Production runtime mode. Defaults to `production`. |

Every `NEXT_PUBLIC_*` value is bundled for the browser and must never contain
secrets. Changing a `NEXT_PUBLIC_*` value requires rebuilding the image, because
the browser bundle is produced during `next build`. A runtime `env_file` alone
does not change already-built browser configuration.

`docker-compose.prod.yml` passes `NEXT_PUBLIC_*` values through `build.args`.
Its `env_file` is for runtime container environment, such as `SENTRY_DSN`, and
for keeping server-side env validation consistent with the values used at build
time.

## Health Check

Use `/api/health` for frontend container health checks. The endpoint only
confirms that the Next.js server is alive; it does not call Django or any
external dependency.

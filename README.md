# 🖥️ SMSGate Web Dashboard

[![Contributors][contributors-shield]][contributors-url]
[![Forks][forks-shield]][forks-url]
[![Stars][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]
[![License][license-shield]][license-url]

A standalone Go HTTP server with an embedded SvelteKit single-page application: a web dashboard for managing Android devices running SMS Gateway for Android. Part of the [SMSGate ecosystem](https://sms-gate.app).

## 📖 About

The dashboard proxies the [SMSGate 3rd Party API](https://docs.sms-gate.app/integration/api/): it validates credentials, keeps cookie-backed server sessions, auto-registers the four core SMS webhook events while a stream is open, and pushes real-time events to the browser over Server-Sent Events. The Svelte 5 frontend is compiled to static files and embedded in the Go binary via `embed.FS`.

## 📚 Table of Contents

- [🖥️ SMSGate Web Dashboard](#️-smsgate-web-dashboard)
  - [📖 About](#-about)
  - [📚 Table of Contents](#-table-of-contents)
  - [⭐ Features](#-features)
  - [📸 Screenshots](#-screenshots)
  - [📦 Prerequisites](#-prerequisites)
  - [🚀 Quickstart](#-quickstart)
    - [Configuration](#configuration)
  - [🚀 Build and Deploy](#-build-and-deploy)
  - [📚 Documentation](#-documentation)
  - [🤝 Contributing](#-contributing)
  - [⚖️ License](#️-license)

## ⭐ Features

- Dashboard: aggregated statistics (devices online/active/total, messages sent/pending/failed), 7/14/30-day trend charts, live activity feed
- Messages: paginated list with filters (state, device, date range), send SMS or MMS with attachments, optionally target a specific device, delivery status timeline
- Devices: list with online/offline status, Active/Disabled state toggle, end-to-end encryption indicator (E2E vs none) with key rotation version, remove devices
- Webhooks: create, list, and delete subscriptions for 16 event types (SMS received/sent/delivered/failed, data SMS received, system ping, MMS received/downloaded, four batch SMS/MMS events, and the message sent/delivered/failed/cancelled events); core SMS events are auto-registered while a stream is open, and incoming `message:*` events are mapped to the live activity feed
- API tokens: generate JWT tokens with granular scope selection (15 permission levels), optional TTL in seconds, copy and revoke
- Device settings: SIM selection mode, message intervals, retry policy, webhook signing key, encryption passphrase
- Real-time: live SSE stream with toast notifications for incoming messages and state changes; device status is shown in the Devices list
- Observability: OpenAPI/Swagger UI at `/api/v1/docs`, Prometheus metrics at `/metrics`, health probes at `/health/live`, `/health/ready`, and `/health/startup`

## 📸 Screenshots

|                                             |                                             |
| ------------------------------------------- | ------------------------------------------- |
| ![Dashboard](docs/images/dashboard.png)     | ![Messages](docs/images/messages.png)       |
| ![Compose SMS](docs/images/compose-sms.png) | ![Compose MMS](docs/images/compose-mms.png) |
| ![Devices](docs/images/devices.png)         | ![Tokens](docs/images/tokens.png)           |
| ![Settings](docs/images/settings.png)       | ![Login](docs/images/login.png)             |

## 📦 Prerequisites

- Go 1.26+
- Node.js 22.17+ within 22.x, 24.x, or 26+ (frontend build)
- [swag](https://github.com/swaggo/swag) CLI (`go install github.com/swaggo/swag/cmd/swag@latest`) — required by `go generate`, which `make air` and `make build` run
- Optional: [air](https://github.com/air-verse/air) for live reload (`go install github.com/air-verse/air@latest`), `golangci-lint`

## 🚀 Quickstart

```bash
git clone https://github.com/android-sms-gateway/web-dashboard.git
cd web-dashboard
make deps
make air
```

Open http://localhost:3000. `make air` runs `go generate` first (installs npm dependencies, compiles and embeds the Svelte frontend), then starts the Go server with hot reload on `.go` changes.

For standalone frontend work, the Vite dev server proxies `/api` to the Go server:

```bash
cd web
npm ci
npm run dev
```

Vite serves the SPA at http://localhost:5173.

### Configuration

Configuration is read from an optional YAML file named by `CONFIG_PATH`, then a local `.env` file, then environment variables (later sources win). `CONFIG_PATH` itself must be set in the process environment, not in `.env`. Nested keys use a `__` separator. See [.env.example](.env.example) for the full annotated reference.

| Variable                     | Default                                       | Description                                                                                                                                                                                                                                                          |
| ---------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HTTP__ADDRESS`              | `127.0.0.1:3000`                              | HTTP server bind address                                                                                                                                                                                                                                             |
| `HTTP__PROXY_HEADER`         | `X-Forwarded-For`                             | Header carrying the real client IP behind a proxy                                                                                                                                                                                                                    |
| `HTTP__PROXIES`              | `[]`                                          | Trusted proxy IPs (JSON array)                                                                                                                                                                                                                                       |
| `HTTP__OPENAPI__ENABLED`     | `true`                                        | Serve Swagger UI at `/api/v1/docs`                                                                                                                                                                                                                                   |
| `HTTP__OPENAPI__PUBLIC_HOST` | -                                             | Override the host shown in generated OpenAPI docs (empty = use request host)                                                                                                                                                                                         |
| `HTTP__OPENAPI__PUBLIC_PATH` | -                                             | Override the base path shown in generated OpenAPI docs (empty = use request path)                                                                                                                                                                                    |
| `GATEWAY__URL`               | `https://api.sms-gate.app/3rdparty/v1`        | SMSGate 3rd Party API endpoint                                                                                                                                                                                                                                       |
| `WEBHOOKS__URL`              | `http://localhost:3000/api/webhooks/callback` | Base public callback URL for webhook events; the dashboard appends the gateway login and registers `<base>/<login>` for the four core SMS events while a stream is open. Must be reachable by the gateway (a remote deployment needs a publicly reachable HTTPS URL) |
| `CACHE__URL`                 | `memory://`                                   | Trends cache backend (`memory://` or `redis://`)                                                                                                                                                                                                                     |
| `CONFIG_PATH`                | -                                             | Path to optional YAML configuration file                                                                                                                                                                                                                             |
| `DEBUG`                      | -                                             | Enable debug logging (process environment only; set by `make air`)                                                                                                                                                                                                   |

## 🚀 Build and Deploy

Build the production binary (OpenAPI docs + embedded frontend):

```bash
make build
```

Docker images (`linux/amd64` and `linux/arm64`, Alpine-based, non-root user) are published to GitHub Container Registry:

```bash
docker run --name web-dashboard \
  -p 3000:3000 \
  -e HTTP__ADDRESS=0.0.0.0:3000 \
  -e WEBHOOKS__URL=https://your-public-url/api/webhooks/callback \
  ghcr.io/android-sms-gateway/web-dashboard:latest
```

## 📚 Documentation

- [Central docs](https://docs.sms-gate.app/)
- [GitHub repository](https://github.com/android-sms-gateway/web-dashboard)

## 🤝 Contributing

Contributions are welcome. Open an issue or pull request; follow the [Contributing Guide](https://docs.sms-gate.app/contributing/) and the repo's `make fmt` / `make lint` / `make test` checks.

## ⚖️ License

Apache-2.0. See [LICENSE](LICENSE).

<!-- Reference-style badge URLs: style=for-the-badge is mandatory -->
[contributors-shield]: https://img.shields.io/github/contributors/android-sms-gateway/web-dashboard?style=for-the-badge
[contributors-url]: https://github.com/android-sms-gateway/web-dashboard/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/android-sms-gateway/web-dashboard?style=for-the-badge
[forks-url]: https://github.com/android-sms-gateway/web-dashboard/network/members
[stars-shield]: https://img.shields.io/github/stars/android-sms-gateway/web-dashboard?style=for-the-badge
[stars-url]: https://github.com/android-sms-gateway/web-dashboard/stargazers
[issues-shield]: https://img.shields.io/github/issues/android-sms-gateway/web-dashboard?style=for-the-badge
[issues-url]: https://github.com/android-sms-gateway/web-dashboard/issues
[license-shield]: https://img.shields.io/github/license/android-sms-gateway/web-dashboard?style=for-the-badge
[license-url]: https://github.com/android-sms-gateway/web-dashboard/blob/master/LICENSE

# ⚡ SIM_MONIT — Infrastructure & Service Observability

<p align="center">
  <img src="https://img.shields.io/badge/Go-1.22+-00ADD8?style=for-the-badge&logo=go&logoColor=white" alt="Go" />
  <img src="https://img.shields.io/badge/Vue.js-3.4+-4FC08D?style=for-the-badge&logo=vue.js&logoColor=white" alt="Vue 3" />
  <img src="https://img.shields.io/badge/Vite-5.x-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind" />
  <img src="https://img.shields.io/badge/SQLite-WAL_Mode-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Traefik-v2.11-24A1C1?style=for-the-badge&logo=traefik&logoColor=white" alt="Traefik" />
</p>

<p align="center">
  <b>Ultra-lightweight, fast, and agentless server, website, API, and database monitoring engine.</b><br>
  Built with a <i>Single Multi-Stage Container</i> architecture: high-performance Go backend + embedded SQLite (WAL) + Vue 3 Midnight Observatory dashboard.
</p>

<p align="center">
  <img src="./docs/dashboard-preview.png" alt="SIM_MONIT Midnight Observatory Dashboard Preview" width="100%" />
</p>

---

## 📑 Table of Contents

- [✨ Key Features](#-key-features)
- [🏗️ System Architecture](#️-system-architecture)
- [📂 Project Structure](#-project-structure)
- [⚙️ Environment Variables](#️-environment-variables)
- [🚀 Getting Started — Non-Docker](#-getting-started--non-docker)
  - [Option A: Development Mode (Hot-Reload)](#option-a-development-mode-hot-reload)
  - [Option B: Standalone Single Binary](#option-b-standalone-single-binary)
- [🐳 Getting Started — Docker](#-getting-started--docker)
  - [Option 1: Docker Compose with Traefik (Production VPS)](#option-1-docker-compose-with-traefik-production-vps)
  - [Option 2: Docker Standalone (Direct Port Binding)](#option-2-docker-standalone-direct-port-binding)
- [📡 API Reference](#-api-reference)
- [🔧 Troubleshooting & Tips](#-troubleshooting--tips)

---

## ✨ Key Features

- 🕵️ **100% Agentless Monitoring**:
  - **Linux Server via SSH**: Collects CPU %, RAM %, Disk usage %, network speed, and response latency without installing any third-party agent on target servers.
  - **Website & REST API**: Precise HTTP/HTTPS latency breakdown (DNS Lookup, TCP Connect, TLS Handshake, TTFB, Content Download) and expected status code verification.
  - **Database & TCP Service**: Live socket port probing (PostgreSQL, MySQL, Redis, SSH, and custom ports).
- 💾 **Embedded SQLite + Zero Overhead**:
  - Pure-Go SQLite driver (`modernc.org/sqlite`) with zero CGO dependencies.
  - Tuned with `PRAGMA journal_mode=WAL;` and `PRAGMA busy_timeout=5000;` for smooth concurrent reads and writes.
  - Minimal memory footprint (**~10.5 MiB RAM** on an active container with a `256 MiB` limit).

<p align="center">
  <img src="./docs/docker-stats.png" alt="Docker Stats SIM_MONIT - 10.54MiB RAM & 0.00% CPU" width="100%" />
</p>

- 📈 **Smart Metrics Retention & Auto-Aggregator**:
  - **Raw Metrics** (`metrics_raw`): Second-level polling data, 7-day retention (auto-purged by background worker).
  - **Hourly Metrics** (`metrics_hourly`): 1-hour rollup aggregations, 90-day retention.
  - **Daily Metrics** (`metrics_daily`): Daily aggregations for long-term trend analysis (YTD / Custom ranges).
- 🖥️ **Midnight Observatory UI**:
  - Clean, enterprise dark observability interface built with Tailwind CSS & Lucide icons (with optional light mode toggle).
  - Real-time operational status banner (`OPERATIONAL`, `DEGRADED`, `CRITICAL RESOURCE`, `OFFLINE`, `PENDING`) and Infrastructure Pulse node map.
  - Interactive ApexCharts separating Compute & Storage (%) from Network & Latency (ms / MB/s), plus 5-layer HTTP/TLS stacked area breakdown.
  - Quick time-range filters: `1H`, `24H`, `7D`, `MTD`, `YTD`, and a custom date range picker.
- 📢 **Instant Telegram Alerting (Hybrid Routing)**:
  - **Down Alert (🔴)**: Instant notification when a target goes offline (includes target name, host, port, error details, and timestamp).
  - **Recovery Alert (🟢)**: Automatic notification when a target recovers (includes recovery latency and total downtime duration).
  - **Hybrid Routing**: Supports either a single global Chat ID for all targets or per-target Chat IDs for separate groups/channels.
  - **Anti-Spam & Fail-Safe**: Alerts fire only on status transitions. Missing tokens or chat IDs are safely skipped without crashing.
  - **In-App Test Notification**: Send a test message directly from the settings modal to verify bot connectivity.
- 🛑 **Persistent Incident & Downtime Tracking**:
  - Stores full incident history in SQLite (`incidents`).
  - Automatic lifecycle: opens an incident on offline transition (`started_at`) and resolves it on recovery (`resolved_at`, `duration_seconds`).
  - Filterable Incident Center (`All`, `Active`, `Resolved`) showing duration, timestamps, and failure cause.
- 🔄 **Smart Silent Background Refresh**:
  - Background polling refreshes stats, port matrix, and incidents smoothly without flashing loading spinners over charts.
  - Frontend polling interval automatically syncs with the active target's `polling_interval` (`10s` / `30s` / `60s` / `300s`).
- 🔐 **Enterprise Secure Coding Standard**:
  - **SQL Injection Prevention**: 100% prepared statements with strict parameter whitelisting.
  - **OWASP Security Headers**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection`, Content Security Policy (CSP), and `Referrer-Policy`.
  - **IDOR Protection**: Strict ownership validation at the handler level for all target, metric, and incident endpoints.
  - **Rate Limiting**: In-memory per-IP rate limiter for API routes (`120 req/min`) and auth endpoints (`10 req/min`).
  - **CORS Whitelist & Credential Masking**: Verified origin whitelist and automatic masking (`********`) of sensitive credentials sent to the client.
  - **DoS Body Protection**: Request payload limit (`1MB`) and HTTP collector response read cap (`5MB`).

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Client["Client Tier"]
        UI["Vue 3 SPA (Vite + Tailwind CSS + ApexCharts)"]
    end

    subgraph ReverseProxy["Ingress Tier (Optional)"]
        Traefik["Traefik v2.11 Reverse Proxy (Auto SSL via Let's Encrypt)"]
    end

    subgraph AppContainer["SIM_MONIT Container (Single Image)"]
        Gin["Go Gin HTTP REST API (:8080)"]
        StaticServe["Static File Server (/dist)"]
        Scheduler["Worker: Polling Scheduler (10s/30s/60s/300s)"]
        Aggregator["Worker: Hourly & Daily Aggregator"]
        Purger["Worker: Auto-Purge Old Metrics"]
        DB[("Embedded SQLite (WAL Mode)\nmonitoring.db")]
    end

    subgraph Targets["Target Infrastructure (Agentless)"]
        T1["Linux Servers (SSH Agentless)"]
        T2["Websites & APIs (HTTP/HTTPS)"]
        T3["Databases & Ports (TCP Dial)"]
    end

    UI <-->|HTTP / JSON| Traefik
    Traefik <--> Gin
    Gin --> StaticServe
    Gin <--> DB
    Scheduler -->|Collect Metrics| Targets
    Scheduler -->|Insert Raw| DB
    Aggregator -->|Rollup Data| DB
    Purger -->|Clean Old Data| DB
```

---

## 📂 Project Structure

```text
sim_monit/
├── Dockerfile                               # Multi-stage Docker build (Vue 3 + Go)
├── docker-compose.yml                       # Docker Compose configuration (Traefik)
├── .env.example                             # Environment variable template
├── main.go                                  # Backend application entry point
├── go.mod / go.sum                          # Go module dependencies
├── docs/                                    # README screenshots & visual assets
├── server/                                  # Backend source code (Go)
│   ├── alert/                               # Telegram Bot API notification engine
│   ├── collector/                           # SSH, HTTP, & TCP agentless collectors
│   ├── config/                              # Environment config loader
│   ├── db/                                  # SQLite connection & WAL schema migration
│   ├── handlers/                            # Auth, Target, Metric, Notification handlers
│   ├── middleware/                          # JWT, CORS, Rate-Limit, & Security Headers
│   ├── models/                              # Target, Metric, Incident, Notification models
│   ├── routes/                              # Gin REST API routes & SPA static fallback
│   └── worker/                              # Scheduler, Aggregator, & Purger workers
└── frontend/                                # Frontend source code (Vue 3)
    ├── package.json                         # Vite, Vue, Tailwind, Pinia dependencies
    ├── vite.config.js                       # Dev server proxy to port 8080
    ├── tailwind.config.js                   # Midnight Observatory design tokens
    └── src/
        ├── views/                           # LoginView, RegisterView, DashboardView
        ├── components/                      # SidebarNavigation, Topbar, StatusBanner,
        │                                    # InfrastructurePulse, StatCard, ChartArea,
        │                                    # ServiceMatrix, IncidentCard, Modals
        ├── stores/                          # Pinia stores (auth, monitor, theme)
        └── router/                          # Vue Router & Auth Guards
```

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `8080` | Port where the Go backend listens |
| `DB_PATH` | `./monitoring.db` | Path to the SQLite database file |
| `JWT_SECRET` | `super_secret_...` | Secret key used for signing JWT tokens |
| `STATIC_DIR` | `./frontend/dist` | Path to the compiled Vue frontend static directory |
| `GIN_MODE` | `debug` | Gin mode: `debug` for local dev, `release` for production |
| `ALLOWED_ORIGINS` | `http://localhost:3000,...` | Comma-separated CORS origin whitelist |

---

## 🚀 Getting Started — Non-Docker

### Prerequisites:
- **Go**: version 1.22 or newer ([Download Go](https://go.dev/dl/))
- **Node.js**: version 18 or 20+ ([Download Node.js](https://nodejs.org/))

---

### Option A: Development Mode (Hot-Reload)

In this mode, the Go backend runs on port `8080` and the Vite dev server runs on port `3000` with hot-reload. API requests from Vite are automatically proxied to the Go backend.

#### 1. Start the Backend (Terminal 1):
```bash
# Copy environment config
cp .env.example .env

# Download Go dependencies
go mod download

# Run the Go server
go run main.go
```
> Backend API will listen on: `http://localhost:8080`

#### 2. Start the Frontend (Terminal 2):
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```
> Open your browser at: **`http://localhost:3000`**

---

### Option B: Standalone Single Binary

Build the frontend into static assets first, then let the Go backend serve both the REST API and the dashboard UI on a single port (`8080`).

#### 1. Build Frontend:
```bash
cd frontend
npm install
npm run build
cd ..
```
Compiled assets will be placed in `frontend/dist/`.

#### 2. Run Backend:
```bash
# Ensure GIN_MODE=release in .env or run directly:
go run main.go
```
Or compile into a standalone binary:
```bash
# Linux / macOS:
go build -ldflags="-s -w" -o sim_monit main.go
./sim_monit

# Windows PowerShell:
go build -ldflags="-s -w" -o sim_monit.exe main.go
.\sim_monit.exe
```
> Access the application directly at: **`http://localhost:8080`**

---

## 🐳 Getting Started — Docker

SIM_MONIT uses an efficient **Multi-stage Dockerfile**:
1. **Stage 1 (Node.js)**: Compiles the Vue 3 frontend assets.
2. **Stage 2 (Golang)**: Compiles a static Go binary without CGO.
3. **Stage 3 (Alpine Linux)**: Packages only the binary and static assets into a minimal final image.

---

### Option 1: Docker Compose with Traefik (Production VPS)

Recommended for production VPS deployments running Traefik v2.11 with an external `web` network.

1. **Ensure the external Traefik network exists:**
   ```bash
   docker network create web
   ```

2. **Pre-create the SQLite database file on the host** (prevents Docker from creating a directory):
   ```bash
   touch monitoring.db
   chmod 666 monitoring.db
   ```

3. **Update the domain in `docker-compose.yml`:**
   Replace `monitor.siberhub.id` with your own domain/subdomain:
   ```yaml
   labels:
     - "traefik.enable=true"
     - "traefik.http.routers.monitoring.rule=Host(`monitor.yourdomain.com`)"
     - "traefik.http.routers.monitoring.entrypoints=websecure"
     - "traefik.http.routers.monitoring.tls.certresolver=myresolver"
   ```

4. **Build & start the container:**
   ```bash
   docker compose up -d --build
   ```

5. **Check logs & status:**
   ```bash
   docker compose logs -f
   ```

---

### Option 2: Docker Standalone (Direct Port Binding)

If you want to run the container directly on a local server or VPS without Traefik:

#### Using Docker CLI:
```bash
# 1. Pre-create database file
touch monitoring.db

# 2. Build image
docker build -t sim_monit:latest .

# 3. Run container on port 8080
docker run -d \
  --name sim_monit_app \
  -p 8080:8080 \
  -v $(pwd)/monitoring.db:/app/monitoring.db \
  -v ~/.ssh:/root/.ssh:ro \
  -e JWT_SECRET=replace_with_a_strong_random_secret \
  --restart unless-stopped \
  sim_monit:latest
```

#### Or using `docker-compose.override.yml`:
```yaml
version: '3.8'

services:
  monitoring:
    build: .
    container_name: server_monitoring_app
    restart: unless-stopped
    ports:
      - "8080:8080"
    environment:
      - PORT=8080
      - DB_PATH=/app/monitoring.db
      - JWT_SECRET=replace_with_a_strong_random_secret
      - GIN_MODE=release
    volumes:
      - ./monitoring.db:/app/monitoring.db
      - ~/.ssh:/root/.ssh:ro
```
Run with:
```bash
docker compose up -d --build
```
> Access the dashboard at **`http://localhost:8080`** or **`http://<SERVER-IP>:8080`**.

---

## 📡 API Reference

All API routes are protected by JWT Middleware except public `/api/auth/*` endpoints.

### 🔑 Authentication
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user account |
| `POST` | `/api/auth/login` | Authenticate user and return JWT token |
| `POST` | `/api/auth/logout` | Logout user session |
| `GET` | `/api/auth/me` | Get current authenticated user profile |

### 🎯 Target Management
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/targets` | List all monitoring targets owned by user |
| `POST` | `/api/targets` | Create a new monitoring target |
| `GET` | `/api/targets/:id` | Get details for a specific target |
| `PUT` | `/api/targets/:id` | Update target configuration |
| `DELETE` | `/api/targets/:id` | Delete a target (with optional `?purge_history=true`) |
| `POST` | `/api/targets/test-connection` | Validate target connectivity (SSH/HTTP/TCP) before saving |

### 📊 Metrics & Analytics
| Method | Endpoint | Query Param | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/targets/:id/metrics` | `range=1h\|24h\|7d\|mtd\|ytd\|custom` | Fetch time-series data points (raw / hourly / daily) |
| `GET` | `/api/targets/:id/stats` | `range=...` | Fetch summary stats (uptime %, latency, CPU/RAM/Disk, port matrix) |
| `GET` | `/api/targets/:id/incidents` | - | Fetch downtime incident history (active vs resolved) |

### 📢 Telegram Notification Settings
| Method | Endpoint | Payload | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications/telegram` | - | Get Telegram bot token (masked), mode, and chat IDs |
| `PUT` | `/api/notifications/telegram` | `{ telegram_enabled, telegram_bot_token, telegram_mode, telegram_chat_id, target_mappings }` | Save Telegram notification settings |
| `POST` | `/api/notifications/telegram/test` | `{ bot_token, chat_id }` | Send a test verification message to Telegram |

---

## 🔧 Troubleshooting & Tips

<details>
<summary><b>1. SQLite "Database is locked" error</b></summary>

SQLite is configured with **WAL (Write-Ahead Logging)** mode by default:
```sql
PRAGMA journal_mode=WAL;
PRAGMA busy_timeout=5000;
```
When mounting `monitoring.db` from a host into Docker, ensure the host file is readable and writable by the container user (`chmod 666 monitoring.db`).
</details>

<details>
<summary><b>2. SSH target connection fails (Permission Denied)</b></summary>

- When using **SSH Key** authentication, make sure the private key is mounted and accessible (`-v ~/.ssh:/root/.ssh:ro` in Docker).
- Ensure the target Linux user has permission to run standard commands: `uptime`, `free -m`, `df -h`, and `top -bn1`.
</details>

<details>
<summary><b>3. Docker Compose error: "network web declared as external, but could not be found"</b></summary>

If you are not running Traefik or haven't created the `web` network yet, create it first:
```bash
docker network create web
```
Or use [Option 2: Docker Standalone](#option-2-docker-standalone-direct-port-binding) without Traefik.
</details>

---

<p align="center">
  Built with ❤️ for lightweight, reliable, and clean infrastructure observability.
</p>

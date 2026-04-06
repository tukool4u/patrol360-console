# Patrol360 Console

Internal admin portal for managing Patrol360 ski patrol organizations. Provides a single-pane view of patrol accounts, subscriptions, adoption metrics, patroller records, and notification health.

## Architecture

```
Client (React 19 / Vite / MUI 7)  →  Server (Express 5)  →  Firestore (patrol360-console)
                                                           →  Firestore (patrol-core, read-only)
                                                           →  Twilio (monitoring)
                                                           →  HubSpot (CRM sync)
                                                           →  New Relic (NRQL metrics)
```

- **Client** — React SPA with Firebase Auth (email + TOTP MFA), served by nginx in production
- **Server** — Express REST API on port 4000, protected by 3-layer super-admin auth (custom claim + UID allowlist + MFA)
- **Firebase** — Two Firestore projects: `patrol360-console` (console data) and `patrol-core` (read-only cross-project access)

## Features

| Route | Description |
|-------|-------------|
| `/dashboard` | System health and business metrics overview |
| `/patrols` | Patrol account CRUD, suspend/activate, trial management |
| `/patrols/:id` | Patrol detail with edit, HubSpot sync, trial extension |
| `/adoption` | Feature adoption scorecard across all patrols |
| `/adoption/:id` | Per-patrol adoption breakdown |
| `/patrollers` | Patroller search with auth actions (disable, reset password) |
| `/monitoring` | SMS, voice, and push notification delivery metrics |

## Tech Stack

| Layer | Stack |
|-------|-------|
| Client | React 19, Vite 8, MUI 7, React Router 7, Firebase Auth 12, Luxon |
| Server | Node.js 22, Express 5, Firebase Admin 13, node-cron, Winston |
| Testing | Server: Mocha + Chai + Sinon + Supertest / Client: Vitest + React Testing Library |
| CI/CD | GitHub Actions → Docker Hub → SSH deploy |

## Prerequisites

- Node.js 22+
- Docker & Docker Compose
- Firebase CLI (`firebase-tools`)
- Firebase emulator running (shared from `patrol360-api` or standalone)

## Local Development

### 1. Environment

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

Key variables:
- `SUPER_ADMIN_UID` — Firebase Auth UID of the super-admin user
- `VITE_FIREBASE_CONFIG` — base64-encoded Firebase client config
- Integration keys (Twilio, HubSpot, New Relic) — optional, features degrade gracefully

### 2. Firebase Emulator

The console shares the Firebase emulator from `patrol360-api`. Start it there first, or run standalone:

```bash
firebase emulators:start
```

Emulator ports: Auth `9099`, Firestore `8080`, UI `4000`

### 3. Set Super-Admin Claim

After creating a user in the emulator:

```bash
FIREBASE_AUTH_EMULATOR_HOST=localhost:9099 node scripts/set-super-admin.js <uid>
```

### 4. Docker Compose

```bash
docker compose --profile dev up -d
```

- Client: http://localhost:5400
- Server: http://localhost:4001
- Source files are volume-mounted — edits are picked up automatically (restart container if HMR doesn't sync)

### 5. Without Docker

```bash
# Terminal 1 — server
cd server && npm ci && npm run dev

# Terminal 2 — client
cd client && npm ci && npm start
```

## Testing

```bash
# Server (Mocha + coverage)
cd server && npm test

# Client (Vitest)
cd client && npm test
```

## Production

### Docker Images

| Image | Description |
|-------|-------------|
| `macronerd/p360-console-server` | Express API (non-root user, health check on `/health`) |
| `macronerd/p360-console-client` | nginx serving the built SPA |

The client image requires build args:
- `VITE_API_ENDPOINT` — production API URL
- `VITE_FIREBASE_CONFIG` — base64-encoded Firebase client config

### CI/CD

- **PR opened** → build + push `:staging` images → SSH deploy to staging
- **Push to main** → promote server, rebuild client → SSH deploy to production

### Server Environment

See `.env.example` for required variables. The server needs two Firebase service account keys:
- `console-firebase.json` — Firestore access for the `patrol360-console` project
- `patrol-core.json` — read-only Firestore access for the `patrol-core` project

## API Routes

All routes require super-admin authentication (`Authorization: Bearer <firebase-id-token>`).

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/patrols` | List patrols (filterable by status) |
| POST | `/api/v1/patrols` | Create patrol |
| GET | `/api/v1/patrols/:id` | Get patrol |
| PUT | `/api/v1/patrols/:id` | Update patrol |
| POST | `/api/v1/patrols/:id/suspend` | Suspend patrol |
| POST | `/api/v1/patrols/:id/activate` | Activate patrol |
| POST | `/api/v1/patrols/:id/extend` | Extend trial |
| GET | `/api/v1/dashboard/health` | System health metrics |
| GET | `/api/v1/dashboard/business` | Business metrics |
| GET | `/api/v1/adoption/overview` | Adoption scorecard |
| GET | `/api/v1/patrols/:id/adoption` | Patrol adoption detail |
| GET | `/api/v1/patrollers/search?q=` | Search patrollers |
| GET | `/api/v1/patrollers/:uid` | Get patroller |
| PUT | `/api/v1/patrollers/:uid` | Update patroller |
| GET | `/api/v1/monitoring/sms` | SMS delivery metrics |
| GET | `/api/v1/monitoring/voice` | Voice delivery metrics |
| GET | `/api/v1/monitoring/push` | Push delivery metrics |
| POST | `/api/v1/hubspot/sync/:id` | Sync patrol to HubSpot |
| GET | `/health` | Health check (unauthenticated) |

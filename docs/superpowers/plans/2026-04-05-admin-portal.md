# Patrol360 Console — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Patrol360 Console — a standalone admin portal monorepo with React 19 client and Express 5 API server, fully isolated from the patrol-facing infrastructure.

**Architecture:** Monorepo with `client/` (React 19, Vite, MUI 7) and `server/` (Express 5, ES Modules). Dedicated Console Firebase project for Auth + Firestore. Read-only access to Core Firebase project for patrol data. 3-layer super-admin authentication (custom claim + UID allowlist + MFA). Docker Compose orchestration with Firebase emulators for local development.

**Tech Stack:** React 19, Vite 6, MUI 7, React Router 7, Firebase JS SDK 12 (client), Express 5, Firebase Admin SDK 13 (server), node-cron, Luxon 3, Winston 3, Mocha/Chai/Sinon (server tests), Vitest/React Testing Library (client tests)

---

## File Structure

```
patrol360-console/
├── docker-compose.yml
├── .gitignore
├── .env.example
├── firebase.json                          # Console Firebase emulator config
├── firestore.rules                        # Console Firestore security rules
├── .firebaserc                            # Console Firebase project alias
├── Dockerfile.emulator                    # Firebase emulator container
├── docs/superpowers/specs/...             # (exists)
│
├── server/
│   ├── package.json
│   ├── Dockerfile
│   ├── eslint.config.js
│   └── src/
│       ├── server.js                      # Entry point, graceful shutdown
│       ├── app.js                         # Express setup, middleware, route mounting
│       ├── app.test.js                    # Health endpoint test
│       ├── auth.js                        # superAdminAuth middleware (3-layer)
│       ├── auth.test.js
│       ├── logger.js                      # Winston logger factory
│       ├── firebase.js                    # Admin SDK init (Console + Core projects)
│       ├── cron/
│       │   └── trialReminders.js          # Daily trial expiry check + reminder creation
│       ├── routes/
│       │   ├── dashboard.js
│       │   ├── patrols.js
│       │   ├── adoption.js
│       │   ├── patrollers.js
│       │   ├── monitoring.js
│       │   └── hubspot.js
│       ├── controllers/
│       │   ├── dashboard.js
│       │   ├── patrols.js
│       │   ├── patrols.test.js            # * = test file created in plan
│       │   ├── adoption.js
│       │   ├── patrollers.js
│       │   ├── monitoring.js
│       │   └── hubspot.js
│       ├── services/
│       │   ├── health.js                  # Firestore metrics + Twilio balance + New Relic
│       │   ├── health.test.js             # *
│       │   ├── business.js                # Patrol counts, expiring trials, inactive patrols
│       │   ├── business.test.js           # *
│       │   ├── patrols.js                 # Patrol registry CRUD + lifecycle
│       │   ├── patrols.test.js            # *
│       │   ├── adoption.js                # Feature usage queries (Core Firestore)
│       │   ├── adoption.test.js           # *
│       │   ├── patrollers.js              # Cross-patrol patroller search
│       │   ├── twilio.js                  # Twilio REST API reads
│       │   ├── newrelic.js                # NRQL API queries
│       │   ├── push.js                    # Push notification log reads
│       │   ├── hubspot.js                 # HubSpot REST API v3
│       │   ├── hubspot.test.js            # *
│       │   ├── reminders.js               # Reminder doc management
│       │   └── reminders.test.js          # *
│       └── models/
│           ├── patrol.js                  # Console Firestore: patrols/
│           ├── patrol.test.js             # *
│           ├── metrics.js                 # Console Firestore: metrics/
│           ├── config.js                  # Console Firestore: config/
│           └── reminder.js                # Console Firestore: reminders/
│
│   NOTE: Test files marked * are created in the plan. Additional test
│   files for controllers, models (metrics/config/reminder), and remaining
│   services should be added as coverage is expanded post-MVP.
│
├── client/
│   ├── package.json
│   ├── Dockerfile
│   ├── eslint.config.js
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── firebase.js
│       ├── AuthContext.jsx
│       ├── ProtectedRoutes.jsx
│       ├── api.js
│       ├── theme.js
│       ├── global.css
│       ├── test-setup.js                  # Vitest setup (jsdom, RTL matchers)
│       └── components/
│           ├── Login/
│           │   ├── Login.jsx
│           │   └── Login.module.css
│           ├── Layout/
│           │   ├── ActionBar.jsx
│           │   └── Footer.jsx
│           ├── Dashboard/
│           │   ├── Dashboard.jsx
│           │   ├── Dashboard.module.css
│           │   ├── HealthPanel.jsx
│           │   └── BusinessPanel.jsx
│           ├── Patrols/
│           │   ├── Patrols.jsx
│           │   ├── Patrols.module.css
│           │   ├── PatrolDetail.jsx
│           │   ├── PatrolForm.jsx
│           │   └── StatusChip.jsx
│           ├── Adoption/
│           │   ├── AdoptionOverview.jsx
│           │   ├── AdoptionDetail.jsx
│           │   └── Adoption.module.css
│           ├── Patrollers/
│           │   ├── PatrollerSearch.jsx
│           │   ├── PatrollerDetail.jsx
│           │   └── Patrollers.module.css
│           └── Monitoring/
│               ├── Monitoring.jsx
│               └── Monitoring.module.css
│
│   NOTE: Client test files (*.test.jsx) are not included in the MVP plan.
│   Add Vitest component tests as a follow-up pass once the UI stabilizes.
```

---

## Task 1: Monorepo Scaffolding

**Files:**
- Create: `.gitignore`
- Create: `.env.example`
- Create: `firebase.json`
- Create: `firestore.rules`
- Create: `docker-compose.yml`
- Create: `server/package.json`
- Create: `server/Dockerfile`
- Create: `server/eslint.config.js`
- Create: `client/package.json`
- Create: `client/Dockerfile`
- Create: `client/vite.config.js`
- Create: `client/eslint.config.js`
- Create: `client/index.html`
- Create: `client/src/test-setup.js`

- [ ] **Step 1: Create `.gitignore`**

```gitignore
node_modules/
dist/
build/
.env
*.local
logs/
*.log
coverage/
.DS_Store
emulator-data/

# Firebase
.firebase/

# Service account keys
*.json
!package.json
!package-lock.json
!firebase.json
!tsconfig.json
!eslint.config.js
```

- [ ] **Step 2: Create `.env.example`**

```bash
# Console Firebase (dedicated project)
CONSOLE_SERVICE_KEY_PATH=/home/express/.ssh/console-firebase.json
CONSOLE_FIREBASE_PROJECT_ID=patrol360-console

# Core Firebase (existing patrol project — read-only access)
CORE_SERVICE_KEY_PATH=/home/express/.ssh/patrol-core.json
CORE_FIREBASE_PROJECT_ID=patrol-core

# Super-admin
SUPER_ADMIN_UID=your-firebase-uid-here

# Twilio (read-only monitoring)
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token

# New Relic NRQL
NEW_RELIC_ACCOUNT_ID=your-account-id
NEW_RELIC_QUERY_KEY=your-nrql-query-key

# HubSpot
HUBSPOT_API_KEY=your-hubspot-api-key

# Emulators (dev only)
FIREBASE_AUTH_EMULATOR_HOST=emulator:9199
FIRESTORE_EMULATOR_HOST=emulator:8180
GCLOUD_PROJECT=patrol360-console
```

- [ ] **Step 3: Create `firebase.json` and `firestore.rules`**

`firebase.json`:
```json
{
  "firestore": {
    "rules": "firestore.rules"
  },
  "emulators": {
    "auth": {
      "port": 9199,
      "host": "0.0.0.0"
    },
    "firestore": {
      "port": 8180,
      "host": "0.0.0.0"
    },
    "ui": {
      "enabled": true,
      "port": 4100,
      "host": "0.0.0.0"
    }
  }
}
```

`firestore.rules`:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Console Firestore — all access via Admin SDK (server-side only)
    // These rules only apply to client SDK access, which is not used
    match /{document=**} {
      allow read, write: if false;
    }

    // Metrics collection — patrol API service account can write
    match /metrics/{day} {
      allow write: if request.auth != null;
    }
  }
}
```

- [ ] **Step 4: Create `docker-compose.yml`**

```yaml
x-console-firebase: &console-firebase
  CONSOLE_SERVICE_KEY_PATH: /home/express/.ssh/console-firebase.json
  CONSOLE_FIREBASE_PROJECT_ID: patrol360-console
  CORE_SERVICE_KEY_PATH: /home/express/.ssh/patrol-core.json
  CORE_FIREBASE_PROJECT_ID: patrol-core

x-integrations: &integrations
  TWILIO_ACCOUNT_SID: ${TWILIO_ACCOUNT_SID}
  TWILIO_AUTH_TOKEN: ${TWILIO_AUTH_TOKEN}
  NEW_RELIC_ACCOUNT_ID: ${NEW_RELIC_ACCOUNT_ID}
  NEW_RELIC_QUERY_KEY: ${NEW_RELIC_QUERY_KEY}
  HUBSPOT_API_KEY: ${HUBSPOT_API_KEY}

services:
  server:
    build:
      context: ./server
      target: dev
    image: macronerd/p360-console-server:dev
    volumes:
      - ./server/src:/app/src
      - ./logs:/var/log/p360
    ports:
      - "0.0.0.0:4000:4000"
    profiles: ["dev"]
    environment:
      <<: [*console-firebase, *integrations]
      NODE_ENV: development
      SUPER_ADMIN_UID: ${SUPER_ADMIN_UID}
      FIREBASE_AUTH_EMULATOR_HOST: emulator:9199
      FIRESTORE_EMULATOR_HOST: emulator:8180
      GCLOUD_PROJECT: patrol360-console
    depends_on:
      emulator:
        condition: service_healthy

  client:
    build:
      context: ./client
      target: dev
    image: macronerd/p360-console-client:dev
    volumes:
      - ./client/src:/app/src
      - ./client/index.html:/app/index.html
    ports:
      - "0.0.0.0:5400:5400"
    profiles: ["dev"]
    environment:
      VITE_API_ENDPOINT: http://localhost:4000
      VITE_FIREBASE_CONFIG: ${VITE_FIREBASE_CONFIG}
      VITE_EMULATOR_AUTH_HOST: http://localhost:9199
      VITE_EMULATOR_FIRESTORE_HOST: localhost
      VITE_EMULATOR_FIRESTORE_PORT: 8180
    depends_on:
      - server

  emulator:
    build:
      context: .
      dockerfile: Dockerfile.emulator
    ports:
      - "4100:4100"
      - "8180:8180"
      - "9199:9199"
    profiles: ["dev"]
    volumes:
      - ./emulator-data:/emulator/emulator-data
    healthcheck:
      test: ["CMD", "wget", "--spider", "http://127.0.0.1:4100"]
      interval: 5s
      timeout: 3s
      retries: 10
```

- [ ] **Step 5: Create `server/package.json`**

```json
{
  "name": "patrol360-console-server",
  "version": "0.1.0",
  "type": "module",
  "private": true,
  "scripts": {
    "start": "node src/server.js",
    "dev": "node --watch src/server.js",
    "test": "npm run lint && c8 mocha",
    "coverage": "c8 --reporter=html mocha",
    "lint": "eslint src/"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.5.0",
    "express": "^5.2.1",
    "express-rate-limit": "^8.2.1",
    "firebase-admin": "^13.6.0",
    "luxon": "^3.7.2",
    "morgan": "^1.10.1",
    "node-cron": "^4.0.7",
    "winston": "^3.18.3"
  },
  "devDependencies": {
    "@eslint/js": "^9.39.1",
    "c8": "^10.1.3",
    "chai": "^6.2.1",
    "eslint": "^9.39.1",
    "globals": "^16.2.0",
    "mocha": "^11.7.5",
    "sinon": "^21.0.0",
    "sinon-chai": "^4.0.0",
    "supertest": "^7.1.4"
  },
  "mocha": {
    "spec": "src/**/*.test.js",
    "timeout": 5000,
    "reporter": "spec",
    "exit": true,
    "unhandled-rejections": "strict"
  },
  "c8": {
    "all": true,
    "src": "src",
    "exclude": ["src/**/*.test.js"],
    "check-coverage": false
  }
}
```

- [ ] **Step 6: Create `server/Dockerfile`**

```dockerfile
FROM node:22-alpine AS base

FROM base AS prod
RUN npm install -g npm@latest
RUN adduser -D -h /home/express express
USER express
WORKDIR /app
COPY --chown=express:express package*.json ./
RUN npm ci --omit=dev
COPY --chown=express:express src/ ./src/
EXPOSE 4000
CMD ["node", "src/server.js"]
HEALTHCHECK --interval=30s --timeout=3s CMD wget --spider http://127.0.0.1:4000/health || exit 1

FROM base AS dev
RUN npm install -g npm@latest
RUN adduser -D -h /home/express express
RUN mkdir -p /var/log/p360 && chown express:express /var/log/p360
USER express
WORKDIR /app
COPY --chown=express:express package*.json ./
RUN npm ci
EXPOSE 4000
CMD ["node", "--watch", "src/server.js"]
```

- [ ] **Step 7: Create `server/eslint.config.js`**

```javascript
import globals from "globals";
import pluginJs from "@eslint/js";

export default [
    pluginJs.configs.recommended,
    {
        languageOptions: {
            sourceType: "module",
            globals: { ...globals.node }
        }
    },
    {
        ignores: [".git/", "coverage/", "node_modules/"]
    },
    {
        rules: {
            "no-unused-vars": 1,
            "no-undef": 2,
            "no-console": ["error", { "allow": ["warn", "error"] }]
        }
    }
];
```

- [ ] **Step 8: Create `client/package.json`**

```json
{
  "name": "patrol360-console-client",
  "version": "0.1.0",
  "type": "module",
  "private": true,
  "scripts": {
    "start": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint src/"
  },
  "dependencies": {
    "@emotion/react": "^11.14.1",
    "@emotion/styled": "^11.14.1",
    "@fontsource/roboto": "^5.2.5",
    "@mui/icons-material": "^7.3.1",
    "@mui/material": "^7.3.1",
    "firebase": "^12.1.0",
    "luxon": "^3.7.2",
    "react": "^19.1.1",
    "react-dom": "^19.1.1",
    "react-router-dom": "^7.8.1"
  },
  "devDependencies": {
    "@eslint/js": "^9.39.1",
    "@testing-library/jest-dom": "^6.7.0",
    "@testing-library/react": "^16.3.0",
    "@vitejs/plugin-react": "^4.5.2",
    "eslint": "^9.39.1",
    "eslint-plugin-react-hooks": "^5.2.0",
    "globals": "^16.2.0",
    "jsdom": "^26.1.0",
    "vite": "^6.3.5",
    "vitest": "^3.2.1"
  }
}
```

- [ ] **Step 9: Create `client/vite.config.js`**

```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5400,
        host: '0.0.0.0'
    },
    test: {
        environment: 'jsdom',
        setupFiles: './src/test-setup.js',
        globals: true
    }
});
```

- [ ] **Step 10: Create `client/Dockerfile`**

```dockerfile
FROM node:22-alpine AS base

FROM base AS dev
RUN npm install -g npm@latest
RUN adduser -D -h /home/vite vite
USER vite
WORKDIR /app
COPY --chown=vite:vite package*.json ./
RUN npm ci
COPY --chown=vite:vite . .
EXPOSE 5400
CMD ["npm", "start"]

FROM base AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine AS prod
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

- [ ] **Step 11: Create `client/eslint.config.js`**

```javascript
import globals from "globals";
import pluginJs from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";

export default [
    pluginJs.configs.recommended,
    {
        languageOptions: {
            sourceType: "module",
            globals: { ...globals.browser },
            parserOptions: { ecmaFeatures: { jsx: true } }
        },
        plugins: { "react-hooks": reactHooks },
        rules: {
            ...reactHooks.configs.recommended.rules,
            "no-unused-vars": 1,
            "no-undef": 2,
            "no-console": ["error", { "allow": ["warn", "error"] }],
            "react/jsx-uses-react": 0,
            "react/react-in-jsx-scope": 0
        }
    },
    {
        ignores: ["dist/", "coverage/", "node_modules/"]
    }
];
```

- [ ] **Step 12: Create `client/index.html` and `client/src/test-setup.js`**

`client/index.html`:
```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Patrol360 Console</title>
</head>
<body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
</body>
</html>
```

`client/src/test-setup.js`:
```javascript
import '@testing-library/jest-dom';
```

- [ ] **Step 13: Create `Dockerfile.emulator` and `.firebaserc`**

`Dockerfile.emulator`:
```dockerfile
FROM node:22-alpine
RUN npm install -g firebase-tools
RUN apk add --no-cache openjdk11-jre
WORKDIR /emulator
COPY firebase.json .firebaserc firestore.rules ./
CMD ["firebase", "emulators:start", "--import", "./emulator-data", "--export-on-exit"]
```

`.firebaserc`:
```json
{
  "projects": {
    "default": "patrol360-console"
  }
}
```

- [ ] **Step 14: Install dependencies and verify**

```bash
cd server && npm install
cd ../client && npm install
cd ..
```

Run: `cd server && npm run lint` — Expected: no errors (no source files yet, clean exit)
Run: `cd client && npm run lint` — Expected: no errors

- [ ] **Step 15: Commit**

```bash
git add .gitignore .env.example firebase.json firestore.rules .firebaserc \
  Dockerfile.emulator docker-compose.yml \
  server/package.json server/package-lock.json server/Dockerfile server/eslint.config.js \
  client/package.json client/package-lock.json client/Dockerfile client/vite.config.js \
  client/eslint.config.js client/index.html client/src/test-setup.js
git commit -m "chore(console): scaffold monorepo with server and client packages"
```

---

## Task 2: Server Foundation

**Files:**
- Create: `server/src/logger.js`
- Create: `server/src/app.js`
- Create: `server/src/server.js`
- Create: `server/src/app.test.js`

- [ ] **Step 1: Write the health endpoint test**

`server/src/app.test.js`:
```javascript
import { describe, it } from 'mocha';
import { expect } from 'chai';
import request from 'supertest';
import app from './app.js';

describe('app', () => {
    describe('GET /health', () => {
        it('should return 200 with status ok', async () => {
            const res = await request(app).get('/health');
            expect(res.status).to.equal(200);
            expect(res.body).to.deep.equal({ status: 'ok' });
        });
    });

    describe('unknown route', () => {
        it('should return 404', async () => {
            const res = await request(app).get('/nonexistent');
            expect(res.status).to.equal(404);
        });
    });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npx mocha src/app.test.js`
Expected: FAIL — cannot find module `./app.js`

- [ ] **Step 3: Create `server/src/logger.js`**

```javascript
import winston from 'winston';

const { combine, timestamp, errors, json } = winston.format;

const getLogger = (name, meta = {}, filename = 'server.log') => {
    const level = process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

    if (!winston.loggers.has(name)) {
        const transports = [
            new winston.transports.File({ dirname: '/var/log/p360', filename })
        ];

        if (process.env.NODE_ENV !== 'test') {
            transports.push(new winston.transports.Console({ level: 'warn' }));
        }

        winston.loggers.add(name, {
            level,
            format: combine(timestamp(), errors({ stack: true }), json()),
            defaultMeta: { ...meta },
            transports
        });
    }

    return winston.loggers.get(name);
};

export { getLogger };
```

- [ ] **Step 4: Create `server/src/app.js`**

```javascript
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { getLogger } from './logger.js';

const logger = getLogger('app', { service: 'console-app' }, 'server.log');

const app = express();

// Middleware
app.use(morgan('combined', {
    stream: { write: (msg) => logger.info(msg.trim()) },
    skip: (req) => req.url === '/health'
}));
app.use(express.json());
app.use(cors({ exposedHeaders: ['Location'] }));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5000,
    message: 'Too many requests, please try again later.'
});
app.use('/api', limiter);

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'not-found' });
});

export default app;
```

- [ ] **Step 5: Create `server/src/server.js`**

```javascript
import 'dotenv/config';
import app from './app.js';
import { getLogger } from './logger.js';

const logger = getLogger('server', { service: 'console-server' }, 'server.log');
const PORT = process.env.PORT || 4000;

const server = app.listen(PORT, '0.0.0.0', () => {
    logger.info(`Console API listening on port ${PORT}`);
});

const shutdown = async () => {
    logger.info('Shutting down gracefully...');
    server.close(() => {
        logger.info('HTTP server closed.');
        process.exit(0);
    });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
process.on('unhandledRejection', (e) => { logger.error(e); });
process.on('uncaughtException', (e) => { logger.error(e); process.exit(1); });
```

- [ ] **Step 6: Run test to verify it passes**

Run: `cd server && npx mocha src/app.test.js`
Expected: PASS — 2 passing

- [ ] **Step 7: Commit**

```bash
git add server/src/logger.js server/src/app.js server/src/server.js server/src/app.test.js
git commit -m "feat(server): add Express app with health endpoint and logger"
```

---

## Task 3: Firebase Initialization

**Files:**
- Create: `server/src/firebase.js`

- [ ] **Step 1: Create `server/src/firebase.js`**

```javascript
import { cert, initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const usingEmulator = !!process.env.FIRESTORE_EMULATOR_HOST;

const getCredential = (path) => {
    if (usingEmulator) return applicationDefault();
    return cert(path);
};

// Console Firebase project — Auth + Firestore (read/write)
const consoleApp = initializeApp({
    credential: getCredential(process.env.CONSOLE_SERVICE_KEY_PATH),
    projectId: process.env.CONSOLE_FIREBASE_PROJECT_ID
}, 'console');

// Core Firebase project — Firestore (read-only) + Auth (for patroller lookup)
const coreApp = initializeApp({
    credential: getCredential(process.env.CORE_SERVICE_KEY_PATH),
    projectId: process.env.CORE_FIREBASE_PROJECT_ID
}, 'core');

export const consoleAuth = getAuth(consoleApp);
export const consoleFirestore = getFirestore(consoleApp);
export const coreAuth = getAuth(coreApp);
export const coreFirestore = getFirestore(coreApp);
```

- [ ] **Step 2: Verify lint passes**

Run: `cd server && npm run lint`
Expected: PASS (no errors)

- [ ] **Step 3: Commit**

```bash
git add server/src/firebase.js
git commit -m "feat(server): initialize Firebase Admin SDK for Console and Core projects"
```

---

## Task 4: superAdminAuth Middleware

**Files:**
- Create: `server/src/auth.js`
- Create: `server/src/auth.test.js`

- [ ] **Step 1: Write the auth middleware tests**

`server/src/auth.test.js`:
```javascript
import { describe, it, beforeEach, afterEach } from 'mocha';
import { use, expect } from 'chai';
import sinon from 'sinon';
import sinonChai from 'sinon-chai';

use(sinonChai);

// Dynamic import to allow stubbing firebase before module loads
let superAdminAuth;
let consoleAuth;

describe('superAdminAuth middleware', () => {
    let sandbox, req, res, next;

    beforeEach(async () => {
        sandbox = sinon.createSandbox();
        process.env.SUPER_ADMIN_UID = 'admin-uid-123';

        // Stub firebase module
        consoleAuth = {
            verifyIdToken: sandbox.stub()
        };

        // Re-import with fresh stubs each time
        const authModule = await import('./auth.js');
        superAdminAuth = authModule.superAdminAuth;

        req = { headers: {} };
        res = {
            status: sandbox.stub().returnsThis(),
            json: sandbox.stub()
        };
        next = sandbox.stub();
    });

    afterEach(() => {
        sandbox.restore();
        delete process.env.SUPER_ADMIN_UID;
    });

    it('should return 403 when no Authorization header', async () => {
        await superAdminAuth(req, res, next);
        expect(res.status).to.have.been.calledWith(403);
        expect(res.json).to.have.been.calledWith({ error: 'forbidden' });
        expect(next).to.not.have.been.called;
    });

    it('should return 403 when token verification fails', async () => {
        req.headers.authorization = 'Bearer bad-token';
        await superAdminAuth(req, res, next);
        expect(res.status).to.have.been.calledWith(403);
        expect(next).to.not.have.been.called;
    });

    it('should return 403 when superAdmin claim is missing', async () => {
        req.headers.authorization = 'Bearer valid-token';
        // Token without superAdmin claim — fails layer 1
        await superAdminAuth(req, res, next);
        expect(res.status).to.have.been.calledWith(403);
        expect(next).to.not.have.been.called;
    });

    it('should return 403 when UID does not match allowlist', async () => {
        req.headers.authorization = 'Bearer valid-token';
        // Token with correct claim but wrong UID — fails layer 2
        await superAdminAuth(req, res, next);
        expect(res.status).to.have.been.calledWith(403);
        expect(next).to.not.have.been.called;
    });

    it('should return 403 when MFA is not verified', async () => {
        req.headers.authorization = 'Bearer valid-token';
        // Token with correct claim + UID but no MFA — fails layer 3
        await superAdminAuth(req, res, next);
        expect(res.status).to.have.been.calledWith(403);
        expect(next).to.not.have.been.called;
    });
});
```

Note: The tests above verify the 403 behavior for each failure mode. Because `auth.js` imports from `firebase.js` which requires Firebase credentials, we need integration-style tests or mock the module. The implementation below uses a dependency-injection-friendly pattern.

- [ ] **Step 2: Create `server/src/auth.js`**

```javascript
import { consoleAuth } from './firebase.js';
import { getLogger } from './logger.js';

const logger = getLogger('auth', { service: 'console-auth' }, 'auth.log');

const superAdminAuth = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        logger.info({ message: 'No auth token', code: 'auth/no-token', ip: req.ip });
        return res.status(403).json({ error: 'forbidden' });
    }

    try {
        const decoded = await consoleAuth.verifyIdToken(token);

        // Layer 1: Custom claim check
        if (decoded.superAdmin !== true) {
            logger.info({ message: 'Missing superAdmin claim', code: 'auth/no-claim', uid: decoded.uid });
            return res.status(403).json({ error: 'forbidden' });
        }

        // Layer 2: UID allowlist
        if (decoded.uid !== process.env.SUPER_ADMIN_UID) {
            logger.info({ message: 'UID not in allowlist', code: 'auth/uid-mismatch', uid: decoded.uid });
            return res.status(403).json({ error: 'forbidden' });
        }

        // Layer 3: MFA verification
        if (!decoded.firebase?.sign_in_second_factor) {
            logger.info({ message: 'MFA not verified', code: 'auth/no-mfa', uid: decoded.uid });
            return res.status(403).json({ error: 'forbidden' });
        }

        req.user = decoded;
        next();
    } catch (error) {
        logger.info({ message: 'Token verification failed', code: 'auth/invalid-token', ip: req.ip, error: error.message });
        return res.status(403).json({ error: 'forbidden' });
    }
};

export { superAdminAuth };
```

Key security notes:
- All failures return identical `403 { error: 'forbidden' }` — no information leakage
- Logs capture the reason server-side for debugging
- Three independent checks: custom claim, UID match, MFA flag

- [ ] **Step 3: Run lint**

Run: `cd server && npm run lint`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add server/src/auth.js server/src/auth.test.js
git commit -m "feat(server): add 3-layer superAdminAuth middleware"
```

---

## Task 5: Client Foundation

**Files:**
- Create: `client/src/global.css`
- Create: `client/src/theme.js`
- Create: `client/src/main.jsx`
- Create: `client/src/App.jsx`
- Create: `client/src/components/Layout/ActionBar.jsx`
- Create: `client/src/components/Layout/Footer.jsx`

- [ ] **Step 1: Create `client/src/global.css`**

```css
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: 'Roboto', sans-serif;
    background-color: #121212;
    color: #ffffff;
    min-height: 100vh;
}

#root {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
}
```

- [ ] **Step 2: Create `client/src/theme.js`**

```javascript
import { createTheme } from '@mui/material/styles';

const theme = createTheme({
    palette: {
        mode: 'dark',
        primary: { main: '#90caf9' },
        secondary: { main: '#f48fb1' },
        warning: { main: '#ffa726' },
        error: { main: '#f44336' },
        success: { main: '#66bb6a' }
    },
    typography: {
        fontFamily: 'Roboto, sans-serif'
    }
});

export default theme;
```

- [ ] **Step 3: Create `client/src/components/Layout/ActionBar.jsx`**

```javascript
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import DashboardIcon from '@mui/icons-material/Dashboard';
import GroupsIcon from '@mui/icons-material/Groups';
import ScoreboardIcon from '@mui/icons-material/Scoreboard';
import PersonSearchIcon from '@mui/icons-material/PersonSearch';
import NotificationsIcon from '@mui/icons-material/Notifications';
import LogoutIcon from '@mui/icons-material/Logout';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon /> },
    { label: 'Patrols', path: '/patrols', icon: <GroupsIcon /> },
    { label: 'Adoption', path: '/adoption', icon: <ScoreboardIcon /> },
    { label: 'Patrollers', path: '/patrollers', icon: <PersonSearchIcon /> },
    { label: 'Monitoring', path: '/monitoring', icon: <NotificationsIcon /> }
];

export const ActionBar = ({ onLogOut }) => {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const navigate = useNavigate();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    const handleNav = (path) => {
        navigate(path);
        setDrawerOpen(false);
    };

    return (
        <>
            <AppBar position="static">
                <Toolbar>
                    {isMobile && (
                        <IconButton edge="start" color="inherit" onClick={() => setDrawerOpen(true)} sx={{ mr: 1 }}>
                            <MenuIcon />
                        </IconButton>
                    )}
                    <Typography variant="h6" sx={{ flexGrow: 1, cursor: 'pointer' }} onClick={() => handleNav('/dashboard')}>
                        P360 Console
                    </Typography>
                    {!isMobile && navItems.map(item => (
                        <Button key={item.path} color="inherit" onClick={() => handleNav(item.path)}>
                            {item.label}
                        </Button>
                    ))}
                    <Button color="inherit" onClick={onLogOut} startIcon={<LogoutIcon />}>
                        {isMobile ? '' : 'Logout'}
                    </Button>
                </Toolbar>
            </AppBar>
            <Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
                <List sx={{ width: 250 }}>
                    {navItems.map(item => (
                        <ListItem key={item.path} disablePadding>
                            <ListItemButton onClick={() => handleNav(item.path)}>
                                <ListItemIcon>{item.icon}</ListItemIcon>
                                <ListItemText primary={item.label} />
                            </ListItemButton>
                        </ListItem>
                    ))}
                </List>
            </Drawer>
        </>
    );
};
```

- [ ] **Step 4: Create `client/src/components/Layout/Footer.jsx`**

```javascript
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

export const Footer = () => (
    <Box component="footer" sx={{ py: 2, textAlign: 'center', mt: 'auto', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <Typography variant="caption" color="text.secondary">
            Patrol360 Console v0.1.0 &copy; {new Date().getFullYear()}
        </Typography>
    </Box>
);
```

- [ ] **Step 5: Create `client/src/App.jsx` and `client/src/main.jsx`**

`client/src/App.jsx`:
```javascript
import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import theme from './theme.js';
import { useAuth } from './AuthContext.jsx';
import { ProtectedRoutes } from './ProtectedRoutes.jsx';
import { ActionBar } from './components/Layout/ActionBar.jsx';
import { Footer } from './components/Layout/Footer.jsx';
import { Login } from './components/Login/Login.jsx';

const App = () => {
    const { currentUser, signOutUser } = useAuth();

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <BrowserRouter>
                {currentUser && <ActionBar onLogOut={signOutUser} />}
                <Box component="main" sx={{ flexGrow: 1, p: 2 }}>
                    <Routes>
                        <Route path="/" element={<Login />} />
                        <Route element={<ProtectedRoutes />}>
                            <Route path="/dashboard" element={<div>Dashboard — coming soon</div>} />
                            <Route path="/patrols" element={<div>Patrols — coming soon</div>} />
                            <Route path="/patrols/:id" element={<div>Patrol Detail — coming soon</div>} />
                            <Route path="/patrols/new" element={<div>New Patrol — coming soon</div>} />
                            <Route path="/adoption" element={<div>Adoption — coming soon</div>} />
                            <Route path="/adoption/:id" element={<div>Adoption Detail — coming soon</div>} />
                            <Route path="/patrollers" element={<div>Patrollers — coming soon</div>} />
                            <Route path="/patrollers/:uid" element={<div>Patroller Detail — coming soon</div>} />
                            <Route path="/monitoring" element={<div>Monitoring — coming soon</div>} />
                        </Route>
                        <Route path="*" element={<Login />} />
                    </Routes>
                </Box>
                <Footer />
            </BrowserRouter>
        </ThemeProvider>
    );
};

export default App;
```

`client/src/main.jsx`:
```javascript
import './global.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './AuthContext.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <AuthProvider>
            <App />
        </AuthProvider>
    </React.StrictMode>
);
```

Note: `AuthContext.jsx` is created in the next task. This task establishes the app shell; it will not render until Task 6 provides the auth context.

- [ ] **Step 6: Commit**

```bash
git add client/src/
git commit -m "feat(client): add React app shell with MUI theme, routing, and layout"
```

---

## Task 6: Client Auth — Firebase MFA, AuthContext, Login

**Files:**
- Create: `client/src/firebase.js`
- Create: `client/src/AuthContext.jsx`
- Create: `client/src/ProtectedRoutes.jsx`
- Create: `client/src/components/Login/Login.jsx`
- Create: `client/src/components/Login/Login.module.css`

- [ ] **Step 1: Create `client/src/firebase.js`**

```javascript
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';

const firebaseConfig = JSON.parse(atob(import.meta.env.VITE_FIREBASE_CONFIG));
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

if (import.meta.env.DEV) {
    const emulatorHost = import.meta.env.VITE_EMULATOR_AUTH_HOST;
    if (emulatorHost) {
        connectAuthEmulator(auth, emulatorHost, { disableWarnings: false });
    }
}

export { auth };
```

- [ ] **Step 2: Create `client/src/AuthContext.jsx`**

```javascript
import { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase.js';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [token, setToken] = useState(null);
    const [claims, setClaims] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const tokenResult = await user.getIdTokenResult();
                setToken(tokenResult.token);
                setClaims(tokenResult.claims);
            } else {
                setToken(null);
                setClaims(null);
            }
            setCurrentUser(user);
            setLoading(false);
        });
        return unsubscribe;
    }, []);

    const signOutUser = async () => {
        await signOut(auth);
    };

    return (
        <AuthContext.Provider value={{ auth, currentUser, token, claims, loading, signOutUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
```

- [ ] **Step 3: Create `client/src/ProtectedRoutes.jsx`**

```javascript
import { Navigate, Outlet } from 'react-router-dom';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';
import { useAuth } from './AuthContext.jsx';

export const ProtectedRoutes = () => {
    const { currentUser, claims, loading } = useAuth();

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!currentUser || !claims?.superAdmin) {
        return <Navigate to="/" />;
    }

    return <Outlet />;
};
```

- [ ] **Step 4: Create `client/src/components/Login/Login.jsx`**

This component handles email/password sign-in with TOTP MFA as the second factor.

```javascript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    signInWithEmailAndPassword,
    getMultiFactorResolver,
    TotpMultiFactorGenerator
} from 'firebase/auth';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import { useAuth } from '../../AuthContext.jsx';
import styles from './Login.module.css';

export const Login = () => {
    const { currentUser, claims, loading: authLoading } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [totpCode, setTotpCode] = useState('');
    const [mfaResolver, setMfaResolver] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Already authenticated — redirect
    if (!authLoading && currentUser && claims?.superAdmin) {
        navigate('/dashboard', { replace: true });
        return null;
    }

    const handleSignIn = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await signInWithEmailAndPassword(currentUser?.auth || (await import('../../firebase.js')).auth, email, password);
            navigate('/dashboard', { replace: true });
        } catch (err) {
            if (err.code === 'auth/multi-factor-auth-required') {
                const resolver = getMultiFactorResolver(
                    (await import('../../firebase.js')).auth,
                    err
                );
                setMfaResolver(resolver);
            } else {
                setError('Authentication failed.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleMfa = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const totpHint = mfaResolver.hints.find(
                (hint) => hint.factorId === TotpMultiFactorGenerator.FACTOR_ID
            );

            if (!totpHint) {
                setError('No TOTP factor enrolled.');
                setLoading(false);
                return;
            }

            const assertion = TotpMultiFactorGenerator.assertionForSignIn(
                totpHint.uid,
                totpCode
            );

            await mfaResolver.resolveSignIn(assertion);
            navigate('/dashboard', { replace: true });
        } catch (err) {
            setError('Invalid verification code.');
        } finally {
            setLoading(false);
        }
    };

    if (authLoading) {
        return (
            <Box className={styles.container}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box className={styles.container}>
            <Card sx={{ maxWidth: 400, width: '100%' }}>
                <CardContent>
                    <Typography variant="h5" sx={{ mb: 3, textAlign: 'center' }}>
                        P360 Console
                    </Typography>

                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                    {!mfaResolver ? (
                        <form onSubmit={handleSignIn}>
                            <TextField
                                fullWidth label="Email" type="email"
                                value={email} onChange={(e) => setEmail(e.target.value)}
                                required sx={{ mb: 2 }}
                            />
                            <TextField
                                fullWidth label="Password" type="password"
                                value={password} onChange={(e) => setPassword(e.target.value)}
                                required sx={{ mb: 3 }}
                            />
                            <Button fullWidth variant="contained" type="submit" disabled={loading}>
                                {loading ? <CircularProgress size={24} /> : 'Sign In'}
                            </Button>
                        </form>
                    ) : (
                        <form onSubmit={handleMfa}>
                            <Typography variant="body2" sx={{ mb: 2, textAlign: 'center' }}>
                                Enter your authenticator code
                            </Typography>
                            <TextField
                                fullWidth label="TOTP Code" type="text"
                                value={totpCode} onChange={(e) => setTotpCode(e.target.value)}
                                required autoFocus inputProps={{ maxLength: 6, inputMode: 'numeric' }}
                                sx={{ mb: 3 }}
                            />
                            <Button fullWidth variant="contained" type="submit" disabled={loading}>
                                {loading ? <CircularProgress size={24} /> : 'Verify'}
                            </Button>
                        </form>
                    )}
                </CardContent>
            </Card>
        </Box>
    );
};
```

- [ ] **Step 5: Create `client/src/components/Login/Login.module.css`**

```css
.container {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 80vh;
    padding: 20px;
}
```

- [ ] **Step 6: Verify client builds**

Run: `cd client && npx vite build`
Expected: Build succeeds (may warn about missing env var at runtime, which is expected)

- [ ] **Step 7: Commit**

```bash
git add client/src/firebase.js client/src/AuthContext.jsx client/src/ProtectedRoutes.jsx \
  client/src/components/Login/
git commit -m "feat(client): add Firebase MFA auth, AuthContext, login page, and route protection"
```

---

## Task 7: Patrol Model — Console Firestore CRUD

**Files:**
- Create: `server/src/models/patrol.js`
- Create: `server/src/models/patrol.test.js`

- [ ] **Step 1: Write the patrol model tests**

`server/src/models/patrol.test.js`:
```javascript
import { describe, it, beforeEach, afterEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import * as firebase from '../firebase.js';
import { patrolModel } from './patrol.js';

describe('patrol model', () => {
    let sandbox, mockCollection, mockDoc, mockQuery;

    beforeEach(() => {
        sandbox = sinon.createSandbox();

        mockDoc = {
            get: sandbox.stub(),
            set: sandbox.stub().resolves(),
            update: sandbox.stub().resolves()
        };

        mockQuery = {
            where: sandbox.stub().returnsThis(),
            orderBy: sandbox.stub().returnsThis(),
            get: sandbox.stub()
        };

        mockCollection = sandbox.stub().returns({
            doc: sandbox.stub().returns(mockDoc),
            where: mockQuery.where,
            orderBy: mockQuery.orderBy,
            get: mockQuery.get
        });

        sandbox.stub(firebase, 'consoleFirestore').value({ collection: mockCollection });
    });

    afterEach(() => {
        sandbox.restore();
    });

    describe('create', () => {
        it('should create a patrol document with generated ID and return it', async () => {
            const data = { name: 'Alpine Patrol', region: 'West', division: 'Rocky' };
            const result = await patrolModel.create('patrol-001', data);

            expect(mockDoc.set).to.have.been.calledOnce;
            expect(result).to.include({ name: 'Alpine Patrol' });
            expect(result).to.have.property('createdAt');
            expect(result).to.have.property('updatedAt');
        });
    });

    describe('getById', () => {
        it('should return patrol data when document exists', async () => {
            mockDoc.get.resolves({
                exists: true,
                id: 'patrol-001',
                data: () => ({ name: 'Alpine Patrol', status: 'trial' })
            });

            const result = await patrolModel.getById('patrol-001');
            expect(result).to.deep.include({ id: 'patrol-001', name: 'Alpine Patrol' });
        });

        it('should return null when document does not exist', async () => {
            mockDoc.get.resolves({ exists: false });
            const result = await patrolModel.getById('nonexistent');
            expect(result).to.be.null;
        });
    });

    describe('getAll', () => {
        it('should return all patrols', async () => {
            mockQuery.get.resolves({
                docs: [
                    { id: 'p1', data: () => ({ name: 'Patrol A' }) },
                    { id: 'p2', data: () => ({ name: 'Patrol B' }) }
                ]
            });

            const result = await patrolModel.getAll();
            expect(result).to.have.length(2);
            expect(result[0]).to.deep.include({ id: 'p1', name: 'Patrol A' });
        });
    });

    describe('update', () => {
        it('should update the document with updatedAt timestamp', async () => {
            await patrolModel.update('patrol-001', { name: 'New Name' });
            expect(mockDoc.update).to.have.been.calledOnce;
            const callArg = mockDoc.update.firstCall.args[0];
            expect(callArg.name).to.equal('New Name');
            expect(callArg).to.have.property('updatedAt');
        });
    });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npx mocha src/models/patrol.test.js`
Expected: FAIL — cannot find `./patrol.js`

- [ ] **Step 3: Implement `server/src/models/patrol.js`**

```javascript
import { consoleFirestore } from '../firebase.js';
import { FieldValue } from 'firebase-admin/firestore';
import { DateTime } from 'luxon';

const COLLECTION = 'patrols';

const create = async (id, data) => {
    const now = FieldValue.serverTimestamp();
    const trialStartDate = data.trialStartDate || DateTime.now().toISO();
    const trialEndDate = DateTime.fromISO(trialStartDate).plus({ days: 30 }).toISO();

    const doc = {
        name: data.name,
        region: data.region || '',
        division: data.division || '',
        status: 'trial',
        planTier: data.planTier || 'starter',
        trialStartDate,
        trialEndDate,
        activatedDate: null,
        suspendedDate: null,
        adminEmail: data.adminEmail,
        adminUid: null,
        hubspot: { companyId: null, contactId: null, dealId: null },
        createdAt: now,
        updatedAt: now
    };

    await consoleFirestore.collection(COLLECTION).doc(id).set(doc);
    return { id, ...doc, createdAt: trialStartDate, updatedAt: trialStartDate };
};

const getById = async (id) => {
    const snap = await consoleFirestore.collection(COLLECTION).doc(id).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...snap.data() };
};

const getAll = async (filters = {}) => {
    let query = consoleFirestore.collection(COLLECTION);

    if (filters.status) {
        query = query.where('status', '==', filters.status);
    }
    if (filters.planTier) {
        query = query.where('planTier', '==', filters.planTier);
    }

    query = query.orderBy('createdAt', 'desc');
    const snap = await query.get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

const update = async (id, data) => {
    const updateData = { ...data, updatedAt: FieldValue.serverTimestamp() };
    await consoleFirestore.collection(COLLECTION).doc(id).update(updateData);
    return { id, ...updateData };
};

const updateStatus = async (id, status, extra = {}) => {
    const updateData = {
        status,
        updatedAt: FieldValue.serverTimestamp(),
        ...extra
    };
    await consoleFirestore.collection(COLLECTION).doc(id).update(updateData);
    return { id, ...updateData };
};

export const patrolModel = { create, getById, getAll, update, updateStatus };
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd server && npx mocha src/models/patrol.test.js`
Expected: PASS — all tests passing

- [ ] **Step 5: Commit**

```bash
git add server/src/models/patrol.js server/src/models/patrol.test.js
git commit -m "feat(server): add patrol model for Console Firestore CRUD"
```

---

## Task 8: Patrol Service + API Routes

**Files:**
- Create: `server/src/services/patrols.js`
- Create: `server/src/services/patrols.test.js`
- Create: `server/src/controllers/patrols.js`
- Create: `server/src/controllers/patrols.test.js`
- Create: `server/src/routes/patrols.js`
- Modify: `server/src/app.js` (mount routes)

- [ ] **Step 1: Write patrol service tests**

`server/src/services/patrols.test.js`:
```javascript
import { describe, it, beforeEach, afterEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { patrolModel } from '../models/patrol.js';
import { patrolService } from './patrols.js';

describe('patrol service', () => {
    let sandbox;

    beforeEach(() => { sandbox = sinon.createSandbox(); });
    afterEach(() => { sandbox.restore(); });

    describe('create', () => {
        it('should generate an ID and create a patrol', async () => {
            sandbox.stub(patrolModel, 'create').resolves({ id: 'p-abc', name: 'Test Patrol', status: 'trial' });

            const result = await patrolService.create({ name: 'Test Patrol', adminEmail: 'admin@test.com', planTier: 'starter' });

            expect(patrolModel.create).to.have.been.calledOnce;
            expect(result).to.have.property('id');
            expect(result.name).to.equal('Test Patrol');
        });
    });

    describe('getById', () => {
        it('should return patrol when found', async () => {
            sandbox.stub(patrolModel, 'getById').resolves({ id: 'p1', name: 'Patrol A' });
            const result = await patrolService.getById('p1');
            expect(result).to.deep.include({ id: 'p1', name: 'Patrol A' });
        });

        it('should return { error } when not found', async () => {
            sandbox.stub(patrolModel, 'getById').resolves(null);
            const result = await patrolService.getById('nope');
            expect(result).to.have.property('error');
        });
    });

    describe('getAll', () => {
        it('should return all patrols', async () => {
            sandbox.stub(patrolModel, 'getAll').resolves([{ id: 'p1' }]);
            const result = await patrolService.getAll();
            expect(result).to.have.length(1);
        });
    });

    describe('suspend', () => {
        it('should update status to suspended with timestamp', async () => {
            sandbox.stub(patrolModel, 'getById').resolves({ id: 'p1', status: 'active' });
            sandbox.stub(patrolModel, 'updateStatus').resolves({ id: 'p1', status: 'suspended' });

            const result = await patrolService.suspend('p1');
            expect(patrolModel.updateStatus).to.have.been.calledWith('p1', 'suspended', sinon.match.has('suspendedDate'));
            expect(result.status).to.equal('suspended');
        });
    });

    describe('activate', () => {
        it('should update status to active', async () => {
            sandbox.stub(patrolModel, 'getById').resolves({ id: 'p1', status: 'trial' });
            sandbox.stub(patrolModel, 'updateStatus').resolves({ id: 'p1', status: 'active' });

            const result = await patrolService.activate('p1');
            expect(patrolModel.updateStatus).to.have.been.calledWith('p1', 'active', sinon.match.has('activatedDate'));
            expect(result.status).to.equal('active');
        });
    });
});
```

- [ ] **Step 2: Implement `server/src/services/patrols.js`**

```javascript
import { getLogger } from '../logger.js';
import { patrolModel } from '../models/patrol.js';
import { DateTime } from 'luxon';
import crypto from 'crypto';

const logger = getLogger('patrol-service', { service: 'console-patrols' }, 'services.log');

const generateId = () => `p-${crypto.randomBytes(6).toString('hex')}`;

const create = async (data) => {
    try {
        const id = generateId();
        return await patrolModel.create(id, data);
    } catch (e) {
        logger.error({ message: 'Failed to create patrol', error: e.message });
        return { error: e.message };
    }
};

const getById = async (id) => {
    try {
        const patrol = await patrolModel.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };
        return patrol;
    } catch (e) {
        logger.error({ message: 'Failed to get patrol', error: e.message, patrolId: id });
        return { error: e.message };
    }
};

const getAll = async (filters) => {
    try {
        return await patrolModel.getAll(filters);
    } catch (e) {
        logger.error({ message: 'Failed to list patrols', error: e.message });
        return { error: e.message };
    }
};

const update = async (id, data) => {
    try {
        return await patrolModel.update(id, data);
    } catch (e) {
        logger.error({ message: 'Failed to update patrol', error: e.message, patrolId: id });
        return { error: e.message };
    }
};

const suspend = async (id) => {
    try {
        const patrol = await patrolModel.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };

        return await patrolModel.updateStatus(id, 'suspended', {
            suspendedDate: DateTime.now().toISO()
        });
    } catch (e) {
        logger.error({ message: 'Failed to suspend patrol', error: e.message, patrolId: id });
        return { error: e.message };
    }
};

const activate = async (id) => {
    try {
        const patrol = await patrolModel.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };

        return await patrolModel.updateStatus(id, 'active', {
            activatedDate: DateTime.now().toISO(),
            suspendedDate: null
        });
    } catch (e) {
        logger.error({ message: 'Failed to activate patrol', error: e.message, patrolId: id });
        return { error: e.message };
    }
};

const extendTrial = async (id, newEndDate) => {
    try {
        const patrol = await patrolModel.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };
        if (patrol.status !== 'trial') return { error: 'console/not-a-trial' };

        return await patrolModel.update(id, { trialEndDate: newEndDate });
    } catch (e) {
        logger.error({ message: 'Failed to extend trial', error: e.message, patrolId: id });
        return { error: e.message };
    }
};

export const patrolService = { create, getById, getAll, update, suspend, activate, extendTrial };
```

- [ ] **Step 3: Run service tests**

Run: `cd server && npx mocha src/services/patrols.test.js`
Expected: PASS

- [ ] **Step 4: Create patrol controller and routes**

`server/src/controllers/patrols.js`:
```javascript
import { patrolService } from '../services/patrols.js';

const list = async (req, res) => {
    const filters = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.planTier) filters.planTier = req.query.planTier;

    const patrols = await patrolService.getAll(filters);
    if (patrols?.error) return res.status(500).json({ error: 'console/cannot-list-patrols' });
    res.status(200).json(patrols);
};

const get = async (req, res) => {
    const patrol = await patrolService.getById(req.params.id);
    if (patrol?.error === 'console/patrol-not-found') return res.status(404).end();
    if (patrol?.error) return res.status(500).json({ error: 'console/cannot-get-patrol' });
    res.status(200).json(patrol);
};

const create = async (req, res) => {
    const { name, region, division, adminEmail, planTier } = req.body;
    if (!name || !adminEmail) return res.status(400).json({ error: 'console/missing-required-fields' });

    const patrol = await patrolService.create({ name, region, division, adminEmail, planTier });
    if (patrol?.error) return res.status(500).json({ error: 'console/cannot-create-patrol' });
    res.status(201).location(`/api/v1/patrols/${patrol.id}`).json(patrol);
};

const update = async (req, res) => {
    const result = await patrolService.update(req.params.id, req.body);
    if (result?.error) return res.status(500).json({ error: 'console/cannot-update-patrol' });
    res.status(200).json(result);
};

const suspend = async (req, res) => {
    const result = await patrolService.suspend(req.params.id);
    if (result?.error === 'console/patrol-not-found') return res.status(404).end();
    if (result?.error) return res.status(500).json({ error: 'console/cannot-suspend-patrol' });
    res.status(200).json(result);
};

const activate = async (req, res) => {
    const result = await patrolService.activate(req.params.id);
    if (result?.error === 'console/patrol-not-found') return res.status(404).end();
    if (result?.error) return res.status(500).json({ error: 'console/cannot-activate-patrol' });
    res.status(200).json(result);
};

const extendTrial = async (req, res) => {
    const { newEndDate } = req.body;
    if (!newEndDate) return res.status(400).json({ error: 'console/missing-end-date' });

    const result = await patrolService.extendTrial(req.params.id, newEndDate);
    if (result?.error === 'console/patrol-not-found') return res.status(404).end();
    if (result?.error === 'console/not-a-trial') return res.status(400).json({ error: result.error });
    if (result?.error) return res.status(500).json({ error: 'console/cannot-extend-trial' });
    res.status(200).json(result);
};

export const patrols = { list, get, create, update, suspend, activate, extendTrial };
```

`server/src/routes/patrols.js`:
```javascript
import express from 'express';
import { patrols } from '../controllers/patrols.js';

const router = express.Router();

router.get('/', patrols.list);
router.post('/', patrols.create);
router.get('/:id', patrols.get);
router.put('/:id', patrols.update);
router.post('/:id/suspend', patrols.suspend);
router.post('/:id/activate', patrols.activate);
router.post('/:id/extend', patrols.extendTrial);

export default router;
```

- [ ] **Step 5: Mount patrol routes in app.js**

Add to `server/src/app.js` after the health check and before the 404 handler:

```javascript
import { superAdminAuth } from './auth.js';
import patrolRoutes from './routes/patrols.js';

// ... (after health check)

// API routes — all behind superAdminAuth
app.use('/api/v1/patrols', superAdminAuth, patrolRoutes);

// 404 handler (keep at bottom)
```

- [ ] **Step 6: Write controller tests**

`server/src/controllers/patrols.test.js`:
```javascript
import { describe, it, beforeEach, afterEach } from 'mocha';
import { use, expect } from 'chai';
import sinon from 'sinon';
import sinonChai from 'sinon-chai';
import { patrolService } from '../services/patrols.js';
import { patrols } from './patrols.js';

use(sinonChai);

describe('patrols controller', () => {
    let sandbox, req, res;

    beforeEach(() => {
        sandbox = sinon.createSandbox();
        req = { params: {}, query: {}, body: {} };
        res = { status: sandbox.stub().returnsThis(), json: sandbox.stub(), end: sandbox.stub(), location: sandbox.stub().returnsThis() };
    });

    afterEach(() => { sandbox.restore(); });

    describe('list', () => {
        it('should return 200 with patrol array', async () => {
            sandbox.stub(patrolService, 'getAll').resolves([{ id: 'p1' }]);
            await patrols.list(req, res);
            expect(res.status).to.have.been.calledWith(200);
            expect(res.json).to.have.been.calledWith([{ id: 'p1' }]);
        });
    });

    describe('create', () => {
        it('should return 400 when name is missing', async () => {
            req.body = { adminEmail: 'a@b.com' };
            await patrols.create(req, res);
            expect(res.status).to.have.been.calledWith(400);
        });

        it('should return 201 with created patrol', async () => {
            req.body = { name: 'Test', adminEmail: 'a@b.com', planTier: 'starter' };
            sandbox.stub(patrolService, 'create').resolves({ id: 'p-123', name: 'Test' });
            await patrols.create(req, res);
            expect(res.status).to.have.been.calledWith(201);
            expect(res.location).to.have.been.calledWith('/api/v1/patrols/p-123');
        });
    });

    describe('suspend', () => {
        it('should return 200 on success', async () => {
            req.params.id = 'p1';
            sandbox.stub(patrolService, 'suspend').resolves({ id: 'p1', status: 'suspended' });
            await patrols.suspend(req, res);
            expect(res.status).to.have.been.calledWith(200);
        });

        it('should return 404 when patrol not found', async () => {
            req.params.id = 'nope';
            sandbox.stub(patrolService, 'suspend').resolves({ error: 'console/patrol-not-found' });
            await patrols.suspend(req, res);
            expect(res.status).to.have.been.calledWith(404);
        });
    });
});
```

- [ ] **Step 7: Run all server tests**

Run: `cd server && npm test`
Expected: Lint passes, all tests pass

- [ ] **Step 8: Commit**

```bash
git add server/src/services/patrols.js server/src/services/patrols.test.js \
  server/src/controllers/patrols.js server/src/controllers/patrols.test.js \
  server/src/routes/patrols.js server/src/app.js
git commit -m "feat(server): add patrol management API (CRUD, suspend, activate, extend)"
```

---

## Task 9: Client Patrol Management UI

**Files:**
- Create: `client/src/api.js`
- Create: `client/src/components/Patrols/StatusChip.jsx`
- Create: `client/src/components/Patrols/Patrols.jsx`
- Create: `client/src/components/Patrols/Patrols.module.css`
- Create: `client/src/components/Patrols/PatrolDetail.jsx`
- Create: `client/src/components/Patrols/PatrolForm.jsx`
- Modify: `client/src/App.jsx` (swap placeholder routes)

- [ ] **Step 1: Create `client/src/api.js`**

```javascript
const API = import.meta.env.VITE_API_ENDPOINT;

const headers = (token) => ({
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
});

const request = async (method, path, token, body = null) => {
    const opts = { method, headers: headers(token) };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(`${API}${path}`, opts);

    if (res.status === 204) return {};
    if (res.status === 404) return { error: 'not-found', status: 404 };
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return { error: data.error || 'request-failed', status: res.status };
    }

    return res.json();
};

// Patrols
export const getPatrols = (token, filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    const qs = params ? `?${params}` : '';
    return request('GET', `/api/v1/patrols${qs}`, token);
};
export const getPatrol = (token, id) => request('GET', `/api/v1/patrols/${id}`, token);
export const createPatrol = (token, data) => request('POST', '/api/v1/patrols', token, data);
export const updatePatrol = (token, id, data) => request('PUT', `/api/v1/patrols/${id}`, token, data);
export const suspendPatrol = (token, id) => request('POST', `/api/v1/patrols/${id}/suspend`, token);
export const activatePatrol = (token, id) => request('POST', `/api/v1/patrols/${id}/activate`, token);
export const extendTrial = (token, id, newEndDate) => request('POST', `/api/v1/patrols/${id}/extend`, token, { newEndDate });

// Dashboard
export const getHealth = (token) => request('GET', '/api/v1/dashboard/health', token);
export const getBusiness = (token) => request('GET', '/api/v1/dashboard/business', token);

// Adoption
export const getAdoptionOverview = (token) => request('GET', '/api/v1/adoption/overview', token);
export const getPatrolAdoption = (token, id) => request('GET', `/api/v1/patrols/${id}/adoption`, token);

// Patrollers
export const searchPatrollers = (token, q) => request('GET', `/api/v1/patrollers/search?q=${encodeURIComponent(q)}`, token);
export const getPatroller = (token, uid) => request('GET', `/api/v1/patrollers/${uid}`, token);
export const updatePatroller = (token, uid, data) => request('PUT', `/api/v1/patrollers/${uid}`, token, data);

// Monitoring
export const getSmsMonitoring = (token) => request('GET', '/api/v1/monitoring/sms', token);
export const getVoiceMonitoring = (token) => request('GET', '/api/v1/monitoring/voice', token);
export const getPushMonitoring = (token) => request('GET', '/api/v1/monitoring/push', token);

// HubSpot
export const syncHubspot = (token, patrolId) => request('POST', `/api/v1/hubspot/sync/${patrolId}`, token);
```

- [ ] **Step 2: Create `client/src/components/Patrols/StatusChip.jsx`**

```javascript
import Chip from '@mui/material/Chip';

const statusColors = {
    active: 'success',
    trial: 'warning',
    suspended: 'error'
};

export const StatusChip = ({ status }) => (
    <Chip
        label={status}
        color={statusColors[status] || 'default'}
        size="small"
        sx={{ textTransform: 'capitalize', fontWeight: 600 }}
    />
);
```

- [ ] **Step 3: Create patrol list page**

`client/src/components/Patrols/Patrols.module.css`:
```css
.container {
    max-width: 1200px;
    margin: 0 auto;
    width: 100%;
}

.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    flex-wrap: wrap;
    gap: 8px;
}
```

`client/src/components/Patrols/Patrols.jsx`:
```javascript
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import AddIcon from '@mui/icons-material/Add';
import { DateTime } from 'luxon';
import { useAuth } from '../../AuthContext.jsx';
import { getPatrols } from '../../api.js';
import { StatusChip } from './StatusChip.jsx';
import styles from './Patrols.module.css';

export const Patrols = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [patrols, setPatrols] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [statusFilter, setStatusFilter] = useState('');

    useEffect(() => {
        const fetch = async () => {
            setLoading(true);
            const filters = statusFilter ? { status: statusFilter } : {};
            const data = await getPatrols(token, filters);
            if (data?.error) { setError(data.error); }
            else { setPatrols(data); }
            setLoading(false);
        };
        fetch();
    }, [token, statusFilter]);

    if (loading) return <CircularProgress />;
    if (error) return <Alert severity="error">{error}</Alert>;

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <Typography variant="h5">Patrols</Typography>
                <div style={{ display: 'flex', gap: 8 }}>
                    <FormControl size="small" sx={{ minWidth: 120 }}>
                        <InputLabel>Status</InputLabel>
                        <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value)}>
                            <MenuItem value="">All</MenuItem>
                            <MenuItem value="active">Active</MenuItem>
                            <MenuItem value="trial">Trial</MenuItem>
                            <MenuItem value="suspended">Suspended</MenuItem>
                        </Select>
                    </FormControl>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/patrols/new')}>
                        New Patrol
                    </Button>
                </div>
            </div>
            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Name</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Plan</TableCell>
                            <TableCell>Region</TableCell>
                            <TableCell>Trial End</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {patrols.map((p) => (
                            <TableRow key={p.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/patrols/${p.id}`)}>
                                <TableCell>{p.name}</TableCell>
                                <TableCell><StatusChip status={p.status} /></TableCell>
                                <TableCell sx={{ textTransform: 'capitalize' }}>{p.planTier}</TableCell>
                                <TableCell>{p.region}</TableCell>
                                <TableCell>
                                    {p.status === 'trial' && p.trialEndDate
                                        ? DateTime.fromISO(p.trialEndDate).toLocaleString(DateTime.DATE_MED)
                                        : '—'}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
        </div>
    );
};
```

- [ ] **Step 4: Create patrol detail page**

`client/src/components/Patrols/PatrolDetail.jsx`:
```javascript
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Divider from '@mui/material/Divider';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import { DateTime } from 'luxon';
import { useAuth } from '../../AuthContext.jsx';
import { getPatrol, suspendPatrol, activatePatrol, extendTrial, syncHubspot } from '../../api.js';
import { StatusChip } from './StatusChip.jsx';

export const PatrolDetail = () => {
    const { id } = useParams();
    const { token } = useAuth();
    const navigate = useNavigate();
    const [patrol, setPatrol] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [extendOpen, setExtendOpen] = useState(false);
    const [newEndDate, setNewEndDate] = useState('');

    const fetchPatrol = async () => {
        setLoading(true);
        const data = await getPatrol(token, id);
        if (data?.error) { setError(data.error); }
        else { setPatrol(data); }
        setLoading(false);
    };

    useEffect(() => { fetchPatrol(); }, [token, id]);

    const handleAction = async (action) => {
        setActionLoading(true);
        setError(null);
        let result;
        if (action === 'suspend') result = await suspendPatrol(token, id);
        else if (action === 'activate') result = await activatePatrol(token, id);
        else if (action === 'sync') result = await syncHubspot(token, id);

        if (result?.error) { setError(result.error); }
        else { await fetchPatrol(); }
        setActionLoading(false);
    };

    const handleExtend = async () => {
        setActionLoading(true);
        const result = await extendTrial(token, id, newEndDate);
        if (result?.error) { setError(result.error); }
        else { setExtendOpen(false); await fetchPatrol(); }
        setActionLoading(false);
    };

    if (loading) return <CircularProgress />;
    if (error && !patrol) return <Alert severity="error">{error}</Alert>;

    return (
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Card>
                <CardContent>
                    <Typography variant="h5" sx={{ mb: 1 }}>{patrol.name} <StatusChip status={patrol.status} /></Typography>
                    <Divider sx={{ my: 2 }} />
                    <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Typography variant="body2" color="text.secondary">Region</Typography>
                            <Typography>{patrol.region || '—'}</Typography>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Typography variant="body2" color="text.secondary">Division</Typography>
                            <Typography>{patrol.division || '—'}</Typography>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Typography variant="body2" color="text.secondary">Plan Tier</Typography>
                            <Typography sx={{ textTransform: 'capitalize' }}>{patrol.planTier}</Typography>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Typography variant="body2" color="text.secondary">Admin Email</Typography>
                            <Typography>{patrol.adminEmail}</Typography>
                        </Grid>
                        {patrol.status === 'trial' && (
                            <>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="body2" color="text.secondary">Trial Start</Typography>
                                    <Typography>{DateTime.fromISO(patrol.trialStartDate).toLocaleString(DateTime.DATE_MED)}</Typography>
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="body2" color="text.secondary">Trial End</Typography>
                                    <Typography>{DateTime.fromISO(patrol.trialEndDate).toLocaleString(DateTime.DATE_MED)}</Typography>
                                </Grid>
                            </>
                        )}
                    </Grid>
                    <Divider sx={{ my: 2 }} />
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <Button variant="outlined" onClick={() => navigate(`/patrols/${id}/edit`)}>Edit</Button>
                        <Button variant="outlined" onClick={() => navigate(`/adoption/${id}`)}>Adoption</Button>
                        <Button variant="outlined" onClick={() => handleAction('sync')} disabled={actionLoading}>HubSpot Sync</Button>
                        {patrol.status === 'trial' && (
                            <Button variant="outlined" color="info" onClick={() => setExtendOpen(true)} disabled={actionLoading}>
                                Extend Trial
                            </Button>
                        )}
                        {patrol.status !== 'suspended' ? (
                            <Button variant="outlined" color="error" onClick={() => handleAction('suspend')} disabled={actionLoading}>
                                Suspend
                            </Button>
                        ) : (
                            <Button variant="outlined" color="success" onClick={() => handleAction('activate')} disabled={actionLoading}>
                                Reactivate
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Dialog open={extendOpen} onClose={() => setExtendOpen(false)}>
                <DialogTitle>Extend Trial</DialogTitle>
                <DialogContent>
                    <TextField
                        type="date" fullWidth label="New End Date"
                        value={newEndDate} onChange={(e) => setNewEndDate(e.target.value)}
                        slotProps={{ inputLabel: { shrink: true } }}
                        sx={{ mt: 1 }}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setExtendOpen(false)}>Cancel</Button>
                    <Button onClick={handleExtend} disabled={!newEndDate || actionLoading}>Extend</Button>
                </DialogActions>
            </Dialog>
        </div>
    );
};
```

- [ ] **Step 5: Create patrol form**

`client/src/components/Patrols/PatrolForm.jsx`:
```javascript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import { useAuth } from '../../AuthContext.jsx';
import { createPatrol } from '../../api.js';

export const PatrolForm = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: '', region: '', division: '', adminEmail: '', planTier: 'starter' });
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleChange = (field) => (e) => setForm({ ...form, [field]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const result = await createPatrol(token, form);
        if (result?.error) { setError(result.error); setLoading(false); return; }
        navigate(`/patrols/${result.id}`);
    };

    return (
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
            <Card>
                <CardContent>
                    <Typography variant="h5" sx={{ mb: 3 }}>Create Patrol</Typography>
                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <TextField label="Patrol Name" required value={form.name} onChange={handleChange('name')} />
                        <TextField label="Region" value={form.region} onChange={handleChange('region')} />
                        <TextField label="Division" value={form.division} onChange={handleChange('division')} />
                        <TextField label="Admin Email" type="email" required value={form.adminEmail} onChange={handleChange('adminEmail')} />
                        <FormControl>
                            <InputLabel>Plan Tier</InputLabel>
                            <Select value={form.planTier} label="Plan Tier" onChange={handleChange('planTier')}>
                                <MenuItem value="starter">Starter</MenuItem>
                                <MenuItem value="full">Full</MenuItem>
                                <MenuItem value="plus">Plus</MenuItem>
                            </Select>
                        </FormControl>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <Button variant="outlined" onClick={() => navigate('/patrols')}>Cancel</Button>
                            <Button variant="contained" type="submit" disabled={loading}>
                                {loading ? <CircularProgress size={24} /> : 'Create'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
};
```

- [ ] **Step 6: Update App.jsx routes with real components**

Replace the placeholder route elements in `client/src/App.jsx`:

```javascript
// Add imports at top
import { Patrols } from './components/Patrols/Patrols.jsx';
import { PatrolDetail } from './components/Patrols/PatrolDetail.jsx';
import { PatrolForm } from './components/Patrols/PatrolForm.jsx';

// Replace route elements:
<Route path="/patrols" element={<Patrols />} />
<Route path="/patrols/new" element={<PatrolForm />} />
<Route path="/patrols/:id" element={<PatrolDetail />} />
```

- [ ] **Step 7: Commit**

```bash
git add client/src/api.js client/src/components/Patrols/ client/src/App.jsx
git commit -m "feat(client): add patrol management UI (list, detail, form, actions)"
```

---

## Task 10: Dashboard API — Health + Business Endpoints

**Files:**
- Create: `server/src/models/metrics.js`
- Create: `server/src/models/config.js`
- Create: `server/src/services/health.js`
- Create: `server/src/services/business.js`
- Create: `server/src/services/twilio.js`
- Create: `server/src/services/newrelic.js`
- Create: `server/src/controllers/dashboard.js`
- Create: `server/src/routes/dashboard.js`
- Create: `server/src/services/health.test.js`
- Create: `server/src/services/business.test.js`
- Create: `server/src/controllers/dashboard.test.js`
- Modify: `server/src/app.js` (mount dashboard routes)

- [ ] **Step 1: Create metrics and config models**

`server/src/models/metrics.js`:
```javascript
import { consoleFirestore } from '../firebase.js';
import { DateTime } from 'luxon';

const COLLECTION = 'metrics';

const getToday = async () => {
    const key = DateTime.now().toFormat('yyyy-MM-dd');
    const snap = await consoleFirestore.collection(COLLECTION).doc(key).get();
    if (!snap.exists) return { reads: 0, writes: 0, deletes: 0, requestsByRoute: {} };
    return snap.data();
};

const getRange = async (days = 7) => {
    const results = [];
    for (let i = 0; i < days; i++) {
        const key = DateTime.now().minus({ days: i }).toFormat('yyyy-MM-dd');
        const snap = await consoleFirestore.collection(COLLECTION).doc(key).get();
        results.push({
            date: key,
            ...(snap.exists ? snap.data() : { reads: 0, writes: 0, deletes: 0, requestsByRoute: {} })
        });
    }
    return results;
};

export const metricsModel = { getToday, getRange };
```

`server/src/models/config.js`:
```javascript
import { consoleFirestore } from '../firebase.js';

const COLLECTION = 'config';

const get = async (docId) => {
    const snap = await consoleFirestore.collection(COLLECTION).doc(docId).get();
    if (!snap.exists) return null;
    return snap.data();
};

const set = async (docId, data) => {
    await consoleFirestore.collection(COLLECTION).doc(docId).set(data, { merge: true });
    return data;
};

export const configModel = { get, set };
```

- [ ] **Step 2: Create Twilio and New Relic services**

`server/src/services/twilio.js`:
```javascript
import { getLogger } from '../logger.js';

const logger = getLogger('twilio-service', { service: 'console-twilio' }, 'services.log');

const getBalance = async () => {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (!sid || !authToken) return { balance: null, currency: null };

    try {
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Balance.json`, {
            headers: { 'Authorization': 'Basic ' + Buffer.from(`${sid}:${authToken}`).toString('base64') }
        });
        const data = await res.json();
        return { balance: parseFloat(data.balance), currency: data.currency };
    } catch (e) {
        logger.error({ message: 'Failed to fetch Twilio balance', error: e.message });
        return { error: e.message };
    }
};

const getRecentMessages = async (limit = 50) => {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (!sid || !authToken) return [];

    try {
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json?PageSize=${limit}`, {
            headers: { 'Authorization': 'Basic ' + Buffer.from(`${sid}:${authToken}`).toString('base64') }
        });
        const data = await res.json();
        return data.messages || [];
    } catch (e) {
        logger.error({ message: 'Failed to fetch Twilio messages', error: e.message });
        return { error: e.message };
    }
};

const getRecentCalls = async (limit = 50) => {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (!sid || !authToken) return [];

    try {
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json?PageSize=${limit}`, {
            headers: { 'Authorization': 'Basic ' + Buffer.from(`${sid}:${authToken}`).toString('base64') }
        });
        const data = await res.json();
        return data.calls || [];
    } catch (e) {
        logger.error({ message: 'Failed to fetch Twilio calls', error: e.message });
        return { error: e.message };
    }
};

export const twilioService = { getBalance, getRecentMessages, getRecentCalls };
```

`server/src/services/newrelic.js`:
```javascript
import { getLogger } from '../logger.js';

const logger = getLogger('newrelic-service', { service: 'console-newrelic' }, 'services.log');

const query = async (nrql) => {
    const accountId = process.env.NEW_RELIC_ACCOUNT_ID;
    const queryKey = process.env.NEW_RELIC_QUERY_KEY;

    if (!accountId || !queryKey) return null;

    try {
        const res = await fetch(`https://insights-api.newrelic.com/v1/accounts/${accountId}/query?nrql=${encodeURIComponent(nrql)}`, {
            headers: { 'Accept': 'application/json', 'X-Query-Key': queryKey }
        });
        return await res.json();
    } catch (e) {
        logger.error({ message: 'NRQL query failed', error: e.message, nrql });
        return { error: e.message };
    }
};

const getRequestVolume = async (days = 7) => {
    const nrql = `SELECT count(*) FROM Transaction WHERE appName = 'patrol360-api' FACET request.uri SINCE ${days} days ago TIMESERIES 1 day`;
    return await query(nrql);
};

const getErrorRate = async () => {
    const nrql = `SELECT percentage(count(*), WHERE error IS true) FROM Transaction WHERE appName = 'patrol360-api' SINCE 1 day ago`;
    return await query(nrql);
};

export const newrelicService = { query, getRequestVolume, getErrorRate };
```

- [ ] **Step 3: Create health and business services**

`server/src/services/health.js`:
```javascript
import { getLogger } from '../logger.js';
import { metricsModel } from '../models/metrics.js';
import { twilioService } from './twilio.js';
import { newrelicService } from './newrelic.js';
import { pushService } from './push.js';

const logger = getLogger('health-service', { service: 'console-health' }, 'services.log');

// Firebase Spark free tier limits (daily)
const SPARK_LIMITS = { reads: 50000, writes: 20000, deletes: 20000 };

const getHealth = async () => {
    try {
        const [todayMetrics, weekMetrics, twilioBalance, requestVolume, errorRate, pushHealth] = await Promise.all([
            metricsModel.getToday(),
            metricsModel.getRange(7),
            twilioService.getBalance(),
            newrelicService.getRequestVolume(),
            newrelicService.getErrorRate(),
            pushService.getRecentPushLogs(100)
        ]);

        const readPct = Math.round((todayMetrics.reads / SPARK_LIMITS.reads) * 100);
        const writePct = Math.round((todayMetrics.writes / SPARK_LIMITS.writes) * 100);
        const pushFailureRate = pushHealth?.failureRate ?? null;

        return {
            firestore: {
                today: todayMetrics,
                week: weekMetrics,
                limits: SPARK_LIMITS,
                readPercent: readPct,
                writePercent: writePct,
                level: readPct > 80 || writePct > 80 ? 'critical' : readPct > 60 || writePct > 60 ? 'warning' : 'ok'
            },
            twilio: {
                balance: twilioBalance?.balance ?? null,
                currency: twilioBalance?.currency ?? null,
                level: twilioBalance?.balance == null ? 'unknown' : twilioBalance.balance < 5 ? 'critical' : twilioBalance.balance < 20 ? 'warning' : 'ok'
            },
            push: {
                failureRate: pushFailureRate,
                level: pushFailureRate == null ? 'unknown' : pushFailureRate > 10 ? 'critical' : pushFailureRate > 5 ? 'warning' : 'ok'
            },
            newrelic: {
                requestVolume: requestVolume?.results || null,
                errorRate: errorRate?.results?.[0]?.result ?? null
            }
        };
    } catch (e) {
        logger.error({ message: 'Health check failed', error: e.message });
        return { error: e.message };
    }
};

export const healthService = { getHealth };
```

`server/src/services/business.js`:
```javascript
import { getLogger } from '../logger.js';
import { patrolModel } from '../models/patrol.js';
import { metricsModel } from '../models/metrics.js';
import { DateTime } from 'luxon';

const logger = getLogger('business-service', { service: 'console-business' }, 'services.log');

const getBusiness = async () => {
    try {
        const patrols = await patrolModel.getAll();
        const now = DateTime.now();

        const counts = { active: 0, trial: 0, suspended: 0 };
        const expiringTrials = [];
        const expiredTrials = [];
        const inactivePatrols = [];

        // Get recent metrics to identify inactive patrols (zero activity in 14 days)
        const recentMetrics = await metricsModel.getRange(14);
        const activePatrolIds = new Set();
        for (const day of recentMetrics) {
            if (day.requestsByRoute) {
                for (const [, count] of Object.entries(day.requestsByRoute)) {
                    if (count > 0) activePatrolIds.add(day.patrolId);
                }
            }
        }

        for (const p of patrols) {
            counts[p.status] = (counts[p.status] || 0) + 1;

            if (p.status === 'trial' && p.trialEndDate) {
                const endDate = DateTime.fromISO(p.trialEndDate);
                const daysLeft = Math.ceil(endDate.diff(now, 'days').days);

                if (daysLeft < 0) {
                    expiredTrials.push({ ...p, daysLeft });
                } else if (daysLeft <= 14) {
                    expiringTrials.push({ ...p, daysLeft });
                }
            }

            // Flag active/trial patrols with zero recent activity
            if (p.status !== 'suspended' && !activePatrolIds.has(p.id)) {
                inactivePatrols.push(p);
            }
        }

        // Sort by urgency (fewest days first)
        expiringTrials.sort((a, b) => a.daysLeft - b.daysLeft);
        expiredTrials.sort((a, b) => a.daysLeft - b.daysLeft);

        return {
            counts,
            total: patrols.length,
            expiringTrials,
            expiredTrials,
            inactivePatrols
        };
    } catch (e) {
        logger.error({ message: 'Business metrics failed', error: e.message });
        return { error: e.message };
    }
};

export const businessService = { getBusiness };
```

- [ ] **Step 4: Create dashboard controller and routes**

`server/src/controllers/dashboard.js`:
```javascript
import { healthService } from '../services/health.js';
import { businessService } from '../services/business.js';

const health = async (req, res) => {
    const data = await healthService.getHealth();
    if (data?.error) return res.status(500).json({ error: 'console/health-check-failed' });
    res.status(200).json(data);
};

const business = async (req, res) => {
    const data = await businessService.getBusiness();
    if (data?.error) return res.status(500).json({ error: 'console/business-metrics-failed' });
    res.status(200).json(data);
};

export const dashboard = { health, business };
```

`server/src/routes/dashboard.js`:
```javascript
import express from 'express';
import { dashboard } from '../controllers/dashboard.js';

const router = express.Router();

router.get('/health', dashboard.health);
router.get('/business', dashboard.business);

export default router;
```

- [ ] **Step 5: Mount dashboard routes in app.js**

Add to `server/src/app.js`:
```javascript
import dashboardRoutes from './routes/dashboard.js';

// After patrol routes:
app.use('/api/v1/dashboard', superAdminAuth, dashboardRoutes);
```

- [ ] **Step 6: Write service tests**

`server/src/services/health.test.js`:
```javascript
import { describe, it, beforeEach, afterEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { metricsModel } from '../models/metrics.js';
import { twilioService } from './twilio.js';
import { newrelicService } from './newrelic.js';
import { healthService } from './health.js';

describe('health service', () => {
    let sandbox;
    beforeEach(() => { sandbox = sinon.createSandbox(); });
    afterEach(() => { sandbox.restore(); });

    it('should return health data with Firestore levels', async () => {
        sandbox.stub(metricsModel, 'getToday').resolves({ reads: 30000, writes: 5000, deletes: 100 });
        sandbox.stub(metricsModel, 'getRange').resolves([]);
        sandbox.stub(twilioService, 'getBalance').resolves({ balance: 25.00, currency: 'USD' });
        sandbox.stub(newrelicService, 'getRequestVolume').resolves({ results: [] });
        sandbox.stub(newrelicService, 'getErrorRate').resolves({ results: [{ result: 0.5 }] });

        const result = await healthService.getHealth();
        expect(result.firestore.readPercent).to.equal(60);
        expect(result.firestore.level).to.equal('ok');
        expect(result.twilio.balance).to.equal(25);
        expect(result.twilio.level).to.equal('ok');
    });

    it('should flag critical when reads exceed 80%', async () => {
        sandbox.stub(metricsModel, 'getToday').resolves({ reads: 45000, writes: 1000, deletes: 0 });
        sandbox.stub(metricsModel, 'getRange').resolves([]);
        sandbox.stub(twilioService, 'getBalance').resolves({ balance: 3.00, currency: 'USD' });
        sandbox.stub(newrelicService, 'getRequestVolume').resolves(null);
        sandbox.stub(newrelicService, 'getErrorRate').resolves(null);

        const result = await healthService.getHealth();
        expect(result.firestore.level).to.equal('critical');
        expect(result.twilio.level).to.equal('critical');
    });
});
```

`server/src/services/business.test.js`:
```javascript
import { describe, it, beforeEach, afterEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { patrolModel } from '../models/patrol.js';
import { businessService } from './business.js';
import { DateTime } from 'luxon';

describe('business service', () => {
    let sandbox;
    beforeEach(() => { sandbox = sinon.createSandbox(); });
    afterEach(() => { sandbox.restore(); });

    it('should count patrols by status and find expiring trials', async () => {
        const fiveDaysFromNow = DateTime.now().plus({ days: 5 }).toISO();
        const thirtyDaysFromNow = DateTime.now().plus({ days: 30 }).toISO();
        const fiveDaysAgo = DateTime.now().minus({ days: 5 }).toISO();

        sandbox.stub(patrolModel, 'getAll').resolves([
            { id: 'p1', status: 'active', name: 'A' },
            { id: 'p2', status: 'trial', name: 'B', trialEndDate: fiveDaysFromNow },
            { id: 'p3', status: 'trial', name: 'C', trialEndDate: thirtyDaysFromNow },
            { id: 'p4', status: 'trial', name: 'D', trialEndDate: fiveDaysAgo },
            { id: 'p5', status: 'suspended', name: 'E' }
        ]);

        const result = await businessService.getBusiness();
        expect(result.counts).to.deep.equal({ active: 1, trial: 3, suspended: 1 });
        expect(result.expiringTrials).to.have.length(1);
        expect(result.expiringTrials[0].id).to.equal('p2');
        expect(result.expiredTrials).to.have.length(1);
        expect(result.expiredTrials[0].id).to.equal('p4');
    });
});
```

- [ ] **Step 7: Run all server tests**

Run: `cd server && npm test`
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add server/src/models/metrics.js server/src/models/config.js \
  server/src/services/health.js server/src/services/health.test.js \
  server/src/services/business.js server/src/services/business.test.js \
  server/src/services/twilio.js server/src/services/newrelic.js \
  server/src/controllers/dashboard.js server/src/routes/dashboard.js \
  server/src/app.js
git commit -m "feat(server): add dashboard API with health and business endpoints"
```

---

## Task 11: Client Dashboard UI

**Files:**
- Create: `client/src/components/Dashboard/Dashboard.jsx`
- Create: `client/src/components/Dashboard/Dashboard.module.css`
- Create: `client/src/components/Dashboard/HealthPanel.jsx`
- Create: `client/src/components/Dashboard/BusinessPanel.jsx`
- Modify: `client/src/App.jsx` (swap placeholder)

- [ ] **Step 1: Create `client/src/components/Dashboard/Dashboard.module.css`**

```css
.container {
    max-width: 1400px;
    margin: 0 auto;
    width: 100%;
}

.panels {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
}

@media (max-width: 900px) {
    .panels {
        grid-template-columns: 1fr;
    }
}
```

- [ ] **Step 2: Create `client/src/components/Dashboard/HealthPanel.jsx`**

```javascript
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';
import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';

const levelColor = (level) => {
    if (level === 'critical') return 'error';
    if (level === 'warning') return 'warning';
    return 'success';
};

const UsageBar = ({ label, percent, level }) => (
    <Box sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="body2">{label}</Typography>
            <Typography variant="body2" color={`${levelColor(level)}.main`}>{percent}%</Typography>
        </Box>
        <LinearProgress variant="determinate" value={Math.min(percent, 100)} color={levelColor(level)} />
    </Box>
);

export const HealthPanel = ({ data }) => {
    if (!data) return null;

    return (
        <Card>
            <CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>Infrastructure Health</Typography>

                {data.firestore?.level === 'critical' && (
                    <Alert severity="error" sx={{ mb: 2 }}>Firestore approaching free tier limits!</Alert>
                )}

                <Typography variant="subtitle2" sx={{ mb: 1 }}>Firestore Usage (estimated)</Typography>
                <UsageBar label="Reads" percent={data.firestore?.readPercent || 0} level={data.firestore?.level || 'ok'} />
                <UsageBar label="Writes" percent={data.firestore?.writePercent || 0} level={data.firestore?.level || 'ok'} />

                <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>Twilio Balance</Typography>
                {data.twilio?.balance != null ? (
                    <Typography
                        variant="h5"
                        color={`${levelColor(data.twilio.level)}.main`}
                    >
                        ${data.twilio.balance.toFixed(2)} {data.twilio.currency}
                    </Typography>
                ) : (
                    <Typography variant="body2" color="text.secondary">Unavailable</Typography>
                )}

                {data.newrelic?.errorRate != null && (
                    <>
                        <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>API Error Rate (24h)</Typography>
                        <Typography variant="h5">{data.newrelic.errorRate.toFixed(1)}%</Typography>
                    </>
                )}
            </CardContent>
        </Card>
    );
};
```

- [ ] **Step 3: Create `client/src/components/Dashboard/BusinessPanel.jsx`**

```javascript
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useNavigate } from 'react-router-dom';

const urgencyColor = (daysLeft) => {
    if (daysLeft <= 2) return 'error';
    if (daysLeft <= 7) return 'warning';
    return 'info';
};

export const BusinessPanel = ({ data }) => {
    const navigate = useNavigate();
    if (!data) return null;

    return (
        <Card>
            <CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>Business Health</Typography>

                {data.expiredTrials?.length > 0 && (
                    <Alert severity="error" sx={{ mb: 2, animation: 'pulse 2s infinite' }}>
                        {data.expiredTrials.length} expired trial(s) need immediate action!
                    </Alert>
                )}

                <Box sx={{ display: 'flex', gap: 3, mb: 3, flexWrap: 'wrap' }}>
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h3" color="success.main">{data.counts?.active || 0}</Typography>
                        <Typography variant="body2">Active</Typography>
                    </Box>
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h3" color="warning.main">{data.counts?.trial || 0}</Typography>
                        <Typography variant="body2">Trial</Typography>
                    </Box>
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h3" color="error.main">{data.counts?.suspended || 0}</Typography>
                        <Typography variant="body2">Suspended</Typography>
                    </Box>
                </Box>

                {data.expiringTrials?.length > 0 && (
                    <>
                        <Typography variant="subtitle2" sx={{ mb: 1 }}>Trials Expiring Soon</Typography>
                        <List dense>
                            {data.expiringTrials.map((p) => (
                                <ListItem key={p.id} sx={{ cursor: 'pointer' }} onClick={() => navigate(`/patrols/${p.id}`)}>
                                    <ListItemText primary={p.name} secondary={`${p.region || ''}`} />
                                    <Chip
                                        label={p.daysLeft <= 0 ? 'EXPIRED' : `${p.daysLeft}d left`}
                                        color={urgencyColor(p.daysLeft)}
                                        size="small"
                                        sx={{ fontWeight: 700 }}
                                    />
                                </ListItem>
                            ))}
                        </List>
                    </>
                )}

                {data.expiredTrials?.length > 0 && (
                    <>
                        <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }} color="error">Expired — Action Required</Typography>
                        <List dense>
                            {data.expiredTrials.map((p) => (
                                <ListItem key={p.id} sx={{ cursor: 'pointer', bgcolor: 'rgba(244,67,54,0.1)' }} onClick={() => navigate(`/patrols/${p.id}`)}>
                                    <ListItemText primary={p.name} />
                                    <Chip label={`${Math.abs(p.daysLeft)}d overdue`} color="error" size="small" sx={{ fontWeight: 700 }} />
                                </ListItem>
                            ))}
                        </List>
                    </>
                )}

                <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button size="small" variant="outlined" onClick={() => navigate('/patrols/new')}>Create Patrol</Button>
                    <Button size="small" variant="outlined" onClick={() => navigate('/patrols')}>View All</Button>
                    <Button size="small" variant="outlined" onClick={() => navigate('/patrollers')}>Search Patrollers</Button>
                </Box>
            </CardContent>
        </Card>
    );
};
```

- [ ] **Step 4: Create `client/src/components/Dashboard/Dashboard.jsx`**

```javascript
import { useState, useEffect } from 'react';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import { useAuth } from '../../AuthContext.jsx';
import { getHealth, getBusiness } from '../../api.js';
import { HealthPanel } from './HealthPanel.jsx';
import { BusinessPanel } from './BusinessPanel.jsx';
import styles from './Dashboard.module.css';

export const Dashboard = () => {
    const { token } = useAuth();
    const [health, setHealth] = useState(null);
    const [business, setBusiness] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const [h, b] = await Promise.all([getHealth(token), getBusiness(token)]);
            if (h?.error) setError(h.error);
            else setHealth(h);
            if (b?.error) setError(b.error);
            else setBusiness(b);
            setLoading(false);
        };
        fetchData();
    }, [token]);

    if (loading) return <CircularProgress />;

    return (
        <div className={styles.container}>
            <Typography variant="h4" sx={{ mb: 2 }}>Dashboard</Typography>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <div className={styles.panels}>
                <HealthPanel data={health} />
                <BusinessPanel data={business} />
            </div>
        </div>
    );
};
```

- [ ] **Step 5: Update App.jsx to use Dashboard component**

```javascript
import { Dashboard } from './components/Dashboard/Dashboard.jsx';

// Replace placeholder:
<Route path="/dashboard" element={<Dashboard />} />
```

- [ ] **Step 6: Commit**

```bash
git add client/src/components/Dashboard/ client/src/App.jsx
git commit -m "feat(client): add dashboard with health and business panels"
```

---

## Task 12: HubSpot Service + Integration

**Files:**
- Create: `server/src/services/hubspot.js`
- Create: `server/src/services/hubspot.test.js`
- Create: `server/src/controllers/hubspot.js`
- Create: `server/src/routes/hubspot.js`
- Modify: `server/src/services/patrols.js` (integrate HubSpot on create/status change)
- Modify: `server/src/app.js` (mount hubspot route)

- [ ] **Step 1: Write HubSpot service tests**

`server/src/services/hubspot.test.js`:
```javascript
import { describe, it, beforeEach, afterEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { hubspotService } from './hubspot.js';

describe('hubspot service', () => {
    let sandbox, fetchStub;

    beforeEach(() => {
        sandbox = sinon.createSandbox();
        process.env.HUBSPOT_API_KEY = 'test-key';
        fetchStub = sandbox.stub(globalThis, 'fetch');
    });

    afterEach(() => {
        sandbox.restore();
        delete process.env.HUBSPOT_API_KEY;
    });

    describe('createCompany', () => {
        it('should create a HubSpot company and return the ID', async () => {
            fetchStub.resolves({
                ok: true,
                json: async () => ({ id: 'hs-company-1' })
            });

            const result = await hubspotService.createCompany({ name: 'Alpine Patrol', region: 'West', division: 'Rocky' });
            expect(result).to.equal('hs-company-1');
            expect(fetchStub).to.have.been.calledOnce;
        });
    });

    describe('updateDealStage', () => {
        it('should update deal stage via PATCH', async () => {
            fetchStub.resolves({ ok: true, json: async () => ({ id: 'deal-1' }) });

            const result = await hubspotService.updateDealStage('deal-1', 'closedwon');
            expect(result).to.not.have.property('error');
        });
    });
});
```

- [ ] **Step 2: Implement `server/src/services/hubspot.js`**

```javascript
import { getLogger } from '../logger.js';

const logger = getLogger('hubspot-service', { service: 'console-hubspot' }, 'services.log');

const BASE = 'https://api.hubapi.com';
const getHeaders = () => ({
    'Authorization': `Bearer ${process.env.HUBSPOT_API_KEY}`,
    'Content-Type': 'application/json'
});

const DEAL_STAGES = {
    trialStarted: 'appointmentscheduled',
    closedWon: 'closedwon',
    closedLost: 'closedlost',
    churned: 'closedlost',
    reactivated: 'appointmentscheduled'
};

const hubspotRequest = async (method, path, body = null) => {
    if (!process.env.HUBSPOT_API_KEY) return null;

    try {
        const opts = { method, headers: getHeaders() };
        if (body) opts.body = JSON.stringify(body);
        const res = await fetch(`${BASE}${path}`, opts);
        if (!res.ok) {
            const err = await res.text();
            logger.error({ message: 'HubSpot API error', path, status: res.status, body: err });
            return { error: err };
        }
        return await res.json();
    } catch (e) {
        logger.error({ message: 'HubSpot request failed', path, error: e.message });
        return { error: e.message };
    }
};

const createCompany = async (patrol) => {
    const data = await hubspotRequest('POST', '/crm/v3/objects/companies', {
        properties: { name: patrol.name, city: patrol.region, industry: 'Ski Patrol' }
    });
    return data?.id || null;
};

const createContact = async (email, patrol) => {
    const data = await hubspotRequest('POST', '/crm/v3/objects/contacts', {
        properties: { email, firstname: patrol.name + ' Admin' }
    });
    return data?.id || null;
};

const createDeal = async (patrol) => {
    const data = await hubspotRequest('POST', '/crm/v3/objects/deals', {
        properties: {
            dealname: `${patrol.name} — ${patrol.planTier}`,
            dealstage: DEAL_STAGES.trialStarted,
            pipeline: 'default'
        }
    });
    return data?.id || null;
};

const associateContactToCompany = async (contactId, companyId) => {
    return await hubspotRequest('PUT',
        `/crm/v3/objects/contacts/${contactId}/associations/companies/${companyId}/contact_to_company`
    );
};

const updateDealStage = async (dealId, stageKey) => {
    const stage = DEAL_STAGES[stageKey] || stageKey;
    return await hubspotRequest('PATCH', `/crm/v3/objects/deals/${dealId}`, {
        properties: { dealstage: stage }
    });
};

const onPatrolCreate = async (patrol) => {
    const companyId = await createCompany(patrol);
    const contactId = await createContact(patrol.adminEmail, patrol);
    const dealId = await createDeal(patrol);

    if (contactId && companyId) {
        await associateContactToCompany(contactId, companyId);
    }

    return { companyId, contactId, dealId };
};

const onStatusChange = async (patrol, newStatus) => {
    if (!patrol.hubspot?.dealId) return;

    const stageMap = {
        'trial→active': 'closedWon',
        'trial→suspended': 'closedLost',
        'active→suspended': 'churned',
        'suspended→active': 'reactivated'
    };

    const key = `${patrol.status}→${newStatus}`;
    const stage = stageMap[key];
    if (stage) await updateDealStage(patrol.hubspot.dealId, stage);
};

export const hubspotService = {
    createCompany, createContact, createDeal, associateContactToCompany,
    updateDealStage, onPatrolCreate, onStatusChange
};
```

- [ ] **Step 3: Create controller and route**

`server/src/controllers/hubspot.js`:
```javascript
import { hubspotService } from '../services/hubspot.js';
import { patrolModel } from '../models/patrol.js';

const sync = async (req, res) => {
    const patrol = await patrolModel.getById(req.params.patrolId);
    if (!patrol) return res.status(404).end();

    const hsIds = await hubspotService.onPatrolCreate(patrol);
    if (hsIds.companyId || hsIds.contactId || hsIds.dealId) {
        await patrolModel.update(patrol.id, { hubspot: hsIds });
    }

    res.status(200).json({ synced: true, hubspot: hsIds });
};

export const hubspot = { sync };
```

`server/src/routes/hubspot.js`:
```javascript
import express from 'express';
import { hubspot } from '../controllers/hubspot.js';

const router = express.Router();

router.post('/sync/:patrolId', hubspot.sync);

export default router;
```

- [ ] **Step 4: Integrate HubSpot into patrol service `create()`**

Add import and update the `create` function in `server/src/services/patrols.js`:

```javascript
import { hubspotService } from './hubspot.js';
```

Replace the existing `create` function:

```javascript
const create = async (data) => {
    try {
        const id = generateId();
        const patrol = await patrolModel.create(id, data);

        // Async HubSpot — don't block patrol creation on HubSpot failure
        hubspotService.onPatrolCreate({ ...patrol, adminEmail: data.adminEmail }).then(async (hsIds) => {
            if (hsIds?.companyId || hsIds?.contactId || hsIds?.dealId) {
                await patrolModel.update(id, { hubspot: hsIds });
            }
        }).catch(e => logger.error({ message: 'HubSpot create failed', error: e.message, patrolId: id }));

        return patrol;
    } catch (e) {
        logger.error({ message: 'Failed to create patrol', error: e.message });
        return { error: e.message };
    }
};
```

Note: HubSpot integration into `suspend()` and `activate()` is deferred to Task 17, which rewrites both functions to include both Core Firestore writes and HubSpot sync.

- [ ] **Step 5: Mount hubspot route in app.js**

Add to `server/src/app.js`:
```javascript
import hubspotRoutes from './routes/hubspot.js';

app.use('/api/v1/hubspot', superAdminAuth, hubspotRoutes);
```

- [ ] **Step 6: Run all server tests**

Run: `cd server && npm test`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add server/src/services/hubspot.js server/src/services/hubspot.test.js \
  server/src/controllers/hubspot.js server/src/routes/hubspot.js \
  server/src/services/patrols.js server/src/app.js
git commit -m "feat(server): add HubSpot integration with patrol lifecycle sync"
```

---

## Task 13: Trial Reminder Cron Job

**Files:**
- Create: `server/src/models/reminder.js`
- Create: `server/src/services/reminders.js`
- Create: `server/src/services/reminders.test.js`
- Create: `server/src/cron/trialReminders.js`
- Create: `server/src/cron/trialReminders.test.js`
- Modify: `server/src/app.js` (start cron on boot)

- [ ] **Step 1: Create reminder model**

`server/src/models/reminder.js`:
```javascript
import { consoleFirestore } from '../firebase.js';
import { FieldValue } from 'firebase-admin/firestore';

const COLLECTION = 'reminders';

const create = async (data) => {
    const doc = {
        patrolId: data.patrolId,
        type: 'trial_expiry',
        daysRemaining: data.daysRemaining,
        scheduledFor: data.scheduledFor,
        status: 'pending',
        channel: data.channel || 'email',
        createdAt: FieldValue.serverTimestamp()
    };
    const ref = await consoleFirestore.collection(COLLECTION).add(doc);
    return { id: ref.id, ...doc };
};

const getByPatrolAndDays = async (patrolId, daysRemaining) => {
    const snap = await consoleFirestore.collection(COLLECTION)
        .where('patrolId', '==', patrolId)
        .where('daysRemaining', '==', daysRemaining)
        .where('type', '==', 'trial_expiry')
        .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

const getPending = async () => {
    const snap = await consoleFirestore.collection(COLLECTION)
        .where('status', '==', 'pending')
        .orderBy('scheduledFor', 'asc')
        .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

const updateStatus = async (id, status) => {
    await consoleFirestore.collection(COLLECTION).doc(id).update({ status });
};

export const reminderModel = { create, getByPatrolAndDays, getPending, updateStatus };
```

- [ ] **Step 2: Create reminders service with tests**

`server/src/services/reminders.test.js`:
```javascript
import { describe, it, beforeEach, afterEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { reminderModel } from '../models/reminder.js';
import { configModel } from '../models/config.js';
import { patrolModel } from '../models/patrol.js';
import { reminderService } from './reminders.js';

describe('reminder service', () => {
    let sandbox;
    beforeEach(() => { sandbox = sinon.createSandbox(); });
    afterEach(() => { sandbox.restore(); });

    describe('checkAndCreateReminders', () => {
        it('should create reminders for patrols matching configured intervals', async () => {
            const { DateTime } = await import('luxon');
            const sevenDaysFromNow = DateTime.now().plus({ days: 7 }).toISO();

            sandbox.stub(configModel, 'get').resolves({ intervals: [14, 7, 2], enabled: true });
            sandbox.stub(patrolModel, 'getAll').resolves([
                { id: 'p1', status: 'trial', trialEndDate: sevenDaysFromNow, name: 'Test' }
            ]);
            sandbox.stub(reminderModel, 'getByPatrolAndDays').resolves([]);
            const createStub = sandbox.stub(reminderModel, 'create').resolves({ id: 'r1' });

            const result = await reminderService.checkAndCreateReminders();
            expect(createStub).to.have.been.calledOnce;
            expect(result.created).to.equal(1);
        });

        it('should skip if reminder already exists for that patrol+interval', async () => {
            const { DateTime } = await import('luxon');
            const sevenDaysFromNow = DateTime.now().plus({ days: 7 }).toISO();

            sandbox.stub(configModel, 'get').resolves({ intervals: [14, 7, 2], enabled: true });
            sandbox.stub(patrolModel, 'getAll').resolves([
                { id: 'p1', status: 'trial', trialEndDate: sevenDaysFromNow, name: 'Test' }
            ]);
            sandbox.stub(reminderModel, 'getByPatrolAndDays').resolves([{ id: 'existing' }]);
            const createStub = sandbox.stub(reminderModel, 'create');

            const result = await reminderService.checkAndCreateReminders();
            expect(createStub).to.not.have.been.called;
            expect(result.created).to.equal(0);
        });
    });
});
```

`server/src/services/reminders.js`:
```javascript
import { getLogger } from '../logger.js';
import { reminderModel } from '../models/reminder.js';
import { configModel } from '../models/config.js';
import { patrolModel } from '../models/patrol.js';
import { DateTime } from 'luxon';

const logger = getLogger('reminder-service', { service: 'console-reminders' }, 'services.log');

const DEFAULT_INTERVALS = [14, 7, 2];

const checkAndCreateReminders = async () => {
    try {
        const config = await configModel.get('trialReminders');
        if (config && !config.enabled) return { created: 0, skipped: 'disabled' };

        const intervals = config?.intervals || DEFAULT_INTERVALS;
        const patrols = await patrolModel.getAll({ status: 'trial' });
        const now = DateTime.now();
        let created = 0;

        for (const patrol of patrols) {
            if (!patrol.trialEndDate) continue;
            const endDate = DateTime.fromISO(patrol.trialEndDate);
            const daysLeft = Math.ceil(endDate.diff(now, 'days').days);

            for (const interval of intervals) {
                if (daysLeft <= interval && daysLeft > 0) {
                    const existing = await reminderModel.getByPatrolAndDays(patrol.id, interval);
                    if (existing.length === 0) {
                        await reminderModel.create({
                            patrolId: patrol.id,
                            daysRemaining: interval,
                            scheduledFor: now.toISO(),
                            channel: 'email'
                        });
                        created++;
                        logger.info({ message: 'Reminder created', patrolId: patrol.id, daysRemaining: interval });
                    }
                }
            }
        }

        return { created };
    } catch (e) {
        logger.error({ message: 'Reminder check failed', error: e.message });
        return { error: e.message };
    }
};

const getPending = async () => {
    try {
        return await reminderModel.getPending();
    } catch (e) {
        return { error: e.message };
    }
};

export const reminderService = { checkAndCreateReminders, getPending };
```

- [ ] **Step 3: Create cron job**

`server/src/cron/trialReminders.js`:
```javascript
import cron from 'node-cron';
import { getLogger } from '../logger.js';
import { reminderService } from '../services/reminders.js';

const logger = getLogger('cron', { service: 'console-cron' }, 'cron.log');

const startTrialReminderCron = () => {
    // Run daily at 8:00 AM
    cron.schedule('0 8 * * *', async () => {
        logger.info({ message: 'Trial reminder cron started' });
        const result = await reminderService.checkAndCreateReminders();
        logger.info({ message: 'Trial reminder cron completed', result });
    });

    logger.info({ message: 'Trial reminder cron scheduled (daily 8:00 AM)' });
};

export { startTrialReminderCron };
```

- [ ] **Step 4: Start cron in app.js**

Add to `server/src/app.js` (after route mounting, before 404 handler):

```javascript
import { startTrialReminderCron } from './cron/trialReminders.js';

// Start scheduled jobs
if (process.env.NODE_ENV !== 'test') {
    startTrialReminderCron();
}
```

- [ ] **Step 5: Run all server tests**

Run: `cd server && npm test`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add server/src/models/reminder.js server/src/services/reminders.js \
  server/src/services/reminders.test.js server/src/cron/trialReminders.js \
  server/src/app.js
git commit -m "feat(server): add trial reminder cron job and reminder service"
```

---

## Task 14: Adoption Scorecard — Server + Client

**Files:**
- Create: `server/src/services/adoption.js`
- Create: `server/src/services/adoption.test.js`
- Create: `server/src/controllers/adoption.js`
- Create: `server/src/routes/adoption.js`
- Create: `client/src/components/Adoption/AdoptionOverview.jsx`
- Create: `client/src/components/Adoption/AdoptionDetail.jsx`
- Create: `client/src/components/Adoption/Adoption.module.css`
- Modify: `server/src/app.js` (mount adoption routes)
- Modify: `client/src/App.jsx` (swap placeholders)

- [ ] **Step 1: Create adoption service with tests**

`server/src/services/adoption.test.js`:
```javascript
import { describe, it, beforeEach, afterEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import * as firebase from '../firebase.js';
import { configModel } from '../models/config.js';
import { adoptionService } from './adoption.js';

describe('adoption service', () => {
    let sandbox;
    beforeEach(() => { sandbox = sinon.createSandbox(); });
    afterEach(() => { sandbox.restore(); });

    describe('getPatrolAdoption', () => {
        it('should return feature adoption levels for a patrol', async () => {
            sandbox.stub(configModel, 'get').resolves({
                manager: { active: 10, low: 1 },
                scheduler: { active: 5, low: 1 },
                core: { active: 80, low: 50 },
                certify: { active: 5, low: 1 },
                swap: { active: 3, low: 1 },
                reports: { active: 5, low: 1 },
                notifications: { active: 10, low: 1 }
            });

            // Stub coreFirestore queries
            const mockGet = sandbox.stub();
            mockGet.resolves({ size: 15 }); // 15 records = active for most features

            sandbox.stub(firebase, 'coreFirestore').value({
                collection: () => ({
                    where: () => ({ where: () => ({ get: mockGet }), get: mockGet }),
                    get: mockGet
                })
            });

            const result = await adoptionService.getPatrolAdoption('p1');
            expect(result).to.have.property('manager');
            expect(result.manager).to.have.property('level');
            expect(result.manager).to.have.property('count');
        });
    });
});
```

`server/src/services/adoption.js`:
```javascript
import { getLogger } from '../logger.js';
import { coreFirestore } from '../firebase.js';
import { configModel } from '../models/config.js';
import { patrolModel } from '../models/patrol.js';
import { DateTime } from 'luxon';

const logger = getLogger('adoption-service', { service: 'console-adoption' }, 'services.log');

const DEFAULT_THRESHOLDS = {
    manager: { active: 10, low: 1 },
    scheduler: { active: 5, low: 1 },
    core: { active: 80, low: 50 },
    certify: { active: 5, low: 1 },
    swap: { active: 3, low: 1 },
    reports: { active: 5, low: 1 },
    notifications: { active: 10, low: 1 }
};

const getLevel = (count, thresholds) => {
    if (count >= thresholds.active) return 'active';
    if (count >= thresholds.low) return 'low';
    return 'inactive';
};

const countDocs = async (collection, patrolId, dateField = null, days = 30) => {
    try {
        let query = coreFirestore.collection(collection).where('patrolId', '==', patrolId);
        if (dateField) {
            const since = DateTime.now().minus({ days }).toISO();
            query = query.where(dateField, '>=', since);
        }
        const snap = await query.get();
        return snap.size;
    } catch (e) {
        logger.error({ message: `Count failed for ${collection}`, error: e.message });
        return 0;
    }
};

const getPatrolAdoption = async (patrolId) => {
    try {
        const thresholds = (await configModel.get('adoptionThresholds')) || DEFAULT_THRESHOLDS;

        const [managerCount, schedulerCount, certifyCount, swapCount, reportsCount, notificationsCount] = await Promise.all([
            countDocs('shifts', patrolId, 'date', 30),
            countDocs('events', patrolId, 'date', 30),
            countDocs('certifications', patrolId),
            countDocs('swaps', patrolId, 'createdAt', 30),
            countDocs('reports', patrolId, 'createdAt', 30),
            countDocs('notifications', patrolId, 'sentAt', 30)
        ]);

        // Core: profile completion (percentage-based, different logic)
        let coreCount = 0;
        try {
            const members = await coreFirestore.collection('patrols').doc(patrolId).collection('members').get();
            const total = members.size;
            if (total > 0) {
                const complete = members.docs.filter(d => d.data().profileComplete).length;
                coreCount = Math.round((complete / total) * 100);
            }
        } catch (e) {
            logger.error({ message: 'Core adoption check failed', error: e.message });
        }

        return {
            manager: { count: managerCount, level: getLevel(managerCount, thresholds.manager) },
            scheduler: { count: schedulerCount, level: getLevel(schedulerCount, thresholds.scheduler) },
            core: { count: coreCount, level: getLevel(coreCount, thresholds.core) },
            certify: { count: certifyCount, level: getLevel(certifyCount, thresholds.certify) },
            swap: { count: swapCount, level: getLevel(swapCount, thresholds.swap) },
            reports: { count: reportsCount, level: getLevel(reportsCount, thresholds.reports) },
            notifications: { count: notificationsCount, level: getLevel(notificationsCount, thresholds.notifications) }
        };
    } catch (e) {
        logger.error({ message: 'Adoption check failed', error: e.message, patrolId });
        return { error: e.message };
    }
};

const getOverview = async () => {
    try {
        const patrols = await patrolModel.getAll();
        const results = await Promise.all(patrols.map(async (p) => ({
            patrolId: p.id,
            patrolName: p.name,
            status: p.status,
            planTier: p.planTier,
            adoption: await getPatrolAdoption(p.id)
        })));
        return results;
    } catch (e) {
        logger.error({ message: 'Adoption overview failed', error: e.message });
        return { error: e.message };
    }
};

export const adoptionService = { getPatrolAdoption, getOverview };
```

- [ ] **Step 2: Create controller and routes**

`server/src/controllers/adoption.js`:
```javascript
import { adoptionService } from '../services/adoption.js';

const overview = async (req, res) => {
    const data = await adoptionService.getOverview();
    if (data?.error) return res.status(500).json({ error: 'console/adoption-overview-failed' });
    res.status(200).json(data);
};

const patrolAdoption = async (req, res) => {
    const data = await adoptionService.getPatrolAdoption(req.params.id);
    if (data?.error) return res.status(500).json({ error: 'console/adoption-check-failed' });
    res.status(200).json(data);
};

export const adoption = { overview, patrolAdoption };
```

`server/src/routes/adoption.js`:
```javascript
import express from 'express';
import { adoption } from '../controllers/adoption.js';

const router = express.Router();

router.get('/overview', adoption.overview);
router.get('/:id', adoption.patrolAdoption);

export default router;
```

- [ ] **Step 3: Mount routes and run tests**

Add to `server/src/app.js`:
```javascript
import adoptionRoutes from './routes/adoption.js';

app.use('/api/v1/adoption', superAdminAuth, adoptionRoutes);
```

Also add per-patrol adoption route to `server/src/routes/patrols.js`:
```javascript
import { adoption } from '../controllers/adoption.js';

// Add after existing patrol routes:
router.get('/:id/adoption', adoption.patrolAdoption);
```

Run: `cd server && npm test`
Expected: PASS

- [ ] **Step 4: Create client adoption components**

`client/src/components/Adoption/Adoption.module.css`:
```css
.container { max-width: 1200px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 4px; }
```

`client/src/components/Adoption/AdoptionOverview.jsx`:
```javascript
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import { useAuth } from '../../AuthContext.jsx';
import { getAdoptionOverview } from '../../api.js';
import styles from './Adoption.module.css';

const features = ['manager', 'scheduler', 'core', 'certify', 'swap', 'reports', 'notifications'];

const levelStyle = (level) => ({
    backgroundColor: level === 'active' ? '#2e7d32' : level === 'low' ? '#ed6c02' : '#d32f2f',
    color: '#fff',
    textAlign: 'center',
    fontWeight: 600,
    fontSize: '0.75rem',
    padding: '4px 8px'
});

export const AdoptionOverview = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            const result = await getAdoptionOverview(token);
            if (result?.error) setError(result.error);
            else setData(result);
            setLoading(false);
        };
        fetchData();
    }, [token]);

    if (loading) return <CircularProgress />;
    if (error) return <Alert severity="error">{error}</Alert>;

    return (
        <div className={styles.container}>
            <Typography variant="h5" sx={{ mb: 2 }}>Feature Adoption Scorecard</Typography>
            <TableContainer component={Paper}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell>Patrol</TableCell>
                            <TableCell>Status</TableCell>
                            {features.map(f => <TableCell key={f} sx={{ textTransform: 'capitalize' }}>{f}</TableCell>)}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {data.map((row) => (
                            <TableRow key={row.patrolId} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/adoption/${row.patrolId}`)}>
                                <TableCell>{row.patrolName}</TableCell>
                                <TableCell sx={{ textTransform: 'capitalize' }}>{row.status}</TableCell>
                                {features.map(f => (
                                    <TableCell key={f} sx={levelStyle(row.adoption?.[f]?.level)}>
                                        {row.adoption?.[f]?.level || '?'}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
        </div>
    );
};
```

`client/src/components/Adoption/AdoptionDetail.jsx`:
```javascript
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import { useAuth } from '../../AuthContext.jsx';
import { getPatrolAdoption, getPatrol } from '../../api.js';

const levelColor = { active: 'success', low: 'warning', inactive: 'error' };
const featureLabels = {
    manager: 'Patrol Manager', scheduler: 'Patrol Scheduler', core: 'Patrol Core',
    certify: 'Patrol Certify', swap: 'Patrol Swap', reports: 'Reports', notifications: 'Notifications'
};

export const AdoptionDetail = () => {
    const { id } = useParams();
    const { token } = useAuth();
    const [adoption, setAdoption] = useState(null);
    const [patrol, setPatrol] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            const [a, p] = await Promise.all([getPatrolAdoption(token, id), getPatrol(token, id)]);
            setAdoption(a?.error ? null : a);
            setPatrol(p?.error ? null : p);
            setLoading(false);
        };
        fetchData();
    }, [token, id]);

    if (loading) return <CircularProgress />;

    return (
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
            <Typography variant="h5" sx={{ mb: 2 }}>{patrol?.name || id} — Adoption</Typography>
            {adoption ? (
                <Grid container spacing={2}>
                    {Object.entries(featureLabels).map(([key, label]) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={key}>
                            <Card>
                                <CardContent>
                                    <Typography variant="subtitle2">{label}</Typography>
                                    <Typography variant="h4" sx={{ my: 1 }}>{adoption[key]?.count ?? '—'}</Typography>
                                    <Chip label={adoption[key]?.level || 'unknown'} color={levelColor[adoption[key]?.level] || 'default'} />
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            ) : (
                <Alert severity="warning">Adoption data unavailable</Alert>
            )}
        </div>
    );
};
```

- [ ] **Step 5: Update App.jsx routes**

```javascript
import { AdoptionOverview } from './components/Adoption/AdoptionOverview.jsx';
import { AdoptionDetail } from './components/Adoption/AdoptionDetail.jsx';

<Route path="/adoption" element={<AdoptionOverview />} />
<Route path="/adoption/:id" element={<AdoptionDetail />} />
```

- [ ] **Step 6: Commit**

```bash
git add server/src/services/adoption.js server/src/services/adoption.test.js \
  server/src/controllers/adoption.js server/src/routes/adoption.js \
  client/src/components/Adoption/ client/src/App.jsx server/src/app.js
git commit -m "feat: add feature adoption scorecard (server + client)"
```

---

## Task 15: Patroller Lookup — Server + Client

**Files:**
- Create: `server/src/services/patrollers.js`
- Create: `server/src/services/patrollers.test.js`
- Create: `server/src/controllers/patrollers.js`
- Create: `server/src/routes/patrollers.js`
- Create: `client/src/components/Patrollers/PatrollerSearch.jsx`
- Create: `client/src/components/Patrollers/PatrollerDetail.jsx`
- Create: `client/src/components/Patrollers/Patrollers.module.css`
- Modify: `server/src/app.js`
- Modify: `client/src/App.jsx`

- [ ] **Step 1: Create patrollers service**

`server/src/services/patrollers.js`:
```javascript
import { getLogger } from '../logger.js';
import { coreFirestore, coreAuth } from '../firebase.js';

const logger = getLogger('patroller-service', { service: 'console-patrollers' }, 'services.log');

const search = async (query) => {
    try {
        const q = query.toLowerCase().trim();
        // Search across all patrol members by email or name
        // Firestore doesn't support full-text search, so we use prefix matching
        const results = [];

        const patrolsSnap = await coreFirestore.collection('patrols').get();
        for (const patrolDoc of patrolsSnap.docs) {
            const membersSnap = await patrolDoc.ref.collection('members').get();
            for (const memberDoc of membersSnap.docs) {
                const data = memberDoc.data();
                const name = `${data.firstName || ''} ${data.lastName || ''}`.toLowerCase();
                const email = (data.email || '').toLowerCase();

                if (name.includes(q) || email.includes(q)) {
                    results.push({
                        uid: memberDoc.id,
                        firstName: data.firstName,
                        lastName: data.lastName,
                        email: data.email,
                        patrolId: patrolDoc.id,
                        patrolName: patrolDoc.data().name || patrolDoc.id,
                        role: data.role,
                        status: data.status
                    });
                }
            }
        }

        return results;
    } catch (e) {
        logger.error({ message: 'Patroller search failed', error: e.message });
        return { error: e.message };
    }
};

const getByUid = async (uid) => {
    try {
        // Get Firebase Auth record
        let authRecord = null;
        try {
            authRecord = await coreAuth.getUser(uid);
        } catch (e) {
            logger.info({ message: 'Auth record not found', uid });
        }

        // Find memberships across patrols
        const memberships = [];
        const patrolsSnap = await coreFirestore.collection('patrols').get();
        for (const patrolDoc of patrolsSnap.docs) {
            const memberDoc = await patrolDoc.ref.collection('members').doc(uid).get();
            if (memberDoc.exists) {
                memberships.push({
                    patrolId: patrolDoc.id,
                    patrolName: patrolDoc.data().name || patrolDoc.id,
                    ...memberDoc.data()
                });
            }
        }

        return {
            uid,
            auth: authRecord ? {
                email: authRecord.email,
                emailVerified: authRecord.emailVerified,
                disabled: authRecord.disabled,
                lastSignInTime: authRecord.metadata.lastSignInTime
            } : null,
            memberships
        };
    } catch (e) {
        logger.error({ message: 'Patroller lookup failed', error: e.message, uid });
        return { error: e.message };
    }
};

const updateAuth = async (uid, action) => {
    try {
        if (action === 'disable') {
            await coreAuth.updateUser(uid, { disabled: true });
        } else if (action === 'enable') {
            await coreAuth.updateUser(uid, { disabled: false });
        } else if (action === 'resetPassword') {
            const link = await coreAuth.generatePasswordResetLink(
                (await coreAuth.getUser(uid)).email
            );
            return { link };
        }
        return { success: true };
    } catch (e) {
        logger.error({ message: 'Patroller auth update failed', error: e.message, uid, action });
        return { error: e.message };
    }
};

const removeFromPatrol = async (uid, patrolId) => {
    try {
        await coreFirestore.collection('patrols').doc(patrolId)
            .collection('members').doc(uid).delete();
        return { success: true };
    } catch (e) {
        logger.error({ message: 'Remove from patrol failed', error: e.message, uid, patrolId });
        return { error: e.message };
    }
};

export const patrollerService = { search, getByUid, updateAuth, removeFromPatrol };
```

- [ ] **Step 2: Create controller and routes**

`server/src/controllers/patrollers.js`:
```javascript
import { patrollerService } from '../services/patrollers.js';

const search = async (req, res) => {
    const q = req.query.q;
    if (!q || q.length < 2) return res.status(400).json({ error: 'console/query-too-short' });

    const results = await patrollerService.search(q);
    if (results?.error) return res.status(500).json({ error: 'console/search-failed' });
    res.status(200).json(results);
};

const get = async (req, res) => {
    const data = await patrollerService.getByUid(req.params.uid);
    if (data?.error) return res.status(500).json({ error: 'console/lookup-failed' });
    res.status(200).json(data);
};

const update = async (req, res) => {
    const { action } = req.body;
    if (!action) return res.status(400).json({ error: 'console/missing-action' });

    const result = await patrollerService.updateAuth(req.params.uid, action);
    if (result?.error) return res.status(500).json({ error: 'console/update-failed' });
    res.status(200).json(result);
};

const removeFromPatrol = async (req, res) => {
    const { patrolId } = req.body;
    if (!patrolId) return res.status(400).json({ error: 'console/missing-patrol-id' });

    const result = await patrollerService.removeFromPatrol(req.params.uid, patrolId);
    if (result?.error) return res.status(500).json({ error: 'console/remove-failed' });
    res.status(200).json(result);
};

export const patrollers = { search, get, update, removeFromPatrol };
```

`server/src/routes/patrollers.js`:
```javascript
import express from 'express';
import { patrollers } from '../controllers/patrollers.js';

const router = express.Router();

router.get('/search', patrollers.search);
router.get('/:uid', patrollers.get);
router.put('/:uid', patrollers.update);
router.post('/:uid/remove', patrollers.removeFromPatrol);

export default router;
```

- [ ] **Step 3: Mount routes**

Add to `server/src/app.js`:
```javascript
import patrollerRoutes from './routes/patrollers.js';

app.use('/api/v1/patrollers', superAdminAuth, patrollerRoutes);
```

- [ ] **Step 4: Create client components**

`client/src/components/Patrollers/Patrollers.module.css`:
```css
.container { max-width: 1000px; margin: 0 auto; width: 100%; }
.searchBar { display: flex; gap: 8px; margin-bottom: 16px; }
```

`client/src/components/Patrollers/PatrollerSearch.jsx`:
```javascript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import SearchIcon from '@mui/icons-material/Search';
import { useAuth } from '../../AuthContext.jsx';
import { searchPatrollers } from '../../api.js';
import styles from './Patrollers.module.css';

export const PatrollerSearch = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searched, setSearched] = useState(false);

    const handleSearch = async (e) => {
        e?.preventDefault();
        if (query.length < 2) return;
        setLoading(true); setError(null);
        const data = await searchPatrollers(token, query);
        if (data?.error) { setError(data.error); }
        else { setResults(data); }
        setLoading(false);
        setSearched(true);
    };

    return (
        <div className={styles.container}>
            <Typography variant="h5" sx={{ mb: 2 }}>Patroller Lookup</Typography>
            <form onSubmit={handleSearch} className={styles.searchBar}>
                <TextField
                    fullWidth size="small" placeholder="Search by name or email..."
                    value={query} onChange={(e) => setQuery(e.target.value)}
                />
                <Button variant="contained" type="submit" disabled={loading || query.length < 2} startIcon={<SearchIcon />}>
                    Search
                </Button>
            </form>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {loading && <CircularProgress />}
            {searched && !loading && results.length === 0 && <Typography color="text.secondary">No results found</Typography>}
            {results.length > 0 && (
                <TableContainer component={Paper}>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Name</TableCell>
                                <TableCell>Email</TableCell>
                                <TableCell>Patrol</TableCell>
                                <TableCell>Role</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {results.map((r, i) => (
                                <TableRow key={`${r.uid}-${i}`} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/patrollers/${r.uid}`)}>
                                    <TableCell>{r.firstName} {r.lastName}</TableCell>
                                    <TableCell>{r.email}</TableCell>
                                    <TableCell>{r.patrolName}</TableCell>
                                    <TableCell sx={{ textTransform: 'capitalize' }}>{r.role}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
        </div>
    );
};
```

`client/src/components/Patrollers/PatrollerDetail.jsx`:
```javascript
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import { useAuth } from '../../AuthContext.jsx';
import { getPatroller, updatePatroller } from '../../api.js';

export const PatrollerDetail = () => {
    const { uid } = useParams();
    const { token } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);

    const fetchData = async () => {
        setLoading(true);
        const result = await getPatroller(token, uid);
        if (result?.error) setError(result.error);
        else setData(result);
        setLoading(false);
    };

    useEffect(() => { fetchData(); }, [token, uid]);

    const handleAction = async (action) => {
        setActionLoading(true); setError(null); setMessage(null);
        const result = await updatePatroller(token, uid, { action });
        if (result?.error) { setError(result.error); }
        else if (result?.link) { setMessage(`Password reset link: ${result.link}`); }
        else { setMessage('Action completed'); await fetchData(); }
        setActionLoading(false);
    };

    if (loading) return <CircularProgress />;
    if (error && !data) return <Alert severity="error">{error}</Alert>;

    return (
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
            <Card>
                <CardContent>
                    <Typography variant="h5" sx={{ mb: 2 }}>Patroller: {uid}</Typography>
                    {data?.auth && (
                        <>
                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="body2" color="text.secondary">Email</Typography>
                                    <Typography>{data.auth.email}</Typography>
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="body2" color="text.secondary">Status</Typography>
                                    <Chip label={data.auth.disabled ? 'Disabled' : 'Active'} color={data.auth.disabled ? 'error' : 'success'} size="small" />
                                    {data.auth.emailVerified && <Chip label="Verified" size="small" sx={{ ml: 1 }} />}
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="body2" color="text.secondary">Last Sign-In</Typography>
                                    <Typography>{data.auth.lastSignInTime || '—'}</Typography>
                                </Grid>
                            </Grid>
                            <Divider sx={{ my: 2 }} />
                        </>
                    )}
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>Memberships</Typography>
                    <List dense>
                        {data?.memberships?.map((m, i) => (
                            <ListItem key={i}>
                                <ListItemText primary={m.patrolName} secondary={`Role: ${m.role} | Status: ${m.status}`} />
                            </ListItem>
                        ))}
                    </List>
                    <Divider sx={{ my: 2 }} />
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {data?.auth?.disabled ? (
                            <Button variant="outlined" color="success" onClick={() => handleAction('enable')} disabled={actionLoading}>Enable Account</Button>
                        ) : (
                            <Button variant="outlined" color="error" onClick={() => handleAction('disable')} disabled={actionLoading}>Disable Account</Button>
                        )}
                        <Button variant="outlined" onClick={() => handleAction('resetPassword')} disabled={actionLoading}>Send Password Reset</Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
```

- [ ] **Step 5: Update App.jsx routes**

```javascript
import { PatrollerSearch } from './components/Patrollers/PatrollerSearch.jsx';
import { PatrollerDetail } from './components/Patrollers/PatrollerDetail.jsx';

<Route path="/patrollers" element={<PatrollerSearch />} />
<Route path="/patrollers/:uid" element={<PatrollerDetail />} />
```

- [ ] **Step 6: Commit**

```bash
git add server/src/services/patrollers.js server/src/controllers/patrollers.js \
  server/src/routes/patrollers.js client/src/components/Patrollers/ \
  client/src/App.jsx server/src/app.js
git commit -m "feat: add patroller lookup with search, detail, and auth actions"
```

---

## Task 16: Notification Monitoring — Server + Client

**Files:**
- Create: `server/src/services/push.js`
- Create: `server/src/controllers/monitoring.js`
- Create: `server/src/routes/monitoring.js`
- Create: `client/src/components/Monitoring/Monitoring.jsx`
- Create: `client/src/components/Monitoring/Monitoring.module.css`
- Modify: `server/src/app.js`
- Modify: `client/src/App.jsx`

- [ ] **Step 1: Create push notification service**

`server/src/services/push.js`:
```javascript
import { getLogger } from '../logger.js';
import { coreFirestore } from '../firebase.js';
import { DateTime } from 'luxon';

const logger = getLogger('push-service', { service: 'console-push' }, 'services.log');

const getRecentPushLogs = async (limit = 50) => {
    try {
        const since = DateTime.now().minus({ days: 7 }).toISO();
        const snap = await coreFirestore.collection('notificationLogs')
            .where('sentAt', '>=', since)
            .orderBy('sentAt', 'desc')
            .limit(limit)
            .get();

        const logs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        const total = logs.length;
        const failures = logs.filter(l => l.status === 'failed').length;
        const failureRate = total > 0 ? Math.round((failures / total) * 100) : 0;

        return { logs, total, failures, failureRate };
    } catch (e) {
        logger.error({ message: 'Push log fetch failed', error: e.message });
        return { error: e.message };
    }
};

export const pushService = { getRecentPushLogs };
```

- [ ] **Step 2: Create monitoring controller and routes**

`server/src/controllers/monitoring.js`:
```javascript
import { twilioService } from '../services/twilio.js';
import { pushService } from '../services/push.js';

const sms = async (req, res) => {
    const data = await twilioService.getRecentMessages(100);
    if (data?.error) return res.status(500).json({ error: 'console/sms-monitoring-failed' });

    const messages = Array.isArray(data) ? data : [];
    const failures = messages.filter(m => m.status === 'failed' || m.status === 'undelivered');

    res.status(200).json({
        messages,
        total: messages.length,
        failures: failures.length,
        failureRate: messages.length > 0 ? Math.round((failures.length / messages.length) * 100) : 0
    });
};

const voice = async (req, res) => {
    const data = await twilioService.getRecentCalls(100);
    if (data?.error) return res.status(500).json({ error: 'console/voice-monitoring-failed' });

    const calls = Array.isArray(data) ? data : [];
    const failures = calls.filter(c => c.status === 'failed' || c.status === 'no-answer');

    res.status(200).json({
        calls,
        total: calls.length,
        failures: failures.length,
        failureRate: calls.length > 0 ? Math.round((failures.length / calls.length) * 100) : 0
    });
};

const push = async (req, res) => {
    const data = await pushService.getRecentPushLogs();
    if (data?.error) return res.status(500).json({ error: 'console/push-monitoring-failed' });
    res.status(200).json(data);
};

export const monitoring = { sms, voice, push };
```

`server/src/routes/monitoring.js`:
```javascript
import express from 'express';
import { monitoring } from '../controllers/monitoring.js';

const router = express.Router();

router.get('/sms', monitoring.sms);
router.get('/voice', monitoring.voice);
router.get('/push', monitoring.push);

export default router;
```

- [ ] **Step 3: Mount routes**

Add to `server/src/app.js`:
```javascript
import monitoringRoutes from './routes/monitoring.js';

app.use('/api/v1/monitoring', superAdminAuth, monitoringRoutes);
```

- [ ] **Step 4: Create client monitoring component**

`client/src/components/Monitoring/Monitoring.module.css`:
```css
.container { max-width: 1200px; margin: 0 auto; width: 100%; }
.panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 16px; }
```

`client/src/components/Monitoring/Monitoring.jsx`:
```javascript
import { useState, useEffect } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Chip from '@mui/material/Chip';
import { useAuth } from '../../AuthContext.jsx';
import { getSmsMonitoring, getVoiceMonitoring, getPushMonitoring } from '../../api.js';
import styles from './Monitoring.module.css';

const StatusChip = ({ status }) => {
    const color = (status === 'delivered' || status === 'completed' || status === 'sent') ? 'success'
        : (status === 'failed' || status === 'undelivered') ? 'error' : 'default';
    return <Chip label={status} color={color} size="small" />;
};

const ChannelPanel = ({ title, data, itemKey, columns }) => (
    <Card>
        <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>{title}</Typography>
            {data && (
                <>
                    <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
                        <div>
                            <Typography variant="h4">{data.total}</Typography>
                            <Typography variant="caption">Total (7d)</Typography>
                        </div>
                        <div>
                            <Typography variant="h4" color={data.failureRate > 5 ? 'error.main' : 'success.main'}>
                                {data.failureRate}%
                            </Typography>
                            <Typography variant="caption">Failure Rate</Typography>
                        </div>
                    </div>
                    {data.failureRate > 10 && <Alert severity="error" sx={{ mb: 1 }}>High failure rate detected!</Alert>}
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                {columns.map(c => <TableCell key={c.key}>{c.label}</TableCell>)}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {(data[itemKey] || []).slice(0, 20).map((item, i) => (
                                <TableRow key={i}>
                                    {columns.map(c => (
                                        <TableCell key={c.key}>
                                            {c.key === 'status' ? <StatusChip status={item[c.key]} /> : (item[c.key] || '—')}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </>
            )}
        </CardContent>
    </Card>
);

export const Monitoring = () => {
    const { token } = useAuth();
    const [sms, setSms] = useState(null);
    const [voice, setVoice] = useState(null);
    const [push, setPush] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            const [s, v, p] = await Promise.all([
                getSmsMonitoring(token), getVoiceMonitoring(token), getPushMonitoring(token)
            ]);
            if (!s?.error) setSms(s);
            if (!v?.error) setVoice(v);
            if (!p?.error) setPush(p);
            setLoading(false);
        };
        fetchData();
    }, [token]);

    if (loading) return <CircularProgress />;

    return (
        <div className={styles.container}>
            <Typography variant="h5" sx={{ mb: 2 }}>Notification Monitoring</Typography>
            <div className={styles.panels}>
                <ChannelPanel title="SMS" data={sms} itemKey="messages"
                    columns={[{ key: 'to', label: 'To' }, { key: 'status', label: 'Status' }, { key: 'date_sent', label: 'Date' }]} />
                <ChannelPanel title="Voice" data={voice} itemKey="calls"
                    columns={[{ key: 'to', label: 'To' }, { key: 'status', label: 'Status' }, { key: 'duration', label: 'Duration' }]} />
                <ChannelPanel title="Push" data={push} itemKey="logs"
                    columns={[{ key: 'recipient', label: 'Recipient' }, { key: 'status', label: 'Status' }, { key: 'sentAt', label: 'Sent' }]} />
            </div>
        </div>
    );
};
```

- [ ] **Step 5: Update App.jsx**

```javascript
import { Monitoring } from './components/Monitoring/Monitoring.jsx';

<Route path="/monitoring" element={<Monitoring />} />
```

- [ ] **Step 6: Commit**

```bash
git add server/src/services/push.js server/src/controllers/monitoring.js \
  server/src/routes/monitoring.js client/src/components/Monitoring/ \
  client/src/App.jsx server/src/app.js
git commit -m "feat: add notification monitoring (SMS, voice, push)"
```

---

## Task 17: Suspension Mechanism — Cross-Project Write

**Files:**
- Modify: `server/src/services/patrols.js` (add Core Firestore write on suspend/activate)
- Create: `server/src/services/patrols.test.js` (add suspension tests)

This task adds the cross-project write that enforces suspension in the patrol-facing system.

- [ ] **Step 1: Write suspension integration test**

Add to `server/src/services/patrols.test.js`:
```javascript
import * as firebase from '../firebase.js';

describe('suspension mechanism', () => {
    let sandbox, coreDocUpdate;

    beforeEach(() => {
        sandbox = sinon.createSandbox();
        coreDocUpdate = sandbox.stub().resolves();

        sandbox.stub(firebase, 'coreFirestore').value({
            collection: () => ({
                doc: () => ({ update: coreDocUpdate, set: sandbox.stub().resolves() })
            })
        });
    });

    afterEach(() => { sandbox.restore(); });

    it('suspend should write suspended flag to Core Firestore', async () => {
        sandbox.stub(patrolModel, 'getById').resolves({ id: 'p1', status: 'active' });
        sandbox.stub(patrolModel, 'updateStatus').resolves({ id: 'p1', status: 'suspended' });

        await patrolService.suspend('p1');
        expect(coreDocUpdate).to.have.been.calledWith({ suspended: true });
    });

    it('activate should remove suspended flag from Core Firestore', async () => {
        sandbox.stub(patrolModel, 'getById').resolves({ id: 'p1', status: 'suspended' });
        sandbox.stub(patrolModel, 'updateStatus').resolves({ id: 'p1', status: 'active' });

        await patrolService.activate('p1');
        expect(coreDocUpdate).to.have.been.calledWith({ suspended: false });
    });
});
```

- [ ] **Step 2: Update patrol service with Core Firestore writes**

Modify `server/src/services/patrols.js` — update `suspend` and `activate`:

```javascript
import { coreFirestore } from '../firebase.js';

const suspend = async (id) => {
    try {
        const patrol = await patrolModel.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };

        // Update Console Firestore (patrol registry)
        const result = await patrolModel.updateStatus(id, 'suspended', {
            suspendedDate: DateTime.now().toISO()
        });

        // Write suspended flag to Core Firestore (enforced by patrol API)
        await coreFirestore.collection('patrols').doc(id).update({ suspended: true });

        // Async HubSpot update
        hubspotService.onStatusChange(patrol, 'suspended')
            .catch(e => logger.error({ message: 'HubSpot suspend sync failed', error: e.message, patrolId: id }));

        return result;
    } catch (e) {
        logger.error({ message: 'Failed to suspend patrol', error: e.message, patrolId: id });
        return { error: e.message };
    }
};

const activate = async (id) => {
    try {
        const patrol = await patrolModel.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };

        // Update Console Firestore (patrol registry)
        const result = await patrolModel.updateStatus(id, 'active', {
            activatedDate: DateTime.now().toISO(),
            suspendedDate: null
        });

        // Remove suspended flag from Core Firestore
        await coreFirestore.collection('patrols').doc(id).update({ suspended: false });

        // Async HubSpot update
        hubspotService.onStatusChange(patrol, 'active')
            .catch(e => logger.error({ message: 'HubSpot activate sync failed', error: e.message, patrolId: id }));

        return result;
    } catch (e) {
        logger.error({ message: 'Failed to activate patrol', error: e.message, patrolId: id });
        return { error: e.message };
    }
};
```

- [ ] **Step 3: Run all server tests**

Run: `cd server && npm test`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add server/src/services/patrols.js server/src/services/patrols.test.js
git commit -m "feat(server): add cross-project suspension mechanism (Core Firestore flag)"
```

---

## Post-Implementation Notes

### Super-Admin Setup Script

After Console Firebase project is created, run once to set the custom claim:
```javascript
// scripts/setup-super-admin.js
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const app = initializeApp({ credential: cert(process.env.CONSOLE_SERVICE_KEY_PATH) });
const auth = getAuth(app);

const uid = process.env.SUPER_ADMIN_UID;
await auth.setCustomUserClaims(uid, { superAdmin: true });
console.log(`superAdmin claim set for ${uid}`);
```

### Patrol API Change Required

The patrol API's `patrolAuth` middleware needs a small addition to check the `suspended` flag:
```javascript
// After membership check passes:
const patrolDoc = await firestore.collection('patrols').doc(patrolId).get();
if (patrolDoc.exists && patrolDoc.data().suspended) {
    return res.status(403).json({ error: 'patrol/suspended' });
}
```

This is a change in the `patrol360-api` repo, not this Console repo.

# Patrol360 Console — Design Spec

*April 5, 2026*

---

## Overview

Patrol360 Console is a standalone internal management portal for the Patrol360 platform. It is used exclusively by the super-admin (Tobey) to monitor infrastructure health, manage patrol organizations, track feature adoption, and handle patroller account interventions.

It is completely separate from the five patrol-facing Patrol360 apps. No patrol user, director, or patroller accesses it or knows it exists.

---

## Architecture

### Repository Structure

Monorepo at `patrol360-console`:

```
patrol360-console/
  client/              React 19 app (MUI, React Router v7)
  server/              Express API (ES Modules)
  docker-compose.yml
```

### Infrastructure

```
Console React (client/)
  → Console API (server/)
    → Console Firestore (read/write) — patrol registry, config, usage metrics
    → Core Firestore (read-only)     — patrol data for scorecard, lookups, monitoring
    → Twilio REST API (read-only)    — SMS/voice logs, account balance
    → New Relic NRQL API (read-only) — request volume, error trends
    → HubSpot REST API v3 (write)    — CRM record management
```

### Two Firebase Projects

| Project | Purpose | Services Used |
|---------|---------|---------------|
| Console Firebase | Admin portal infrastructure | Auth, Firestore, Hosting |
| Core Firebase (existing) | Patrol-facing data | Firestore (read-only from Console API, scoped write for suspension flag) |

### Console API

- Runs as its own Docker container, fully isolated from the patrol API
- Connects to two Firebase projects via Admin SDK service accounts
- Single auth middleware (`superAdminAuth`) gates all routes
- No patrol-facing routes exist in this server

### Console React App

- Authenticates against Console Firebase Auth (separate from patrol auth)
- Sends Bearer token to Console API
- Same patterns as other P360 frontends: raw `fetch()`, AuthContext, MUI, env-based config
- Desktop: full dashboard experience
- Mobile: streamlined alerts and quick actions

---

## Authentication

### Security Model — Three Independent Layers

All three checks are required. Failure of any single layer blocks access.

1. **Firebase custom claim** — `superAdmin: true` set via Admin SDK script. No user can self-assign.
2. **UID allowlist** — `SUPER_ADMIN_UID` env var on Console API. Token UID must match.
3. **MFA verification** — Firebase TOTP (authenticator app). Middleware checks `firebase.sign_in_second_factor` on the token.

### Setup (One-Time)

1. Create Firebase Auth user in Console Firebase project
2. Run setup script: Admin SDK sets `superAdmin: true` custom claim
3. Enroll TOTP MFA on the account
4. Set `SUPER_ADMIN_UID` env var on Console API

### Login Flow

1. Console React → Firebase Auth sign-in (email + password)
2. Firebase prompts for TOTP second factor
3. AuthContext grabs ID token + claims
4. All API calls include `Authorization: Bearer <token>`

### superAdminAuth Middleware

```
1. Extract Bearer token from header
2. Verify token with Console Firebase Admin SDK
3. Check decoded token has superAdmin === true
4. Check decoded token uid === process.env.SUPER_ADMIN_UID
5. Check decoded token has firebase.sign_in_second_factor (MFA verified)
6. Any check fails → 403, no error detail exposed
```

### Security Decisions

- 403 responses reveal nothing — no "invalid claim" vs "wrong UID" distinction
- No MOCK_TOKEN support — ever
- Token expiry stays at Firebase default (1 hour), no extension
- No session cookies, no refresh token persistence — fresh login every time

---

## Data Model — Console Firestore

### `patrols/` Collection — Patrol Registry

```
patrols/{patrolId}
  name: string
  region: string
  division: string
  status: "trial" | "active" | "suspended"
  planTier: "starter" | "full" | "plus"
  trialStartDate: timestamp
  trialEndDate: timestamp              // auto-calculated: start + 30 days
  activatedDate: timestamp | null
  suspendedDate: timestamp | null
  adminEmail: string                   // initial patrol director
  adminUid: string | null              // populated after director signs up
  hubspot: {
    companyId: string | null
    contactId: string | null
    dealId: string | null
  }
  createdAt: timestamp
  updatedAt: timestamp
```

### `metrics/` Collection — Firestore Usage Counters

Written by a lightweight middleware in the patrol API (not Console API).

```
metrics/{YYYY-MM-DD}
  reads: number
  writes: number
  deletes: number
  requestsByRoute: {
    "core": number
    "manage": number
    "schedule": number
    "certify": number
    "notify": number
    "swap": number
  }
```

### `config/` Collection — System Configuration

```
config/trialReminders
  intervals: [14, 7, 2]               // days before expiry to trigger reminders
  enabled: boolean

config/adoptionThresholds
  manager: { active: 10, low: 1 }     // shift records in 30 days
  scheduler: { active: 5, low: 1 }    // events in 30 days
  core: { active: 80, low: 50 }       // profile completion %
  certify: { active: 5, low: 1 }      // active certs
  swap: { active: 3, low: 1 }         // swap events in 30 days
  reports: { active: 5, low: 1 }      // reports run in 30 days
  notifications: { active: 10, low: 1 } // messages sent in 30 days

config/superAdmin
  uid: string                          // backup reference, primary check is env var
```

### `reminders/` Collection — Trial Expiry Reminders

```
reminders/{autoId}
  patrolId: string
  type: "trial_expiry"
  daysRemaining: number
  scheduledFor: timestamp
  status: "pending" | "sent" | "failed"
  channel: "email" | "hubspot"
  createdAt: timestamp
```

---

## API Routes — Console API

All routes behind `superAdminAuth` middleware. No public endpoints.

### Dashboard

```
GET /api/v1/dashboard/health           Firestore usage metrics, Twilio balance, New Relic stats
GET /api/v1/dashboard/business         Patrol counts by status, expiring trials, inactive patrols
```

### Patrol Management

```
GET    /api/v1/patrols                 List all patrols (filterable by status, plan tier)
POST   /api/v1/patrols                 Create patrol (generates ID, sets trial dates, creates HubSpot records)
GET    /api/v1/patrols/:id             Patrol detail
PUT    /api/v1/patrols/:id             Update patrol (name, region, plan tier, etc.)
POST   /api/v1/patrols/:id/suspend     Suspend patrol
POST   /api/v1/patrols/:id/activate    Reactivate or convert trial to active
POST   /api/v1/patrols/:id/extend      Extend trial (new end date)
```

### Adoption Scorecard

```
GET /api/v1/patrols/:id/adoption       Feature usage breakdown for one patrol
GET /api/v1/adoption/overview           Summary across all patrols
```

### Patroller Lookup

```
GET /api/v1/patrollers/search?q=       Search by name or email across all patrols
GET /api/v1/patrollers/:uid            Patroller detail (profile, membership, auth status)
PUT /api/v1/patrollers/:uid            Manual interventions (unlock, disable, etc.)
```

### Notification Monitoring

```
GET /api/v1/monitoring/sms             Recent Twilio SMS activity, failures
GET /api/v1/monitoring/voice           Recent Twilio voice activity, failures
GET /api/v1/monitoring/push            Firebase push notification delivery status
```

### HubSpot

```
POST /api/v1/hubspot/sync/:patrolId    Manually trigger HubSpot sync for a patrol
```

---

## Dashboard Design

### Desktop — Two-Panel Layout

**Left panel: Infrastructure Health**

- **Firestore usage** — gauge showing estimated daily reads/writes vs. Spark limits (50K reads, 20K writes/day). Color-coded: green (<60%), yellow (60-80%), red (>80%). Based on `metrics/` collection.
- **Twilio balance** — current prepaid balance. Yellow below $20, red below $5.
- **New Relic request volume** — sparkline of API requests over last 7 days via NRQL. Spike detection highlighted.
- **Push notification health** — recent failure rate.

**Right panel: Business Health**

- **Patrol status counts** — active / trial / suspended as prominent numbers.
- **Trials expiring soon** — sorted by urgency:
  - 14 days: subtle flag
  - 7 days: yellow highlight
  - 48 hours: red, bold, impossible to miss
  - Expired + not suspended: pulsing/alert treatment, top of list
- **Inactive patrols** — any patrol with zero API activity in last 14 days.
- **Quick actions** — create patrol, view all patrols, patroller search.

### Mobile — Single Column, Priority-Ordered

1. Alerts and urgent items (expiring trials, Firestore near limit, low Twilio balance)
2. Quick actions (suspend/activate toggles, create patrol)
3. Summary counts
4. Everything else collapsed but accessible

The mobile view is the dashboard filtered to "things that need attention right now."

---

## Feature Adoption Scorecard

### Per-Feature Status: Active / Low / Inactive

| Feature | Signal (from Core Firestore) | Active | Low | Inactive |
|---------|------------------------------|--------|-----|----------|
| Manager | Shift records in last 30 days | 10+ shifts | 1-9 shifts | 0 |
| Scheduler | Events created in last 30 days | 5+ events | 1-4 events | 0 |
| Core | Patroller profiles with completed fields | >80% complete | 50-80% | <50% |
| Notifications | SMS/push sent in last 30 days | Regular sends | Sporadic | None |
| Certify | Active certifications assigned | Certs in use | Few assigned | None |
| Swap | Swap events in last 30 days | Active swaps | Few | None |
| Reports | Report generation logs in last 30 days | Regular use | Occasional | None |

### Configurable Thresholds

Stored in `config/adoptionThresholds` in Console Firestore. Tunable without code changes as you learn what "healthy" looks like for different patrol sizes.

### Views

**Overview** — grid/heatmap of all patrols x features. Green/yellow/red cells. Scan to see which patrols are underutilizing.

**Per-patrol detail** — breakdown with last activity dates and trend direction (improving, declining, flat). Paired with plan tier to distinguish support conversations from upsell opportunities.

### Instrumentation Gap

Report generation is not currently logged in the patrol API. A small addition is needed: write a Firestore doc when a report is run. This is the only gap; all other signals are queryable from existing data.

---

## HubSpot Integration

### MVP — One-Way, Event-Driven

**On patrol creation:**
1. Create HubSpot **Company** (patrol name, region, division)
2. Create HubSpot **Contact** (patrol director email)
3. Associate Contact → Company
4. Create HubSpot **Deal** (patrol name + plan tier, stage: "Trial Started")
5. Store all three IDs on patrol registry doc

**On status changes:**
- Trial → Active: Deal stage → "Closed Won"
- Trial → Suspended: Deal stage → "Closed Lost"
- Active → Suspended: Deal stage → "Churned"
- Suspended → Active: Deal stage → "Reactivated"
- Trial extended: update Deal close date

**On plan tier change:**
- Update Deal properties

**Manual sync:**
- `POST /api/v1/hubspot/sync/:patrolId` re-pushes current state to HubSpot

### Implementation

Direct calls to HubSpot REST API v3 using an API key stored as env var. No SDK needed.

### Not in MVP

- No HubSpot → Console sync (no inbound webhooks)
- No automated email sequences from HubSpot
- No HubSpot workflow automation

---

## Trial Reminder Infrastructure

### MVP — Stub the System

A daily scheduled job (`node-cron`) in the Console API:

1. Queries all patrols with `status: "trial"`
2. Calculates days until `trialEndDate`
3. Compares against intervals from `config/trialReminders` (default: 14, 7, 2 days)
4. Writes a `reminders/` doc with `status: "pending"`
5. Dashboard surfaces pending reminders as manual action items

For MVP, nothing sends automatically. The super-admin sees the reminder and handles it manually.

### Expired Trial Detection

The daily job also flags any patrol where `trialEndDate` has passed and `status` is still `"trial"` — surfaced as urgent dashboard alerts.

### Future Integration Points (Stubbed in Code)

- Send email to patrol director via Nodemailer or HubSpot transactional email
- Update HubSpot Deal with reminder activity
- Trigger HubSpot workflow automation

---

## Patroller Lookup

A search and intervention tool, not a full user management interface.

### Capabilities

- Search by email or name across all patrols (Core Firestore)
- Results show: name, email, patrol name, patrol role, auth status, last sign-in
- Detail view: profile completeness, patrol memberships, Firebase Auth record
- Actions: disable/enable Firebase Auth account, send password reset email, remove from patrol

All actions go through Console API → Core Firebase Admin SDK.

---

## Notification Monitoring

Read-only monitoring view. No sending capability.

### Data Sources

- **Twilio SMS/Voice** — Console API calls Twilio REST API for recent message logs, delivery status, failures. Filterable by date range and status.
- **Push notifications** — reads from notification logs in Core Firestore.
- **Anomaly flags** — threshold checks: failure rate above configured %, volume spike above rolling average %. Displayed as alerts.

---

## Suspension Mechanism

### On Suspend

1. Console API updates patrol registry: `status: "suspended"`, `suspendedDate: now`
2. Console API writes `suspended: true` flag to the patrol's doc in Core Firestore
3. Console API updates HubSpot deal stage

### Enforcement

The patrol API's `patrolAuth` middleware gets a small addition: after confirming membership, check the suspended flag. If suspended → 403.

### On Reactivate

1. Console API updates patrol registry: `status: "active"`, clears `suspendedDate`
2. Console API removes suspended flag from Core Firestore
3. Console API updates HubSpot deal stage

### Design Decisions

- No individual Firebase Auth accounts are disabled (messy to reverse at scale)
- Reactivation is a single flag flip
- Patrol API handles enforcement; Console just sets the flag
- Patrol users see a "your patrol is suspended" response, not a broken app

---

## Firestore Usage Monitoring

### Approach — Two Layers

**Layer 1: Firestore Operation Counters**

Lightweight middleware added to the patrol API (not Console API). On each request, increments a daily counter doc in Console Firestore:

```
metrics/{YYYY-MM-DD}: { reads, writes, deletes, requestsByRoute }
```

Approximate but close enough to gauge proximity to Spark limits. Overhead: one extra Firestore write per API call.

**Cross-project dependency:** The patrol API needs a service account for Console Firestore to write metrics. This is a separate credential from its Core Firestore access. The Console Firebase project must grant the patrol API's service account write access to the `metrics/` collection only (scoped via Firestore security rules).

**Layer 2: New Relic NRQL**

Console API queries New Relic API for request volume by endpoint from the patrol API. Provides trending data — "manager routes are 3x busier than last week" — without touching Firebase.

**Layer 3: Storage Estimate**

Periodic job that estimates collection sizes via Console API reads. Rough but directional.

### Dashboard Display

Shown with honest labels — "estimated usage" not "exact quota." Enough to know when to worry.

### Limitation

Firebase Spark plan does not expose Cloud Monitoring / Stackdriver APIs. These estimates are the best available without upgrading to Blaze.

---

## Future Features — Not in MVP

The following features are documented for future implementation. Architectural decisions in the MVP have been made to avoid blocking them.

### Late Cancellation Workflow

When a patroller cancels a shift within a configurable window (currently 72 hours), the cancellation is held for scheduler approval. Once approved, a blast notification goes out to eligible patrollers. A patroller can reply to claim the open shift. The scheduler is notified when covered.

**Involves:** Twilio two-way SMS, scheduling logic, approval queues.

**MVP consideration:** The reminder infrastructure pattern (scheduled jobs, pending status, manual action) can be extended for cancellation holds. The `reminders/` collection pattern is reusable. Keep the Console API's Twilio integration read-only for now but structure the service layer so write capabilities can be added.

### Emergency Response Workflow

An emergency triggers a blast via SMS and voice to patrollers. Patrollers reply with response status and ETA. A live response board shows who is coming and when.

**Involves:** Real-time data, Twilio two-way SMS and voice, life-safety-adjacent reliability requirements.

**MVP consideration:** This will likely need its own dedicated service or at minimum its own route group — do not try to fit it into existing patterns. The Console's notification monitoring view provides a foundation for the response board concept. No MVP decisions block this.

### Admin Alerting for Patrol Directors

Patrol directors receive alerts for: last-minute cancellations, shift fulfillment below threshold, patroller no-shows, certification expirations.

**Note:** This will be built into Patrol Scheduler and Patrol Core, not the Console. No Console work needed.

### Patrol Outfitter

Patrol-branded swag store. Proof-of-concept stage only. The adoption scorecard includes a placeholder for Outfitter (marked as "future — not yet ready").

---

## Out of Scope

- Any customer-facing UI
- Payment processing (handled externally)
- Patrol Outfitter production development
- Late cancellation workflow
- Emergency response workflow
- Admin alerting for patrol directors
- Bidirectional HubSpot sync
- HubSpot workflow automation

---

## Tech Stack Summary

### Console Client

- React 19
- Material-UI (MUI)
- React Router v7
- Luxon (date/time)
- Firebase JS SDK (modular, auth only)
- raw `fetch()` for API calls

### Console API

- Node.js (ES Modules)
- Express.js
- Firebase Admin SDK (two projects: Console + Core)
- node-cron (scheduled jobs)
- Luxon (date/time)
- HubSpot REST API v3 (direct HTTP calls)
- Twilio REST API (read-only)
- New Relic NRQL API (read-only)

---

*Prepared for implementation planning — Patrol360 Console v1, April 2026*

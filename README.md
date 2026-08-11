# CareThread — Hospital ops that stay connected between visits

CareThread is a multi-tenant hospital operations app. The big idea: **each hospital
gets its own PostgreSQL database**, so clinical data never shares a table with
another facility. A small “master” database only handles logins and which
hospital someone belongs to.

- **API** — NestJS, TypeORM, PostgreSQL
- **Web app** — React, Vite, TypeScript, Tailwind, TanStack Query
- **Sign-in** — email/password or Google OAuth. Short-lived JWTs plus rotating
  refresh tokens. **Nobody can self-register** — admins create accounts.

---

## Who can do what

| Role             | Scope       | What they can do                                                              |
| ---------------- | ----------- | ----------------------------------------------------------------------------- |
| `SUPER_ADMIN`    | Platform    | Create/update/delete hospitals; peek at each hospital’s stats and directories |
| `HOSPITAL_ADMIN` | One hospital| Dashboard, manage doctors & patients, book appointments                       |
| `DOCTOR`         | One hospital| **Read-only**: their upcoming and past visits                                 |
| `PATIENT`        | One hospital| **Read-only**: their upcoming and past visits                                 |

Hospital roles stay inside their facility. Super admins work across the platform.

---

## How tenancy and auth fit together

Clinical records never sit in a shared database. The master DB keeps a slim
`auth_users` table so we can check credentials and send someone to the right
hospital. Doctors, patients, and appointments live **only** inside that
hospital’s database.

```
┌────────────────────── master DB (hospital_master) ──────────────────────┐
│  tenants          auth_users               refresh_tokens                │
│  (hospitals)      (login registry, all     (hashed, rotating)            │
│                    roles → tenant + role)                                │
└──────────────────────────────────────────────────────────────────────────┘
        │ slug                         │ tenantSlug on the JWT
        ▼                              ▼
┌── hospital_tenant_st-marys ──┐  ┌── hospital_tenant_riverside ──┐
│  doctors  patients           │  │  doctors  patients            │
│  appointments                │  │  appointments                 │
└──────────────────────────────┘  └───────────────────────────────┘
```

Every JWT carries `tenantSlug`. A `TenantInterceptor` opens (and caches) a
TypeORM connection for that hospital and hangs it on the request. Queries only
ever hit that connection, so one hospital can’t see another’s data.

---

## What you need

- **Node.js** 18+ (we’ve run it on 24)
- **PostgreSQL** 14+
- A Postgres role that can **`CREATEDB`** (so we can spin up tenant DBs)

Create the role once (match whatever’s in `backend/.env`):

```sql
CREATE ROLE hospital WITH LOGIN PASSWORD 'hospital_pass' CREATEDB;
```

---

## Getting started

### 1. Backend

```bash
cd backend
cp .env.example .env          # tweak DB creds / secrets / Google OAuth
npm install
npm run seed                  # master DB + 2 demo hospitals
npm run start:dev             # http://localhost:3000/api
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env          # VITE_API_URL defaults to http://localhost:3000/api
npm install
npm run dev                   # http://localhost:5173
```

Open **http://localhost:5173** and sign in with a demo account below.

### 3. MCP server (optional — Claude Code / Cursor)

```bash
cd mcp-server
npm install
npm run build
```

Point your MCP client at `mcp-server/dist/index.js` — details in
[`mcp-server/README.md`](mcp-server/README.md).

---

## Demo logins

Seeding builds two stocked hospitals. **Shared password:** `Password123!`

| Role           | Email                       | Hospital                    |
| -------------- | --------------------------- | --------------------------- |
| Super Admin    | `superadmin@hospital.io`    | —                           |
| Hospital Admin | `admin@stmarys.io`          | St. Mary's General Hospital |
| Hospital Admin | `admin@riverside.io`        | Riverside Medical Center    |
| Doctor         | `alan.grant@stmarys.io`     | St. Mary's General Hospital |
| Doctor         | `meredith.grey@riverside.io`| Riverside Medical Center    |
| Patient        | `john.hammond@example.com`  | St. Mary's General Hospital |
| Patient        | `george.omalley@example.com`| Riverside Medical Center    |

The login page also has one-click buttons that fill each role in for you.

---

## Google OAuth

Drop real credentials into `backend/.env`:

```
GOOGLE_CLIENT_ID=...apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback
```

Add that callback as an **Authorized redirect URI** in Google Cloud. Because
people can’t self-register, the Google email already has to exist in
`auth_users` or we turn them away.

---

## Handy scripts

**Backend**

| Command            | Description                                        |
| ------------------ | -------------------------------------------------- |
| `npm run start:dev`| API with hot reload                                |
| `npm run build`    | Compile to `dist/`                                 |
| `npm run seed`     | Rebuild demo data (safe to re-run)                 |
| `npm run db:reset` | Drop master DB and **every** tenant DB             |

**Frontend**

| Command           | Description                    |
| ----------------- | ------------------------------ |
| `npm run dev`     | Local Vite server              |
| `npm run build`   | Type-check + production build  |
| `npm run preview` | Serve the production build     |

---

## API at a glance

Everything lives under `/api`. Unless it’s public, send a `Bearer` access token.

| Method & path                     | Role(s)                         | Purpose                          |
| --------------------------------- | ------------------------------- | -------------------------------- |
| `POST /auth/login` (public)       | any                             | Password sign-in                 |
| `POST /auth/refresh` (public)     | any                             | Rotate the token pair            |
| `POST /auth/logout` (public)      | any                             | Kill a refresh token             |
| `GET  /auth/google` (public)      | any                             | Start Google OAuth               |
| `GET  /auth/me`                   | any                             | Who am I                         |
| `GET/POST/PATCH/DELETE /tenants`  | `SUPER_ADMIN`                   | Hospital lifecycle               |
| `GET  /tenants/:id/stats`         | `SUPER_ADMIN`                   | Metrics for one hospital         |
| `GET  /stats/hospital`            | `HOSPITAL_ADMIN`                | Own-facility dashboard           |
| `... /doctors`, `... /patients`   | `HOSPITAL_ADMIN`                | Clinician / patient CRUD         |
| `GET  /appointments`              | `HOSPITAL_ADMIN/DOCTOR/PATIENT` | Role-filtered list (`?view=`)    |
| `POST/PATCH/DELETE /appointments` | `HOSPITAL_ADMIN`                | Schedule and update visits       |
| `POST /journeys/generate`         | `HOSPITAL_ADMIN/DOCTOR`         | AI care-plan draft               |
| `GET/POST /journeys`              | `HOSPITAL_ADMIN/DOCTOR`         | List / save journeys             |
| `GET  /engagement/caseload`       | `HOSPITAL_ADMIN/DOCTOR`         | Between-visits board             |
| `POST /engagement/sms`            | `HOSPITAL_ADMIN/DOCTOR`         | Outbound SMS (needs consent)     |

UI routes: **/hospital/journeys**, **/hospital/between-visits** (same under
`/doctor/…`).

More detail: [`docs/engagement-and-ai.md`](docs/engagement-and-ai.md).

> **Heads up:** Dev uses TypeORM `synchronize: true` for master and tenant
> schemas. Switch to migrations before you ship for real.

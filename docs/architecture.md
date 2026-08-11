# Architecture: tenancy & how a request finds its hospital

CareThread isolates hospitals with a **database-per-tenant** layout. Each
facility gets its own PostgreSQL database. Login and “which hospital is this?”
live in a compact **master** database.

## Why separate databases?

- **Real isolation.** Clinician, patient, and appointment rows exist *only*
  inside that hospital’s database. There’s no shared `tenantId` filter you can
  forget, and no RLS policy to misconfigure — another facility’s data is simply
  on another connection.
- **Smaller blast radius.** A bad migration or accidental `DROP` hurts one
  hospital, not the whole platform.
- **The tradeoff.** More pools and duplicated schemas to operate. That’s fine
  when you’re not running thousands of tenants and isolation matters most.

## Two tiers of storage

```
┌────────────────────── master DB: hospital_master ──────────────────────┐
│  tenants           auth_users            refresh_tokens    invitations  │
│  (hospitals)       (login registry,      (hashed,          (hashed,     │
│                     ALL roles →           rotating)         single-use)  │
│                     tenant + role)                                      │
└─────────────────────────────────────────────────────────────────────────┘
        │ slug                          │ tenantSlug (denormalised on auth_users
        ▼                               ▼          and carried on the JWT)
┌── hospital_tenant_st-marys ──┐   ┌── hospital_tenant_riverside ──┐
│  doctors   patients          │   │  doctors   patients           │
│  appointments                │   │  appointments                 │
└──────────────────────────────┘   └───────────────────────────────┘
```

**Master** (`config: db.masterName`, default `hospital_master`) only holds
auth/routing tables — see [data-model.md](data-model.md): `tenants`,
`auth_users`, `refresh_tokens`, `invitations`.

**Tenant** (`${db.tenantPrefix}${slug}`, e.g. `hospital_tenant_st-marys`) holds
clinical and profile data: `doctors`, `patients`, `appointments`, plus the
engagement tables.

How the tiers connect:
- `auth_users.tenantId` / `auth_users.tenantSlug` point a login at its hospital.
- `auth_users.profileId` references `doctors.id` or `patients.id` in the tenant
  DB (null for `SUPER_ADMIN` and `HOSPITAL_ADMIN`).
- `doctors.authUserId` / `patients.authUserId` point back to the master login.

SQL can’t enforce those cross-database links as foreign keys, so the app keeps
them aligned (see
[account-provisioning-and-invitations.md](account-provisioning-and-invitations.md)).

## Connection lifecycle — `TenantConnectionService`

`backend/src/database/tenant/tenant-connection.service.ts` owns every tenant
`DataSource`:

- **`getConnection(slug)`** — returns a cached, ready TypeORM pool. An in-memory
  `Map<slug, DataSource>` means **at most one pool per tenant**. First hit opens
  it; later requests reuse it.
- **`provisionDatabase(slug)`** — connects to the bootstrap DB
  (`db.bootstrapName`, default `postgres`), runs
  `CREATE DATABASE "hospital_tenant_<slug>"` when needed (idempotent), then opens
  a synchronised connection so TypeORM builds the schema. The DB role needs
  **`CREATEDB`**.
- **`dropDatabase(slug)`** — kills other sessions on that DB, then
  `DROP DATABASE IF EXISTS`. Used when a hospital is removed.
- **`onModuleDestroy`** — tears down all cached pools on shutdown.

> **Schema management.** Tenant pools use `synchronize: true` in development so
> TypeORM creates tables from entities. Production should use migrations instead.

## What happens on a tenant-scoped request

Example: `GET /api/appointments`

1. **`JwtAuthGuard`** (global `APP_GUARD` in `app.module.ts`) checks the access
   token unless the route is `@Public()`. The decoded payload becomes `req.user`.
2. **`RolesGuard`** enforces any `@Roles(...)` metadata on the handler.
3. **`TenantInterceptor`** reads `req.user.tenantSlug`, calls
   `connections.getConnection(slug)`, and sets `req.tenantDataSource`. Missing
   `tenantSlug` (e.g. a `SUPER_ADMIN` on a tenant route) gets a `403`.
4. The **handler** pulls the DataSource with `@TenantDataSource()` and hands it
   to the service, which only queries that hospital’s database.

```
Request ──▶ JwtAuthGuard ──▶ RolesGuard ──▶ TenantInterceptor ──▶ Controller
            (authn)          (authz)         (req.tenantDataSource)   │
                                                                      ▼
                                              Service(ds).query(...)  ──▶ tenant DB
```

Master-facing routes (`/auth/*`, `/tenants/*`) skip the interceptor and inject
master repositories directly. Super-admin stats open tenant DBs on demand through
`TenantConnectionService.getConnection`.

## App bootstrap (`main.ts`)

- Global prefix `api`.
- CORS limited to `config.frontendUrl`, credentials allowed.
- Global `ValidationPipe` with `whitelist`, `forbidNonWhitelisted`, and
  `transform` — DTOs define what the API will accept.

## Key files

| Concern | File |
| --- | --- |
| Tenant pool cache / provisioning | `database/tenant/tenant-connection.service.ts` |
| Attach tenant DataSource to request | `database/tenant/tenant.interceptor.ts` |
| `@TenantDataSource()` param decorator | `common/decorators/tenant-datasource.decorator.ts` |
| Tenant entity list for DataSources | `database/tenant/tenant-entities.ts` |
| Master DB module | `database/master/master-database.module.ts` |
| App wiring / global JWT guard | `app.module.ts` |
| Bootstrap (prefix, CORS, validation) | `main.ts` |

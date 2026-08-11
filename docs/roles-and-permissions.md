# Roles & permissions

CareThread has **four roles** (`common/enums/role.enum.ts`). `SUPER_ADMIN` is
platform-wide; the other three are **bound to a single hospital** and can’t act
outside it.

```ts
enum Role { SUPER_ADMIN, HOSPITAL_ADMIN, DOCTOR, PATIENT }
const TENANT_SCOPED_ROLES = [HOSPITAL_ADMIN, DOCTOR, PATIENT];
```

## Capability matrix

| Role | Scope | Capabilities |
| --- | --- | --- |
| `SUPER_ADMIN` | Platform | Manage hospitals; read per-hospital stats and directories; resend a hospital admin invite. **Does not** edit clinical records directly. |
| `HOSPITAL_ADMIN` | One hospital | Facility dashboard; CRUD doctors & patients; create/manage appointments; resend invites. |
| `DOCTOR` | One hospital | **Read-only**: own upcoming appointments and history. |
| `PATIENT` | One hospital | **Read-only**: own upcoming appointments and history. |

Doctors and patients don’t mutate schedules — they look at them.

## How authorisation is stacked

A request has to clear every layer:

### 1. Authentication — `JwtAuthGuard` (global)
Routes need a valid JWT unless `@Public()`. The payload supplies `role`,
`tenantId`, `tenantSlug`, and `profileId` without a DB lookup. See
[authentication.md](authentication.md).

### 2. Role check — `RolesGuard` + `@Roles(...)`
If `@Roles(...)` is present, `req.user.role` must be allowed or you get `403`.
No `@Roles` means any authenticated caller may proceed.

```ts
@Controller('doctors')
@UseInterceptors(TenantInterceptor)
@Roles(Role.HOSPITAL_ADMIN)          // ← entire controller is admin-only
export class DoctorsController { ... }
```

### 3. Tenant isolation — `TenantInterceptor`
On tenant controllers, the interceptor locks the request to the caller’s own
hospital database via `req.user.tenantSlug`
(see [architecture.md](architecture.md)). That scoping is **structural**, not a
fragile `WHERE tenantId = ?`: a St. Mary’s admin is wired only to the St. Mary’s
database and can’t address another facility.

### 4. Row scoping for DOCTOR / PATIENT
Inside a tenant, clinicians and patients see **only their own** appointments.
`AppointmentsService.listForUser` filters by `req.user.profileId`.

The four checks compose as: **identity (JWT) → action allowed (role) → which
hospital (tenant DB) → which rows (profileId)**.

## Controller → role/scope map

| Controller | Roles | Tenant-scoped? |
| --- | --- | --- |
| `AuthController` (`/auth`) | Public / any authenticated (`/me`) | No |
| `TenantsController` (`/tenants`) | `SUPER_ADMIN` | No (opens tenant DBs for stats) |
| `DoctorsController` (`/doctors`) | `HOSPITAL_ADMIN` | Yes |
| `PatientsController` (`/patients`) | `HOSPITAL_ADMIN` | Yes |
| `AppointmentsController` (`/appointments`) | `HOSPITAL_ADMIN`, `DOCTOR`, `PATIENT` | Yes |
| `StatsController` (`/stats/hospital`) | `HOSPITAL_ADMIN` | Yes |
| `InvitationsController` (`/auth/invitation`, `/auth/set-password`) | Public | No |

## Key files

| Concern | File |
| --- | --- |
| Role enum & tenant-scoped set | `common/enums/role.enum.ts` |
| Role guard | `common/guards/roles.guard.ts` |
| `@Roles()` decorator | `common/decorators/roles.decorator.ts` |
| Per-user appointment scoping | `appointments/appointments.service.ts` (`listForUser`) |
| Authenticated user shape | `common/interfaces/authenticated-user.interface.ts` |

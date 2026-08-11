# Appointments & Scheduling Rules

Visits live in each **tenant database** (`appointments`) and always pair one
`doctor` with one `patient` in the same hospital. Scheduling rules live in
`appointments/appointments.service.ts`.

## Appointment shape

A visit occupies a **half-open interval** `[scheduledAt, scheduledAt + durationMinutes)`:

- `scheduledAt` — `timestamptz` start (stored/compared in UTC).
- `durationMinutes` — `int`, default **30**.
- `status` — `SCHEDULED | COMPLETED | CANCELLED | NO_SHOW`
  (`common/enums/appointment-status.enum.ts`); defaults to `SCHEDULED`.
- `reason` (required), `notes` (optional).

## Hard rules (create **and** update)

Violations throw and the write is rejected.

### 1. No past bookings — `assertNotInPast`
```ts
if (start.getTime() < Date.now())
  throw new BadRequestException('Appointments cannot be scheduled in the past.');
```
Runs on create, and on update when time or duration changes while status remains
`SCHEDULED`.

### 2. No double-booking for the same doctor **or** patient — `assertNoConflicts`
Invariant: **neither clinician nor patient may hold overlapping slots.** Each
side is checked separately, with a clear error naming the conflicting UTC window.

Overlap uses the usual half-open test — intervals collide iff:

```
existing.start < new.end   AND   existing.end > new.start
```

SQL (Postgres `make_interval` derives each row’s end):

```sql
a."scheduledAt" < :end
AND a."scheduledAt" + make_interval(mins => a."durationMinutes") > :start
```

**Adjacent slots are fine.** Because the interval is half-open, a visit ending
at 09:30 does **not** clash with one starting at 09:30
(`existing.end > new.start` → `09:30 > 09:30` is false).

### 3. Cancelled / no-show slots are available again
Conflict queries skip `CANCELLED` and `NO_SHOW` (`status NOT IN (...)`) —
cancelling frees the calendar for a new booking.

### Diagram

```
Doctor's day:      ├──── 09:00–09:30 ────┤├──── 09:30–10:00 ────┤
                          (existing)              back-to-back → OK

New 09:15–09:45:        ├───────┤   ✗ overlaps 09:00–09:30 → ConflictException
New 09:30–10:00:                 ├───────┤   ✓ (touches, no overlap)
Cancelled 10:00–10:30 → slot ignored, a new 10:00 booking succeeds
```

## Create vs. update

**Create** (`create`): ensure participants exist → reject past → reject
conflicts → insert as `SCHEDULED`.

**Update** (`update`): merge the patch, then apply guards **only while status
stays `SCHEDULED`**:

- Past-time is rechecked only if `scheduledAt` / `durationMinutes` change.
- Conflict check runs again with `excludeId` so a row never conflicts with itself.
- Moving to `COMPLETED`, `CANCELLED`, or `NO_SHOW` **skips** time/overlap guards
  so historical records can still be closed.

## Who sees what

`listForUser(ds, user, view)` scopes by role
(see [roles-and-permissions.md](roles-and-permissions.md)):

- `HOSPITAL_ADMIN` — every appointment in the tenant.
- `DOCTOR` — only `doctorId = profileId`.
- `PATIENT` — only `patientId = profileId`.

`view` further filters and sorts:

| `view` | Filter | Order |
| --- | --- | --- |
| `upcoming` | `scheduledAt >= now` AND `status = SCHEDULED` | `scheduledAt ASC` |
| `history` | `scheduledAt < now` OR `status != SCHEDULED` | `scheduledAt DESC` |
| `all` | — | `scheduledAt DESC` |

## Front-end guard (defence in depth)

The form sets a `min` on the datetime field to discourage past times. That is
UX only — the **server remains authoritative** and rejects past or overlapping
slots regardless of the client.

## Endpoints (`/api/appointments`, tenant-scoped)

| Method | Path | Roles | Purpose |
| --- | --- | --- | --- |
| `GET` | `/appointments?view=` | admin/doctor/patient | List (role + view) |
| `GET` | `/appointments/:id` | admin/doctor/patient | Fetch one |
| `POST` | `/appointments` | `HOSPITAL_ADMIN` | Create (rules enforced) |
| `PATCH` | `/appointments/:id` | `HOSPITAL_ADMIN` | Update / change status |
| `DELETE` | `/appointments/:id` | `HOSPITAL_ADMIN` | Remove |

## Time zones

Values are stored and compared as `timestamptz`; conflict messages are formatted
in **UTC** (`formatSlot` → `YYYY-MM-DD HH:mm`). Overlap math is timezone-neutral
because comparisons use absolute instants.

## Key files

| Concern | File |
| --- | --- |
| All scheduling logic | `appointments/appointments.service.ts` |
| Create/update DTOs | `appointments/dto/appointment.dto.ts` |
| Status enum | `common/enums/appointment-status.enum.ts` |
| Appointment entity (FKs cascade on doctor/patient delete) | `database/tenant/entities/appointment.entity.ts` |

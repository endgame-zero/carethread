# CareThread docs

These pages explain how the product actually works — request flows, the rules we
won’t break, and why we made the bigger design calls. For a quick tour and how
to run it locally, start with the root [`README.md`](../README.md).

| Doc | What’s inside |
| --- | --- |
| [architecture.md](architecture.md) | One DB per hospital, master vs tenant, how a request finds the right connection |
| [authentication.md](authentication.md) | Password & Google login, JWTs, refresh rotation, guards |
| [roles-and-permissions.md](roles-and-permissions.md) | The four roles and what each one is allowed to touch |
| [account-provisioning-and-invitations.md](account-provisioning-and-invitations.md) | Admins create accounts; invitees pick a password from email |
| [appointments.md](appointments.md) | No past bookings; hard conflict checks for doctor and patient |
| [data-model.md](data-model.md) | Which tables live where, and how cross-DB links stay honest |
| [engagement-and-ai.md](engagement-and-ai.md) | Between-visit SMS, AI care plans, PHI audit, MCP bridge |

## Quick mental model

- **One hospital = one tenant = one PostgreSQL database** named
  `hospital_tenant_<slug>`. Clinical rows never share storage across facilities.
- The **master database** (`hospital_master`) stays small on purpose. It only
  supports **login and routing** — the hospital registry, `auth_users`, refresh
  tokens, and invitations.
- JWTs always include `tenantSlug`. On tenant routes, `TenantInterceptor`
  lazily opens a cached connection to that hospital’s DB. A request never talks
  to another tenant’s database, so cross-hospital leaks are blocked by
  construction, not by hoping a `WHERE` clause is right.
- **People can’t sign themselves up.** Admins create accounts; invitees follow
  an email link and choose a password.

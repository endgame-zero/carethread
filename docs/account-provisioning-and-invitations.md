# Account Provisioning & Set-Password Invites

**Self-registration is disabled.** Every login is created by an administrator;
the new user then chooses a password through a one-time emailed link. This page
covers dual-database account creation and the full invitation lifecycle.

## Who creates whom

| New account | Created by | Where |
| --- | --- | --- |
| `HOSPITAL_ADMIN` | `SUPER_ADMIN` (while creating the hospital) | `TenantsService.create` |
| `DOCTOR` | `HOSPITAL_ADMIN` | `DoctorsService.create` |
| `PATIENT` | `HOSPITAL_ADMIN` | `PatientsService.create` |
| `SUPER_ADMIN` | Seed script / manual | `seed/seed.ts` |

## A write that spans two databases

Provisioning a doctor or patient touches **both** stores and must stay
consistent (no cross-database FKs — see [data-model.md](data-model.md)):

1. **Master DB** — `AccountsService.createLogin` inserts `auth_users` with
   `passwordHash = null`. The row is `isActive` but **cannot password-login yet**.
2. **Tenant DB** — insert the profile (`doctors` / `patients`) with `authUserId`
   pointing at the master login.
3. **Link back** — `AccountsService.linkProfile` sets `auth_users.profileId` to
   the new profile id.
4. **Invite** — `InvitationsService.sendInvite` mints a token and emails the
   set-password URL.

If step 2 fails, the freshly created master login is **rolled back**
(`accounts.deleteLogin`) so orphans are not left behind. Hospital creation uses
the same idea at larger scale: if DB provisioning or admin setup fails, the
master `tenants` row is removed and the tenant DB dropped
(`TenantsService.create`).

```
HOSPITAL_ADMIN "Add doctor"
      │
      ▼
createLogin (master, passwordHash=null) ──▶ save doctor (tenant) ──▶ linkProfile ──▶ sendInvite
      │                                          │ fails?
      └──────────── deleteLogin (rollback) ◀─────┘
```

## The invitation

`InvitationsService` (`invitations/invitations.service.ts`) plus the
`Invitation` entity (master DB).

### Issuing — `sendInvite(authUser)`
1. **Invalidate** any unused invites for that user (`usedAt = now`) so only the
   newest link works (rotation / resend).
2. Generate a raw token: `randomBytes(32).toString('hex')`.
3. Persist **only the SHA-256 hash** (`tokenHash`), plus `email`, `authUserId`,
   and `expiresAt = now + invite.ttlHours` (default **72h**, `INVITE_TTL_HOURS`).
4. Email `${frontendUrl}/set-password?token=<rawToken>` via `MailerService`. The
   raw token appears in the email only — never in the database.

### Preview screen — `GET /auth/invitation/:token` → `describe`
Public. Validates the token and returns `{ email, fullName, valid }` so the UI
can greet the user. **Does not consume** the token.

### Completing — `POST /auth/set-password` → `setPassword`
Public. Body: `{ token, password }` (`SetPasswordDto`: token ≥ 16 chars,
password ≥ 8 chars). It:
1. Re-validates the token.
2. bcrypt-hashes the password onto `auth_users.passwordHash` and keeps
   `isActive = true`.
3. Sets invitation `usedAt = now` (single-use).

Afterward the user can sign in normally (see [authentication.md](authentication.md)).

### Validation — `findValid(rawToken)`
Every entry point shares one gate with specific errors:

| Condition | Result |
| --- | --- |
| No invitation matches the hash | `404 This invitation link is invalid.` |
| `usedAt` is set | `400 This invitation link has already been used.` |
| `expiresAt` in the past | `400 This invitation link has expired…` |

## Resend

Because `sendInvite` retires prior invitations first, “resend” simply means
“issue a new one” — older links stop working immediately.

| Who | Endpoint | Handler |
| --- | --- | --- |
| Hospital admin → doctor | `POST /doctors/:id/resend-invite` | `DoctorsService.resendInvite` |
| Hospital admin → patient | `POST /patients/:id/resend-invite` | `PatientsService.resendInvite` |
| Super admin → hospital admin | `POST /tenants/:id/resend-admin-invite` | `TenantsService.resendAdminInvite` |

Doctor/patient resend walks profile → `authUserId` → `sendInviteByAuthUserId`.
The tenant path finds the hospital’s primary admin
(`AccountsService.findPrimaryAdmin`). The UI exposes these as
“Resend password invite” actions on doctor, patient, and tenant-detail screens.

## Email delivery — `MailerService`

`mailer/mailer.service.ts` wraps nodemailer:

- With **`MAIL_HOST` set**, messages go out over real SMTP.
- Without it, a JSON transport is used and the **full message (including the
  invite URL) is printed to the server console** — so local testing needs no SMTP
  server. Look for the `✉️ DEV EMAIL` banner and copy the link.

## Security properties

- Raw tokens are **never stored** — only SHA-256 hashes, so a DB dump does not
  yield usable links.
- Tokens are **single-use** and **time-limited** (72h by default).
- A new invite **invalidates all earlier ones** for that user.
- Fresh logins have **no password** until the invite is completed.

## Hardening notes

- The same invitation machinery could power a “reset password” flow (the
  `Invitation` entity comment anticipates this); there is no self-service
  “forgot password” endpoint today — admin resend is the reset path.
- `set-password` does not currently revoke existing refresh tokens; if you add a
  true password-reset path, consider `TokenService.revokeAllForUser`.

## Key files

| Concern | File |
| --- | --- |
| Invitation issuing / validation / consumption | `invitations/invitations.service.ts` |
| Public invitation endpoints | `invitations/invitations.controller.ts` |
| Set-password DTO | `invitations/dto/set-password.dto.ts` |
| Master login records | `accounts/accounts.service.ts` |
| Doctor/patient provisioning | `staff/doctors.service.ts`, `staff/patients.service.ts` |
| Hospital + admin provisioning | `tenants/tenants.service.ts` |
| Email transport | `mailer/mailer.service.ts` |
| Invitation entity | `database/master/entities/invitation.entity.ts` |

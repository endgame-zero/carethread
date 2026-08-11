# Authentication

CareThread checks credentials against the shared `auth_users` table in the
**master** database. People can sign in with **email + password** or
**Google OAuth 2.0**; both paths land on the same user row and mint the same
token pair. **There’s no public signup** — unknown emails are always refused
(see [account-provisioning-and-invitations.md](account-provisioning-and-invitations.md)
for how accounts get created).

## Token model

A successful login returns a **pair** (`token.service.ts`):

- **Access token** — short-lived **JWT** (default TTL `15m`), signed with
  `jwt.accessSecret`. Clients send it as `Authorization: Bearer <token>`. The
  payload carries enough context to authorise and route without another DB hit:

  ```
  { sub, email, fullName, role, tenantId, tenantSlug, profileId }
  ```

- **Refresh token** — longer-lived (default 7 days), opaque, and
  cryptographically random (`randomBytes(48)`). Only the **SHA-256 hash** is
  stored in `refresh_tokens`; the raw string is shown to the client once.

### Why both?

Short access tokens shrink the damage window if one leaks, and they stay
stateless so the API can verify them without a database round-trip. The durable
refresh token is the only server-side session handle, which makes **revocation**
and **rotation** possible — something a pure JWT can’t do alone.

## Refresh-token rotation

Refresh tokens are **one-shot**. Every refresh replaces them
(`TokenService.consumeRefreshToken`):

1. Client posts its raw refresh token to `POST /auth/refresh`.
2. Server finds the hash; rejects if missing, already revoked, or expired.
3. Marks `revokedAt = now` (consumed).
4. Issues a **new** access + refresh pair.

If a stolen refresh token gets replayed, it fails as soon as either the attacker
or the rightful owner refreshes — the prior token is already spent.

- **Logout** (`POST /auth/logout`) revokes the presented refresh token
  (unknown tokens are ignored).
- `TokenService.revokeAllForUser(id)` clears every active token for a user —
  handy for “sign out everywhere” or deactivation.

## Password login

`AuthService.loginWithPassword`:

1. Find `auth_users` by normalised email (trim + lower-case).
2. Refuse if missing, **inactive**, or lacking a `passwordHash` (invite not
   finished yet).
3. `bcrypt.compare` against the stored hash (10 rounds).
4. On success, mint a token pair.

Failures always return a **generic** `401 Invalid email or password.` so callers
can’t tell whether the email exists.

## Google OAuth 2.0

`GET /auth/google` → consent → `GET /auth/google/callback`:

1. Google supplies a verified profile (`email`, `googleId`, `fullName`).
2. That email **must** already map to an active `auth_users` row — otherwise
   `401 No account is registered for this Google email.` (still no signup).
3. First successful Google login for a known email stores `googleId` for later.
4. Same token pair as password login.

An account may hold both `passwordHash` and `googleId`, or only one.

Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`. If those
aren’t set, Google routes have no working provider; password login still works.

## Guards

Two guards protect the API (more in [roles-and-permissions.md](roles-and-permissions.md)):

- **`JwtAuthGuard`** — global, so **all** routes need a valid JWT unless marked
  `@Public()`. Public: `login`, `refresh`, `logout`, Google routes, and
  invitation routes.
- **`RolesGuard`** — applies `@Roles(...)` metadata.

Passport `jwt.strategy.ts` verifies the token and maps the payload onto
`AuthenticatedUser` as `req.user`.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Email + password → token pair |
| `POST` | `/api/auth/refresh` | Public | Rotate refresh → new pair |
| `POST` | `/api/auth/logout` | Public | Revoke presented refresh token |
| `GET`  | `/api/auth/me` | JWT | Current profile (with tenant name when applicable) |
| `GET`  | `/api/auth/google` | Public | Start Google OAuth |
| `GET`  | `/api/auth/google/callback` | Public | OAuth callback → token pair |

## Key files

| Concern | File |
| --- | --- |
| Login orchestration | `auth/auth.service.ts` |
| Token signing, refresh rotation & revocation | `auth/token.service.ts` |
| JWT verification strategy | `auth/strategies/jwt.strategy.ts` |
| Google OAuth strategy | `auth/strategies/google.strategy.ts` |
| Global JWT guard + `@Public()` | `common/guards/jwt-auth.guard.ts`, `common/decorators/public.decorator.ts` |
| Token/JWT config | `config/configuration.ts` (`jwt`, `google`) |

---
name: HMS auth pattern
description: How JWT auth is wired between the API server and the React frontend
---

## Token storage
JWT access token stored in `localStorage` under key `auth_token`. Auth context reads it on init.

## API hook wiring
`configureApi()` in `artifacts/hospital-management/src/lib/api-config.ts` is called from `main.tsx`. It calls `setAuthTokenGetter(() => localStorage.getItem('auth_token'))` so all Orval-generated hooks automatically include the Bearer token.

## Login flow
1. Call `useLogin()` hook → returns `{ accessToken, refreshToken, user }`
2. Call `login(accessToken, user)` from `AuthContext` → stores token and user in localStorage + React state
3. Redirect based on `user.role` → PATIENT/DOCTOR/ADMIN → their respective dashboard

## Seed script field name
When inserting users in the seed script, use `passwordHash: await hash("password123")` (not `password:`). The drizzle field is `passwordHash` mapping to column `password_hash`.

**Why:** The API server uses `req.user` populated by the `authenticate` middleware (validates JWT, attaches `{ userId, email, role }`). Frontend must pass `Authorization: Bearer <token>` header.

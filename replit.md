# MediCore HMS — AI-Powered Hospital Management System

A full-stack hospital management platform with three roles (Patient, Doctor, Admin), AI-powered disease prediction, medical chatbot, and complete healthcare record management.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/hospital-management run dev` — run the frontend (port 20044, proxied at `/`)
- `pnpm --filter @workspace/scripts run seed` — populate demo data (idempotent)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run typecheck:libs` — build composite lib declarations only
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + TailwindCSS v4 + shadcn/ui + Recharts + Wouter
- API: Express 5 + Zod validation
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (access + refresh tokens), bcryptjs password hashing
- AI: Rule-based disease prediction + @anthropic-ai/sdk chatbot (with fallback)
- API codegen: Orval (from OpenAPI spec) → `@workspace/api-client-react`

## Where things live

- `lib/db/src/schema/index.ts` — source of truth for all DB tables and enums
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)
- `lib/api-client-react/` — generated React Query hooks and Zod schemas
- `artifacts/api-server/src/routes/` — all Express route handlers
- `artifacts/api-server/src/middlewares/auth.ts` — JWT middleware
- `artifacts/hospital-management/src/pages/` — all frontend pages by role
- `artifacts/hospital-management/src/contexts/AuthContext.tsx` — auth state + JWT storage
- `scripts/src/seed.ts` — idempotent demo data seeder

## Architecture decisions

- **Appointment status enum**: `PENDING | APPROVED | COMPLETED | CANCELLED` (NOT "CONFIRMED" — use APPROVED)
- **medicalReportsTable**: uses `uploadedAt` timestamp field (not `createdAt`)
- **Prescriptions**: linked only via `appointmentId` (NOT NULL) — no direct patientId/doctorId FK
- **Auth flow**: JWT stored in localStorage; `configureApi()` in main.tsx wires the token getter into generated API hooks
- **AI routes**: disease prediction is rule-based (no external API needed); chatbot uses Anthropic SDK with graceful fallback if key is missing

## Product

- **Patient portal**: dashboard, appointments booking, prescriptions, medical reports, bills, AI symptom checker, AI medical chatbot
- **Doctor portal**: appointment management (approve/complete/cancel), patient list, prescriptions, reports
- **Admin portal**: analytics dashboard (Recharts), patient/doctor/appointment/billing management with full CRUD

## Demo Accounts

All passwords: `password123`

| Role    | Email               |
|---------|---------------------|
| Patient | patient@demo.com    |
| Doctor  | doctor@demo.com     |
| Admin   | admin@demo.com      |

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run `pnpm run typecheck:libs` before checking api-server typecheck — stale lib declarations cause false errors
- The DB enum for appointment status is `APPROVED` (not `CONFIRMED`). Never use `CONFIRMED`.
- `dueDate` and `paidAt` in `billsTable` are `text` columns, not timestamps
- AI chatbot requires `ANTHROPIC_API_KEY` env var to use real LLM; falls back to rule-based responses

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

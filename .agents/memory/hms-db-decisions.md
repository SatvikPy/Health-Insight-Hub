---
name: HMS DB decisions
description: Key schema decisions for MediCore HMS that aren't obvious from code alone
---

## Appointment status enum
Values: `PENDING | APPROVED | COMPLETED | CANCELLED`
**Never use `CONFIRMED`** — it is not in the enum. Use `APPROVED` everywhere (routes, frontend STATUS_COLORS, tab filters, handleStatus calls).

## Prescriptions table
Has NO `patientId` or `doctorId` columns. Linked only via `appointmentId` which is `NOT NULL`. Every prescription must belong to an appointment.

## Medical Reports table
Uses `uploadedAt` timestamp (not `createdAt`) for the upload date. Use `report.uploadedAt` in frontend date displays.

## Bills table
`dueDate` and `paidAt` are `text` columns (not timestamp/date). Pass date strings directly.

## Users table
Password field is `passwordHash` (maps to `password_hash` column). Never use `password` as the insert field name.

**Why:** These were established when the schema was first designed and locked in by the DB migration. Changing them would require a new migration.

**How to apply:** Any time you add new routes or frontend pages dealing with appointments, prescriptions, reports, or bills — check these field names before writing insert/select code.

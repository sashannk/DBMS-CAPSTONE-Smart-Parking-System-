# Smart Parking Management & Allocation System

University DBMS capstone starter workspace for Sushant, Aditya, and Sashank.

## Current phase

Phase 1 creates the project structure and database design plan. The Node.js runtime (v24.21.0), npm (11.19.0), Git (2.55.0), and MySQL Server 8.0 are present. The MySQL80 service is running. The `mysql.exe` client exists at `C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe`; it is not on PATH. A passwordless local root connection was rejected, so the existence of `smart_parking_capstone` is **not verified**. No database was created or changed. Workbench was not found under the standard MySQL installation directory; it may still be installed elsewhere.

## Planned layout

- `frontend/` React + Vite JavaScript client, calling the Express API.
- `backend/` Node.js + Express API, validation, authentication and MySQL transaction handling.
- `database/` numbered, dependency-ordered SQL scripts, seed data, query examples and two-session concurrency demonstration.
- `docs/` requirements, business rules, diagrams, normalization, tests, screenshot checklist, final report, presentation outline and viva questions.

## Database design plan

Model users and roles; vehicles owned by users; parking zones containing individually identified slots; reservations that link a user, vehicle and slot for a time interval; entry/exit events; visitor passes; violations; and payments. Use stable primary keys, foreign keys, unique constraints, check constraints where supported, and indexes chosen from actual access patterns. Store reservation start/end as half-open intervals `[start,end)`; reject invalid or overlapping active reservations for the same slot. Allocation must lock candidate slot rows within a transaction and recheck conflicts before insert. Application roles must be distinct from database credentials, passwords must be hashed, and secrets must remain outside Git.

Design sequence: requirements and assumptions → ER/EER relationships and cardinalities → relational mapping and keys → functional dependencies and 1NF/2NF/3NF explanation → integrity constraints → transactional allocation/cancellation flows → analytics views and queries. Number scripts only after dependencies are agreed: database/schema, tables, indexes, views, routines/triggers, then fictional seed data and demonstrations. Create scripts will use `CREATE DATABASE IF NOT EXISTS` only after confirming the target database is absent; they will never drop or replace it.

## Team

- Sushant: database design and SQL; pair-review backend data access.
- Aditya: backend API and transaction-safe allocation; explain schema and constraints.
- Sashank: frontend and integration testing; organize real screenshots after local setup.
- All team members: review requirements, security rules, test evidence and presentation/viva material together.

## Deferred professor clarification

The source brief mentions a NoSQL/cloud extension. MongoDB is intentionally deferred until the MySQL core works. Ask the professor whether that extension is still mandatory. If required, add a small optional MongoDB module (for example, append-only analytics/event archive) while keeping MySQL the system of record.

## Next safe step

Verify schema existence through an already-authenticated local MySQL Workbench session or another authorized local login. Do not paste credentials into chat. Once absence is confirmed, build the numbered schema scripts; if the schema exists, stop and request an explicit reuse/replace decision.

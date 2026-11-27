# Requirements and business rules (draft)

## Scope

A user-facing parking system with role-based access, user and vehicle management, zone/slot inventory, availability, reservations, cancellation, entry/exit logs, visitor passes, violations, payments, and analytics. React/Vite talks to an Express API; MySQL 8.0+ is the primary persistent store.

## Roles (initial proposal)

- Customer: manage own profile/vehicles, search availability, reserve/cancel own future reservations, view own passes/violations/payments.
- Attendant: record arrival/departure and issue visitor passes/violations within assigned operating scope.
- Administrator: manage users, roles, zones, slots, rates, reports and audit records.

Enforce authorization on every API request and ownership in SQL predicates; hiding UI controls is not authorization.

## Core business rules

1. A vehicle belongs to one user and has a unique normalized registration number.
2. A slot belongs to one zone and has a defined type/status; disabled slots cannot be newly reserved.
3. Reservation start must precede end. Time intervals use `[start,end)` semantics.
4. A slot cannot have two overlapping active reservations. Concurrent allocation must be transaction-safe and recheck conflicts while holding appropriate locks.
5. Cancellation is allowed only under the configured policy; cancelled reservations do not block availability.
6. Entry and exit events reference a reservation or visitor pass and retain timestamps and the responsible attendant where applicable.
7. Payments have amount, currency, status, method reference and timestamps; never store card secrets.
8. Violations record type, time, status, optional fine and resolution; access is scoped by role.
9. Persisted timestamps use a documented timezone convention (UTC recommended); render in the user's local zone.
10. Validate request shape and business constraints at the API boundary and enforce durable invariants in MySQL.

## Open decisions to confirm during design

Rates and billing policy; cancellation deadline/refund rules; reservation duration/advance window; whether users may reserve multiple slots; visitor-pass limits; attendant zone assignment; handling of no-shows; currency; and professor's requirement for the NoSQL/cloud extension.

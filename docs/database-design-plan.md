# Database design notes

## Reservation overlap invariant

Intervals are interpreted as half-open `[start_at, end_at)`, so one booking can end exactly when the next begins. MySQL has no exclusion constraint for arbitrary interval overlap. A normal unique key on slot and start time is insufficient. The API must allocate inside an InnoDB transaction, lock the selected slot row with `SELECT ... FOR UPDATE`, then query active reservations with `existing.start_at < requested_end AND existing.end_at > requested_start`. If one exists, reject; otherwise insert and commit. All booking writers must follow this same protocol. Locking the slot serializes allocation attempts for that slot, including when the slot has no reservations yet. The lock should be held through conflict check and insert; retry deadlocks with a bounded policy. An index beginning with `(slot_id, start_at, end_at, status)` helps the conflict search. Database triggers/procedures can later provide guardrails, but callers must not bypass the transaction protocol.

## Functional dependencies and normalization (summary)

- `roles`: `role_id -> role_name, description`; `role_name` is also a candidate key.
- `users`: `user_id -> role_id, full_name, email, password_hash, ...`; `email` is a candidate key.
- `vehicles`: `vehicle_id -> user_id, registration_number, ...`; registration number is a candidate key.
- `parking_zones`: `zone_id -> zone_code, zone_name, address, timezone_name, is_active`; zone_code is a candidate key.
- `parking_slots`: `slot_id -> zone_id, slot_code, slot_type, hourly_rate, is_active`; `(zone_id,slot_code)` is a candidate key.
- `reservations`: `reservation_id -> user_id, vehicle_id, slot_id, start_at, end_at, status, quoted_total, ...`.
- `parking_sessions`: `session_id -> reservation_id, vehicle_id, slot_id, entry_at, exit_at, ...`.
- `payments`: `payment_id -> reservation_id/session_id, amount, currency, method, status, ...`; provider_reference is unique when present.

All attributes are scalar (1NF). Tables with single-column primary keys have no partial dependency on part of a composite key (2NF). Role, zone, vehicle, slot, and user descriptive attributes live in their own relations and are referenced by keys, avoiding transitive dependencies in transactional tables (3NF). Monetary snapshot fields such as quoted_total are intentionally stored on reservation to preserve the price agreed at booking time; don't derive historical charges from a mutable current slot rate.

## Schema caveat to address in API phase

The schema has independent foreign keys from reservations to user and vehicle, so backend validation must ensure the selected vehicle belongs to that user (or the schema can be strengthened with a composite unique key/FK). This avoids redundant ownership columns while keeping SQL straightforward for the capstone.

## ER relationships

Role 1:N User; User 1:N Vehicle; User 1:N Reservation; Vehicle 1:N Reservation; Zone 1:N Slot; Slot 1:N Reservation over time; Reservation 0:N Payment and 0:N Session; Session 0:N Payment and Violation; Vehicle 1:N Session/Violation; User (attendant) 0:N recorded sessions; User 1:N VisitorPass; Zone 1:N VisitorPass.

## Demonstrations planned

Later phases can add views, overlap triggers/procedure, CTE/window-function reports, RBAC grants, transaction scripts, and a two-session concurrency demonstration. The sample data is fictional and intentionally uses reserved `.test` email addresses and demo-only payment references. Password strings are placeholders, not login credentials.

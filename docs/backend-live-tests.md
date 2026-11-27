# Backend live API test record

Date: 2026-11-24 (client local date)
Database: `smart_parking_capstone` on the configured local MySQL connection. No schema changes were run.

## Passed against live API + MySQL

| Endpoint / behavior | Result |
|---|---|
| `GET /api/health` | 200; database connected |
| `POST /api/auth/register` | 201 with a fresh `customer` account |
| Registration response password omission | `password_hash` absent |
| `POST /api/auth/login` | 200 |
| `POST /api/auth/register` invalid fields | 400 |
| `GET /api/vehicles` without JWT | 401 |
| `GET /api/vehicles` with JWT | 200 |
| `GET /api/users` as customer | 403 |
| `GET /api/parking-zones` | 200 |
| `GET /api/parking-slots` | 200 |
| `POST /api/vehicles` | 201 |
| `GET /api/vehicles/:id` | 200 |
| `PATCH /api/vehicles/:id` | 200 |
| `DELETE /api/vehicles/:id` as customer | 403 as intended; deletion requires admin |
| `GET /api/payments` as customer | 403 as intended; staff-only |
| `POST /api/reservations` | 201 and committed |
| Duplicate overlapping `POST /api/reservations` | 409 |
| Two simultaneous identical reservation requests | one 201 and one 409 |
| `PATCH /api/reservations/:id/cancel` for both test bookings | 200 |
| `GET /api/visitor-passes` as customer | 200 |

## Test records retained

The test run created one uniquely named `.test` email customer (user ID 6), one API smoke-test vehicle (vehicle ID 5), and two reservation rows. Both reservations were cancelled. The test vehicle remains because this customer is not authorized to delete vehicles; the reservations also retain a foreign-key reference to it. Nothing was deleted directly from MySQL, and no pre-existing records were modified.

Credentials and JWTs were generated only in memory and were not printed or saved in this report.

## Coverage limits

The concurrent request test exercises the reservation lock and conflict path once; it is useful evidence, not a proof for all workloads or failure modes. Customer testing cannot verify successful admin/attendant write routes. Staff writes and reservation status reactivation remain unverified; customer denial and customer-owned visitor-pass operations are recorded below. Destructive admin-only vehicle deletion was not exercised.

## Continued Phase 3 verification — 2026-11-24

### Role provisioning findings

- `POST /api/auth/register` always looks up the `customer` role and inserts that `role_id`; callers cannot select a role.
- No public or supported API route creates an initial administrator. Existing administrators can manage a user's `role_id` through the admin-only `PATCH /api/users/:id` route; a customer account can first be registered, then promoted by an already-authorized administrator.
- No authorized admin or attendant test credentials were available for this run. The demo SQL hash is a placeholder and cannot authenticate. No account role was changed, and no authentication was bypassed.
- Initial admin provisioning therefore requires the project owner/database administrator to designate an administrator using the approved local administrative process. Once an admin can authenticate, create test customers with `/api/auth/register` and promote only explicitly designated test accounts through the admin API. Attendants can be provisioned similarly using the existing `attendant` role row.

### Tests passed as customer against live API + MySQL

| Endpoint / behavior | Result |
|---|---|
| `POST /api/parking-zones` | **Passed authorization test** — 403; no zone created |
| `PATCH /api/parking-zones/:id` | **Passed authorization test** — 403; no zone changed |
| `POST /api/parking-slots` | **Passed authorization test** — 403; no slot created |
| `PATCH /api/parking-slots/:id` | **Passed authorization test** — 403; no slot changed |
| `POST /api/users` | **Passed authorization test** — 403 |
| `PATCH /api/users/:id` | **Passed authorization test** — 403 |
| `PATCH /api/reservations/:id/status` | **Passed authorization test** — 403; own reservation was cancelled through its permitted endpoint |
| `POST /api/payments` with a harmless test payload | **Passed authorization test** — 403; request rejected before any payment row/charge |
| `POST /api/parking-sessions` | **Passed authorization test** — 403 |
| `POST /api/violations` | **Passed authorization test** — 403 |
| `POST /api/visitor-passes` | **Passed** — 201 after datetime normalization fix |
| `PATCH /api/visitor-passes/:id` for its host | **Passed** — 200 |

The first visitor-pass attempt returned 400 because the generic route sent an ISO timestamp with `Z` directly to MySQL `DATETIME`. The route now normalizes accepted date/time fields to UTC `YYYY-MM-DD HH:MM:SS`. The create and update tests passed after this fix. No visitor pass was created by the failed attempt.

### Staff-operation verification status

| Operation | Status | Reason |
|---|---|---|
| Admin zone/slot create and update | **Blocked** | No authorized admin test login available |
| Admin user list/update/role assignment | **Blocked** | No authorized admin test login available |
| Attendant/admin reservation status update and reactivation conflict check | **Blocked** | No authorized staff test login available |
| Payment create/update/list | **Blocked** | Staff-only; no authorized staff test login. No real payment attempted |
| Parking-session check-in/check-out | **Blocked** | Staff-only; no authorized staff test login |
| Violation create/update | **Blocked** | Staff-only; no authorized staff test login |
| Admin-only destructive deletion | **Blocked** | Not attempted; no admin login, and destructive checks were outside the safe test scope |

Customer denial checks for those protected write endpoints returned 403 as shown above. That verifies rejection for the customer role, not successful staff behavior.

### Code checks

- `npm run check`: **Passed** after the datetime change.
- `npm test`: **Passed**, 6 tests, 0 failures.

### Additional test data retained

The continued checks registered additional uniquely named customer accounts, created one vehicle, one visitor pass, and one reservation which was cancelled. Previously created smoke-test customers/vehicle and cancelled reservations remain as already noted. The test process did not delete rows or modify existing project records. No passwords or tokens were printed or saved.


## Availability count update — 2026-11-26

Added authenticated `GET /api/parking-availability`, a read-only query over existing zones, slots, and active reservation intervals. It supports optional `start_at`/`end_at` parameters and defaults to the next hour. No schema was modified.

Live check against MySQL: the selected zone's count changed from 4 to 3 after a test reservation for that interval and returned from 3 to 4 after cancellation. Test customer/vehicle records remain; the test reservation is cancelled. No existing rows were deleted or modified.

## Reservation extension — 2026-11-27

Implementation added `PATCH /api/reservations/:id/extend` for customer-owned future confirmed/checked-in bookings. It uses slot/reservation locks, checks active reservations and sessions, and updates the end time and quoted amount in one transaction. No schema or payment table changes were made. Checked-in session `amount_due` is adjusted as an estimate only; no payment is collected. Customer UI exposes extension with the same permitted durations and shows the quote.

| Check | Result | Evidence / limit |
|---|---|---|
| Backend syntax check | **Passed** | `npm run check` includes the extension helper and route. |
| Backend automated tests | **Passed** | `npm test`: extension validation, quote rounding, eligible status/time rules, UTC formatting, and existing validation tests. |
| Frontend production build | **Passed** | `npm run build` completed successfully using Vite 7.3.8. |
| Live API/MySQL successful extension and persisted end time | **Passed** | `/api/reservations/:id/extend` returned 200 and the reservation read back with an end time 15 minutes later. Health check reported database connected. |
| Live invalid duration / missing JWT / other owner / nonexistent ID | **Passed** | Returned 400 / 401 / 404 / 404 respectively. Other customers see 404 to avoid exposing reservation existence. |
| Live cancelled reservation / overlapping booking | **Passed** | Cancelled booking returned 409 on extension; a blocker reservation caused HTTP 409 with a clear message. |
| Concurrent extension requests for the same slot | **Passed** | Simultaneous 15-minute and 60-minute requests returned one 200 and one 409, demonstrating serialized conflict checking for this tested pair. |
| Live active-session conflict and checked-in session quote update | **Blocked** | No authorized attendant account was available to create a controlled live session. Code path is protected by the slot lock, but this specific DB scenario remains unverified. |
| Browser interaction and responsive layout | **Not tested** | Requires starting both local servers and manually following the frontend README. |

Live test data was registered using two new test accounts and one test vehicle. Verification after the run found 5 test reservations cancelled and 0 active test reservations. No pre-existing records were deleted or modified. No real payments were made. Browser interaction remains for manual verification.

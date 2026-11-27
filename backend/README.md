# Smart Parking API — Phase 3

Express + MySQL backend for `smart_parking_capstone`. The routes and field allow-lists were built from the schema snapshots in `../docs/schema_columns.txt` and `../docs/schema_foreign_key.txt`. The API does not create, drop, or migrate the database.

## Requirements and current verification

- Node.js 20+ and npm
- MySQL Server 8.0 running on `127.0.0.1:3306`
- A MySQL account with application-level permissions on `smart_parking_capstone`

`npm run check` checks JavaScript syntax. `npm test` runs validation and reservation-extension unit tests. The extension endpoint has also been exercised against the configured local API/MySQL for success, conflicts, authorization, and a simultaneous request pair. Active-session extension and browser flows still need a staff login/manual browser check; see `../docs/backend-live-tests.md`.

## 1. Configure MySQL login privately

The earlier CLI failure was MySQL error 1045 for `root@localhost` with **no password supplied**. The MySQL service is running; this points to an authentication/account configuration issue, not a missing server. The backend does not use the MySQL Workbench saved connection automatically.

Recommended: use a dedicated application account rather than a database administrator account. In Workbench, use **Server → Users and Privileges → Add Account**. Set a username and a strong password locally. Under **Schema Privileges**, select `smart_parking_capstone` and grant only the privileges the API needs (SELECT, INSERT, UPDATE, DELETE). The application does not run schema DDL. Save the account, and use its username/password only in your local `.env`. Ensure the account is allowed to connect from `127.0.0.1`/localhost.

If you already have an authorized account, use that account instead. Do not paste its password into chat, source files, screenshots, or Git.

## 2. Install and configure

From PowerShell:

```powershell
cd "C:\Users\sk811\OneDrive\Desktop\2ND YEAR ASSIGNMENT\SMART_PARKING\backend"
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Fill in the local values in `.env`:

```dotenv
PORT=5000
NODE_ENV=development
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=your_application_username
DB_PASSWORD=your_local_password
DB_NAME=smart_parking_capstone
DB_CONNECTION_LIMIT=10
JWT_SECRET=your_random_secret_at_least_32_characters
```

Use a long random value for `JWT_SECRET`. Generate it privately in PowerShell, for example:

```powershell
-join ((1..48) | ForEach-Object { '{0:x2}' -f (Get-Random -Maximum 256) })
```

Copy the generated value into `.env`; never send it to anyone. `.env` is excluded by `backend/.gitignore`; `.env.example` contains placeholders only. Leave the `.env` window open only as needed and do not commit it.

## 3. Start the API

```powershell
npm run dev
```

Expected startup message: `Smart Parking API listening on http://localhost:5000`. In another PowerShell window, check API and database connectivity:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```

Expected success JSON includes `"status": "ok"` and `"database": "connected"`. HTTP 503 means MySQL connection failed. Check MySQL80 is running, `.env` values, account host permission, and that Workbench can connect with the same username (without printing the password). Stop the server with Ctrl+C.

## 4. Authentication

Register a real account (customer role is assigned by the server; password is bcrypt-hashed):

```powershell
$body = @{ full_name='Demo User'; email='demo.user@example.test'; password='choose-a-long-private-password'; phone='555-0100' } | ConvertTo-Json
$auth = Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/auth/register -ContentType 'application/json' -Body $body
$token = $auth.token
```

The password above is only an example: choose your own locally. Existing SQL seed rows have placeholder password hashes and cannot be used to log in. To log in an account you registered:

```powershell
$body = @{ email='demo.user@example.test'; password='your-private-password' } | ConvertTo-Json
$auth = Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/auth/login -ContentType 'application/json' -Body $body
$token = $auth.token
```

Authenticated example:

```powershell
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod http://localhost:5000/api/vehicles -Headers $headers
```

## 5. Available endpoints

All endpoints except health and auth require `Authorization: Bearer <token>`. User responses never include `password_hash`.

| Path | Methods | Access |
|---|---|---|
| `/api/health` | GET | Public; checks MySQL |
| `/api/auth/register`, `/api/auth/login` | POST | Public |
| `/api/users` | GET, GET `/:id`, PATCH `/:id`, DELETE `/:id` | Admin; registration only at auth endpoint |
| `/api/vehicles` | GET, GET `/:id`, POST, PATCH `/:id`, DELETE `/:id` | Signed-in owner; deletion admin only |
| `/api/parking-zones` | GET, GET `/:id`, POST, PATCH `/:id`, DELETE `/:id` | Authenticated read; admin writes |
| `/api/parking-slots` | GET, GET `/:id`, POST, PATCH `/:id`, DELETE `/:id` | Authenticated read; admin writes |
| `/api/reservations` | GET, GET `/:id`, POST, PATCH `/:id/cancel`, PATCH `/:id/extend`, PATCH `/:id/status` | Own reservations; admin sees all; customers extend their own eligible bookings; attendant/admin status changes |
| `/api/payments` | GET, GET `/:id`, POST, PATCH `/:id`, DELETE `/:id` (returns 405) | Attendant/admin |
| `/api/parking-sessions` | GET, GET `/:id`, POST, PATCH `/:id`, DELETE (405) | Attendant/admin |
| `/api/violations` | GET, GET `/:id`, POST, PATCH `/:id`, DELETE (405) | Attendant/admin |
| `/api/visitor-passes` | GET, GET `/:id`, POST, PATCH `/:id`, DELETE (405) | Host sees own; admin all |

Example vehicle creation (vehicle ownership is assigned to the signed-in customer):

```powershell
$body = @{ registration_number='MH12XY9876'; make='Honda'; model='City'; color='Silver'; vehicle_type='car' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/vehicles -Headers $headers -ContentType 'application/json' -Body $body
```

Example reservation (future UTC time; prorated rate uses `parking_slots.hourly_rate`):

```powershell
$body = @{ vehicle_id=1; slot_id=1; start_at='2030-06-01T10:00:00Z'; end_at='2030-06-01T12:30:00Z' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/reservations -Headers $headers -ContentType 'application/json' -Body $body
```

Use IDs belonging to your own account for live tests. Reservations must be in the future relative to your current system date. The example date is illustrative; choose a future date when you test.

## Reservation concurrency and business behavior

`POST /api/reservations` starts an InnoDB transaction, locks the selected slot row using `SELECT ... FOR UPDATE`, confirms the slot is active and the vehicle belongs to the authenticated user, checks overlap against `pending`, `confirmed`, or `checked_in` reservations using half-open overlap logic (`existing.start_at < requested.end_at AND existing.end_at > requested.start_at`), then inserts and commits. Locking the slot serializes requests for that slot, including when no reservation row exists yet. A conflict returns HTTP 409. All future reservation writers must use this same transaction protocol.

The quoted price is prorated by elapsed hours from the slot's current `hourly_rate`, then stored as the reservation's quote snapshot. This is an application policy because the schema has no separate billing rule field.

### Extend a parking reservation

Customers can extend their own future `confirmed` or `checked_in` reservation by 15, 30, 60, or 120 minutes. Send `PATCH /api/reservations/:id/extend` with a bearer token and JSON body such as `{ "extension_minutes": 30 }`. The API locks the shared parking-slot row and reservation row in an InnoDB transaction, checks active reservations and open/overstay parking sessions for conflicts, then updates `end_at` and `quoted_total` atomically. Conflicts return HTTP 409. For a checked-in reservation, its linked active session's `amount_due` quote is increased in the same transaction. The amount is a quote only: this endpoint does not create a payment or collect money. The reservation list includes `has_active_session` so the customer UI can disable extension if a checked-in booking has no active session.

Example:

```powershell
$body = @{ extension_minutes=30 } | ConvertTo-Json
Invoke-RestMethod -Method Patch -Uri "http://localhost:5000/api/reservations/123/extend" -Headers $headers -ContentType 'application/json' -Body $body
```

Staff session creation also locks the slot row and rejects a conflicting active reservation/session, so check-in writes serialize with reservation extension. The extension endpoint does not change the schema; extension history is not separately recorded.

## Tests and troubleshooting

```powershell
npm run check
npm test
```

Both commands are local code checks and do not require MySQL. CRUD/auth/health integration calls require a valid `.env` and were not claimed as passing until you run them locally. `ER_DUP_ENTRY` maps to 409, missing foreign references to 400, referentially protected deletes to 409, invalid input to 400, unauthenticated requests to 401, and insufficient roles to 403.


## Browser origin configuration

The API allows browser requests by default from the local Vite origins `http://localhost:5173` and `http://127.0.0.1:5173` for development. For a deployed frontend, set `CORS_ORIGINS` in the backend environment to a comma-separated list of exact allowed origins. The API uses bearer tokens, not browser cookies.

## Latest backend verification status

Customer registration/login, customer vehicle operations, zone/slot reads, reservation conflict handling (including one simultaneous request pair), visitor-pass operations, and browser CORS were exercised against the local API/database. Admin/attendant write operations remain unverified because no authorized staff test login was available. See `../docs/backend-live-tests.md` for the detailed results and retained test data.

### Slot availability endpoint

`GET /api/parking-availability` requires a customer JWT. Optional `start_at` and `end_at` query parameters must be supplied together as ISO timestamps; the response reports per-zone `total_active_slots` and `available_slots` after checking all active reservations globally. Without parameters it reports availability for the next hour. The query reads the existing `parking_zones`, `parking_slots`, and `reservations` tables and does not change the schema.

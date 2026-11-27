# SmartPark Frontend — Phase 4

React + Vite customer website for the existing Smart Parking API. The frontend calls Express; it contains no demo reservation, zone, or slot records. The dashboard and zone cards query /api/parking-availability for a real time window and show available slots against active inventory. The backend checks availability again when a booking is submitted.

## Requirements

- Node.js 20+ and npm
- MySQL 8.0 running, with the existing `smart_parking_capstone` database
- Backend `.env` configured and the Express API reachable at `http://localhost:5000`

## Install and configure

Open a VS Code terminal in `frontend/`:

```powershell
cd "C:\Users\sk811\OneDrive\Desktop\2ND YEAR ASSIGNMENT\SMART_PARKING\frontend"
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

The default `.env.example` points at `http://localhost:5000/api`. Edit `frontend/.env` only if the backend uses another address:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api
```

Vite exposes variables prefixed with `VITE_` to browser code, so put only the public API base URL there—never passwords, JWT secrets, or database credentials. Restart Vite after changing `.env`.

## Start the full project in VS Code

1. In VS Code, choose **Terminal → New Terminal**, then start the backend:

   ```powershell
   cd "C:\Users\sk811\OneDrive\Desktop\2ND YEAR ASSIGNMENT\SMART_PARKING\backend"
   npm run dev
   ```

   Confirm the API says it is listening. In a browser, `http://localhost:5000/api/health` should show `status: ok` and `database: connected`.

2. Choose **Terminal → New Terminal** again and start the frontend:

   ```powershell
   cd "C:\Users\sk811\OneDrive\Desktop\2ND YEAR ASSIGNMENT\SMART_PARKING\frontend"
   npm run dev
   ```

3. Open the `Local` URL Vite prints, usually `http://localhost:5173`.

Keep both terminal windows running. Stop either server with Ctrl+C in its terminal.

The backend accepts development browser origins on `localhost:5173` and `127.0.0.1:5173`. Other origins must be added to backend `CORS_ORIGINS` as comma-separated exact origins.

## Beginner test walkthrough

1. Visit the landing page and choose **Create account**.
2. Register with a new email address and a password of 10–72 characters. The backend hashes the password. Existing SQL sample account hashes are placeholders and cannot log in.
3. The dashboard loads zones, active slot inventory, and your reservations from the API. A loading message appears while the requests run; errors are shown if the API is unavailable.
4. Open **Your vehicles**, add a vehicle, then edit its color or other details. Customer vehicle deletion is disabled because the verified API only permits an administrator to delete vehicles.
5. Choose **Reserve a space**, select your vehicle and an active slot, choose future start/end times, and confirm. The backend performs the authoritative availability check. If another booking took the slot, the site shows a conflict message and you can choose another time or slot.
6. Open **My bookings** to see the reservation and use **Cancel booking** while its status is pending or confirmed.
   For a future confirmed booking (or a checked-in booking with an active session), choose **Extend parking time**, select 15, 30, 60, or 120 minutes, review the proposed end time and estimated added charge, then confirm. The server rechecks conflicts transactionally. A conflict is shown as an error and the booking remains unchanged. The amount is only an estimate; no payment is collected by extension.
7. Open **Visitor passes** to create a pass and edit details for a pass belonging to your account.
8. Open **Profile & account** to see the safe account fields returned by login/registration. The API has no customer profile refresh endpoint, so this view uses the last authentication response.

## Build check

```powershell
npm run build
```

## What the current API supports

- Public: landing, registration, login.
- Authenticated customer: dashboard inventory, zones/slots read, own vehicles (create/read/update), reservation create/list/cancel, own visitor-pass list/create/update, and the profile fields returned by authentication.
- Not shown: admin or attendant dashboards and writes. Staff roles have not been provisioned for frontend testing. Customer vehicle delete is unavailable under the current API permissions.

The backend availability endpoint accepts a time window; dashboard and zone counts use the latest upcoming reservation window, or the next hour when there is none. There is no customer profile refresh endpoint. Booking still performs an authoritative transactional check.

## Phase 4 verification notes

- `npm run build`: passed with Vite 7.3.8.
- SPA fallback smoke checks returned HTTP 200 and the root mount element for `/`, `/login`, `/register`, `/dashboard`, `/zones`, `/vehicles`, `/book`, `/reservations`, `/passes`, and `/account`.
- Backend browser CORS preflight from `http://127.0.0.1:5173`: HTTP 204; health request from `http://localhost:5173`: HTTP 200 and MySQL connected.
- Backend `npm run check` and `npm test`: passed after the CORS change (6 unit tests).
- Visual browser interaction and in-browser form submission were not automated in this run because the browser-control host was unavailable and the existing browser window was minimized. Manually test registration/login and the booking flow using the walkthrough above.
- Login/registration and the backend reservation conflict path were live-tested in Phase 3; the React form’s visual behavior still needs manual browser confirmation.

Availability count behavior was verified live: one test reservation reduced the chosen zone's available count from 4 to 3 for that interval; cancellation restored it from 3 to 4.


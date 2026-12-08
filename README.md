# SwiftParcel — Courier Booking & Tracking System

## Overview
SwiftParcel is a full-stack courier booking and tracking application built for the **ITUE301 Advanced Web Development Frameworks** practical examination using React + Vite on the frontend and Node.js + Express + MongoDB Atlas + Mongoose on the backend.

---

## Features
- **Authentication & Role-Based Access Control:** Customer registration (`bcrypt` password hashing, forced `customer` role), JWT login (`1h` expiry), persistent browser sessions, and `ProtectedRoute` enforcement for customers and agents.
- **Courier Booking:** Operational origin hub selection (`GET /api/v1/hubs`), live client-side fare preview, server-side charge calculation (`calculateCharge`), unique tracking ID generation, and duplicate-submit protection.
- **Parcel Tracking & Cancellation:** Customer shipment list (`GET /api/v1/parcels/my`), client-side status filtering (`All`, `booked`, `in-transit`, `out-for-delivery`, `delivered`, `cancelled`), and owner-only cancellation (`PATCH /api/v1/parcels/:id/cancel`) restricted to `booked` parcels.
- **Agent Operations:** Lazy-loaded `AgentPanel` (`React.lazy` + `Suspense`), agent-only hub operational toggles (`PATCH /api/v1/hubs/:id`), and strict forward-only parcel status transitions (`booked` → `in-transit` → `out-for-delivery` → `delivered`).
- **Performance & Asynchronous Processing:** In-memory `node-cache` (`60s` TTL) with `X-Cache` headers and cache invalidation, plus non-blocking `EventEmitter` parcel-booking notifications.

---

## Technology Stack
- **Frontend:** React, Vite, React Router DOM, Axios, CSS (`Inter` & `Playfair Display`)
- **Backend:** Node.js, Express.js, Mongoose, MongoDB Atlas, `jsonwebtoken`, `bcrypt`, `cors`, `dotenv`, `node-cache`, Node.js `EventEmitter`
- **Testing:** Node.js built-in test runner (`node --test`), ESLint, Vite production build

---

## Folder Structure

```text
itue301-exam-24CS033-B1/
├── .gitignore
├── README.md
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── tests/
│   │   ├── agent.test.js
│   │   ├── auth.test.js
│   │   ├── task3.test.js
│   │   ├── task4.test.js
│   │   └── task5.test.js
│   ├── utils/
│   │   ├── cache.js
│   │   └── parcelRules.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   ├── seedUsers.js
│   └── server.js
└── frontend/
    ├── index.html
    ├── package.json
    ├── .env.example
    └── src/
        ├── assets/
        │   └── hero-logistics.jpg
        ├── components/
        │   ├── NavBar.jsx
        │   ├── ParcelCard.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── AgentPanel.jsx
        │   ├── BookParcelPage.jsx
        │   ├── HomePage.jsx
        │   ├── LoginPage.jsx
        │   └── MyParcelsPage.jsx
        ├── services/
        │   └── api.js
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

---

## Environment Setup

1. **Backend (`backend/.env`):** Copy `backend/.env.example` to `backend/.env` and provide your private values (never commit `backend/.env`):
   ```env
   PORT=5000
   MONGO_URI=<your_mongodb_atlas_connection_string>
   JWT_SECRET=<your_private_jwt_secret>
   ```
2. **Frontend (`frontend/.env`):** Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```

---

## Installation & Startup Steps

### 1. Install Dependencies
```powershell
cd backend
npm install

cd ..\frontend
npm install
```

### 2. Seed Database (Optional / First-Time Setup)
> **Warning:** `npm run seed` (`backend/seed.js`) calls `Hub.deleteMany({})` before inserting the 4 sample hubs (`Ahmedabad Central Hub`, `Mumbai Western Hub`, `Surat South Hub`, and `Vadodara Maintenance Hub`). Do not run it if you want to preserve existing custom hub records.

```powershell
cd backend
npm run seed
npm run seed:users
```

### 3. Backend Startup
```powershell
cd backend
npm run dev
# Or production start: npm start
```
The Express API runs on `http://localhost:5000`.

### 4. Frontend Startup
```powershell
cd frontend
npm run dev
```
The React + Vite app runs on `http://localhost:5173` (`/` opens `LoginPage`, `/home` opens the landing page).

---

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new customer (forces `role: 'customer'`, hashes password with bcrypt) | `201`, `400`, `409` |
| `POST` | `/api/v1/auth/login` | Public | Authenticate customer/agent with `bcrypt.compare()` and issue a 1-hour JWT | `200`, `400`, `401` |
| `GET` | `/api/v1/hubs` | Public | List all courier hubs (`node-cache` 60s TTL with `X-Cache: MISS/HIT`) | `200`, `500` |
| `PATCH` | `/api/v1/hubs/:id` | Agent (`agent`) | Toggle `isOperational` status of a hub and invalidate `hubs:all` cache | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/api/v1/parcels` | Customer (`customer`) | Validate payload, verify operational origin hub, compute charge server-side, generate `trackingId`, save parcel, emit `parcel-booked` | `201`, `400`, `401`, `403` |
| `GET` | `/api/v1/parcels` | Agent (`agent`) | List all parcels (sanitized fields, sorted newest first, populated `originHubId`) for the Agent Dashboard | `200`, `401`, `403` |
| `GET` | `/api/v1/parcels/my` | Customer (`customer`) | Fetch logged-in customer's parcels sorted newest first (`createdAt: -1`), populated with `originHubId` (`name`, `city`) | `200`, `401`, `403` |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Authenticated owner | Cancel a parcel if owned by `req.user.id` and current status is `booked` | `200`, `400`, `401`, `403`, `404` |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent (`agent`) | Advance parcel status strictly forward (`booked` → `in-transit` → `out-for-delivery` → `delivered`) | `200`, `400`, `401`, `403`, `404` |

---

## Express Middleware Pipeline

Configured in `backend/server.js` in strict execution order:

1. **`requestLogger` (`backend/middleware/requestLogger.js`)** — Applied globally; records start time and logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` on the `res.on('finish')` event.
2. **`cors()` & `express.json()`** — Enables cross-origin requests from Vite and parses incoming JSON request bodies into `req.body`.
3. **Route-Level Middleware & API Routers:**
   - **`authGuard` (`backend/middleware/authGuard.js`)** — Extracts the `Authorization: Bearer <token>` header, verifies the JWT with `JWT_SECRET`, and attaches `req.user = { id, role }` (and `email` when present). Returns `401` if missing, invalid, or expired.
   - **`authorize(...roles)` (`backend/middleware/authorize.js`)** — Checks `req.user.role` against permitted roles and returns `403` if unauthorized.
   - **`validateParcel` (`backend/middleware/validateParcel.js`)** — Validates `destinationCity`, `weightKg` (`0.1`–`30`), and `serviceType` (`standard` | `express`) before any database query, returning `400` on invalid input.
4. **404 Handler** — Returns `{ success: false, message: ... }` with HTTP `404` for unmatched routes.
5. **Global Error Handler (`backend/middleware/errorHandler.js`)** — Placed last; maps Mongoose `ValidationError` (`400`), MongoDB duplicate key `11000` (`409`), `CastError` (`400`), and application errors (`400`/`404`/`500`) into structured JSON without exposing stack traces.

---

## Authentication Flow

1. **Registration (`POST /api/v1/auth/register`):** Client submits `name`, `email`, `password`, and optional `phone`. The server ignores any client-supplied `role`, hashes the password using `bcrypt.hash(password, 10)`, saves the document with `role: 'customer'`, and returns the sanitized customer object (never the password hash).
2. **Agent Provisioning:** Agent accounts are inserted directly into MongoDB (e.g., via `backend/seedUsers.js`, not via `/register`) with `role: 'agent'` and a bcrypt-hashed password.
3. **Login (`POST /api/v1/auth/login`):** Server queries the user with `.select('+password')`, verifies the plaintext password via `bcrypt.compare()`, and signs a JWT containing `{ id, role, email }` with `{ expiresIn: '1h' }`.
4. **Protected Requests:** Clients send `Authorization: Bearer <token>`. `authGuard` verifies the token and populates `req.user`, after which `authorize('customer')` or `authorize('agent')` enforces role-based access control.

---

## Richardson Maturity Model (RMM) Assessment

**Level: Level 2 (HTTP Verbs + Resource URIs + Status Codes)**

This API uses resource-oriented URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/my`) paired with proper HTTP methods (`GET`, `POST`, `PATCH`) and semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses return structured JSON data without hypermedia (`HATEOAS`) action links.

---

## Frontend Lazy Loading & Performance Evidence (`npm run build`)

`AgentPanel` is code-split using `React.lazy()` and `<Suspense fallback={...}>` in `frontend/src/App.jsx`, emitting a dedicated chunk that is downloaded only when an authenticated agent navigates to `/agent`.

| Build | Main JS bundle size |
| :--- | :--- |
| Before lazy loading | `328.88 kB` (`106.70 kB` gzip) — `dist/assets/index-JhK5r3hK.js` |
| After lazy loading (Task 2 baseline) | `330.30 kB` (`107.32 kB` gzip) — `dist/assets/index-CuK2vOld.js` (+ `AgentPanel-Cyc4fVd6.js`: `0.63 kB`) |

*(Note: After the UI redesign, `AgentPanel` remains code-split in its own chunk `dist/assets/AgentPanel-BmLWGDj1.js`.)*

---

## Task 5: Hub Caching (`node-cache`) & Asynchronous Notifications (`EventEmitter`)

### Hub Caching (`backend/utils/cache.js`, `backend/controllers/hubController.js`)
- **Cache key & TTL:** Uses a single shared `NodeCache` instance storing all hubs under key `hubs:all` with a **60-second** TTL (`stdTTL: 60`).
- **Meaning of `X-Cache` headers on `GET /api/v1/hubs`:**
  - `X-Cache: MISS` — Data was not found in memory (first request, expired TTL, or invalidated cache), so the server queried MongoDB, stored the result in `hubs:all` for 60 seconds, and returned the fresh list.
  - `X-Cache: HIT` — Data was served directly from the in-memory `node-cache` without querying MongoDB.

### Actual Postman / Thunder Client Cache Measurements (`GET /api/v1/hubs`)
> *Manual live measurements against MongoDB Atlas are pending collection in Postman / Thunder Client.*

| Trial | MISS (ms) | HIT (ms) |
|---|---:|---:|
| 1 | Pending | Pending |
| 2 | Pending | Pending |
| 3 | Pending | Pending |
| Average | Pending | Pending |

*(Performance interpretation will be added once the 6 actual Postman/Thunder Client measurements are provided.)*

### Cache Invalidation (`PATCH /api/v1/hubs/:id`)
- When an authorized `agent` toggles `isOperational` via `PATCH /api/v1/hubs/:id` and `await hub.save()` succeeds, the controller calls `cache.del('hubs:all')`.
- If the hub is missing (`404`) or the database write fails (`500`), `cache.del()` is not executed so valid cached data is preserved.
- **Cache invalidation test:** A `GET /api/v1/hubs` (`MISS`) followed by a second `GET` (`HIT`) confirms caching; an agent `PATCH /api/v1/hubs/:id` then invalidates `hubs:all`, so the very next `GET /api/v1/hubs` returns `X-Cache: MISS` along with the updated `isOperational` flag.

### Event-Driven Notifications (`backend/events/parcelEvents.js`, `backend/listeners/notificationListener.js`)
- **Shared EventEmitter:** `ParcelEventEmitter` extends Node.js `EventEmitter` and exports one shared `parcelEvents` singleton instance.
- **Listener Registration:** `backend/server.js` imports `backend/listeners/notificationListener.js` once at startup so the `parcel-booked` listener is registered once.
- **Notification Flow:**
  1. In `POST /api/v1/parcels`, after `Parcel.create()` succeeds, the controller resolves the customer's email (`req.user.email` or a `Customer` lookup) and calls `parcelEvents.emit('parcel-booked', { trackingId, destinationCity, customerEmail })`.
  2. The listener logs `[NOTIFY] start` with an ISO timestamp, simulates ~2 seconds of SMS processing via an awaited `setTimeout` delay, and logs `[NOTIFY] done` with an ISO timestamp. Listener errors are caught and logged without crashing the server.
- **Non-blocking notification test:** Because `EventEmitter.emit()` triggers the listener without `await`ing the 2-second SMS delay inside `createParcel`, the server returns HTTP `201` immediately (`[POST] [/api/v1/parcels] [201] [<ms>]`) before `[NOTIFY] done` is logged ~2 seconds later, and failed parcel saves never emit the event.

### Scaling Analysis (Multi-Instance Production Architecture)
If three SwiftParcel backend instances run behind a load balancer, each Node.js process maintains its own isolated in-memory `NodeCache`, so invalidating `hubs:all` on one instance leaves stale hub data cached on the other two instances. Likewise, an in-process `EventEmitter` only notifies listeners inside the single process that emitted `parcel-booked` and cannot distribute events across separate servers. Replacing `NodeCache` with **Redis** provides a single shared cache across all instances, and replacing in-process `EventEmitter` with **RabbitMQ** (or another shared message broker) distributes booking events reliably, keeping all backend API instances stateless and horizontally scalable.

---

## Automated Testing

### Backend Test Suite (`node --test`)
```powershell
cd backend
npm test
```
Runs `tests/auth.test.js`, `tests/task3.test.js`, `tests/task4.test.js`, and `tests/task5.test.js` (HTTP/controller tests use mocked Mongoose model methods so they run deterministically without requiring a live MongoDB connection).

### Frontend Verification
```powershell
cd frontend
npm run lint
npm run build
```

---

## Exam Submission Evidence Checklist (`24CS033_SetA_Report.pdf`)
Capture the following live screenshots manually and compile them into `24CS033_SetA_Report.pdf`:
1. [ ] `MyParcelsPage` showing `ParcelCard` components, status badges, and status filtering.
2. [ ] Postman / Thunder Client `POST /api/v1/parcels` returning HTTP `201`.
3. [ ] Postman / Thunder Client Task 4 validation/business-rule HTTP `400` or `409` error response.
4. [ ] Terminal `npm run build` output showing the separate `AgentPanel` chunk (`dist/assets/AgentPanel-*.js`).
5. [ ] Browser DevTools **Network** tab with **Slow 3G** throttling showing `AgentPanel` chunk downloads only when `/agent` is opened.
6. [ ] Postman / Thunder Client `GET /api/v1/hubs` showing header `X-Cache: MISS` and response time (`ms`).
7. [ ] Postman / Thunder Client `GET /api/v1/hubs` showing header `X-Cache: HIT` and response time (`ms`).
8. [ ] Postman / Thunder Client `PATCH /api/v1/hubs/:id` followed by `GET /api/v1/hubs` showing cache invalidation (`X-Cache: MISS`) and updated `isOperational`.
9. [ ] Postman / Thunder Client `POST /api/v1/parcels` showing immediate HTTP `201` response time (`< 2000 ms`).
10. [ ] Backend terminal log showing `[NOTIFY] start`, `[POST] [/api/v1/parcels] [201]`, and `[NOTIFY] done` ~2 seconds later.
11. [ ] MongoDB Compass or MongoDB Atlas showing a saved `Parcel` document.

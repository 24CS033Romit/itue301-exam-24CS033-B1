# SwiftParcel — Courier Booking & Tracking System

## Overview
SwiftParcel is a full-stack courier booking and tracking application built with React + Vite (frontend) and Node.js + Express + MongoDB + Mongoose (backend).

---

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new customer (forces `role: 'customer'`, hashes password with bcrypt) | `201`, `400`, `409` |
| `POST` | `/api/v1/auth/login` | Public | Authenticate customer/agent with `bcrypt.compare()` and issue a 1-hour JWT | `200`, `400`, `401` |
| `GET` | `/api/v1/hubs` | Public | List all courier hubs from MongoDB | `200`, `500` |
| `PATCH` | `/api/v1/hubs/:id` | Agent (`agent`) | Toggle `isOperational` status of a hub | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/api/v1/parcels` | Customer (`customer`) | Validate payload, verify operational origin hub, compute charge server-side, generate `trackingId`, and create parcel | `201`, `400`, `401`, `403` |
| `GET` | `/api/v1/parcels/my` | Customer (`customer`) | Fetch logged-in customer's parcels sorted newest first (`createdAt: -1`), populated with `originHubId` (`name`, `city`) | `200`, `401`, `403` |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Authenticated owner | Cancel a parcel if owned by `req.user.id` and current status is `booked` | `200`, `400`, `401`, `403`, `404` |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent (`agent`) | Advance parcel status strictly forward (`booked` → `in-transit` → `out-for-delivery` → `delivered`) | `200`, `400`, `401`, `403`, `404` |

---

## Express Middleware Pipeline

Configured in `backend/server.js` in strict execution order:

1. **`requestLogger` (`backend/middleware/requestLogger.js`)** — Applied globally; records start time and logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` on the `res.on('finish')` event.
2. **`express.json()`** — Parses incoming JSON request bodies into `req.body`.
3. **Route-Level Middleware & API Routers:**
   - **`authGuard` (`backend/middleware/authGuard.js`)** — Extracts the `Authorization: Bearer <token>` header, verifies the JWT with `JWT_SECRET`, and attaches `req.user = { id, role }`. Returns `401` if missing, invalid, or expired.
   - **`authorize(...roles)` (`backend/middleware/authorize.js`)** — Checks `req.user.role` against permitted roles and returns `403` if unauthorized.
   - **`validateParcel` (`backend/middleware/validateParcel.js`)** — Validates `destinationCity`, `weightKg` (`0.1`–`30`), and `serviceType` (`standard` | `express`) before any database query, returning `400` on invalid input.
4. **404 Handler** — Returns `{ success: false, message: ... }` with HTTP `404` for unmatched routes.
5. **Global Error Handler (`backend/middleware/errorHandler.js`)** — Placed last; maps Mongoose `ValidationError` (`400`), MongoDB duplicate key `11000` (`409`), `CastError` (`400`), and application errors (`400`/`404`/`500`) into structured JSON without exposing stack traces.

---

## Authentication Flow

1. **Registration (`POST /api/v1/auth/register`):** Client submits `name`, `email`, `password`, and optional `phone`. The server ignores any client-supplied `role`, hashes the password using `bcrypt.hash(password, 10)`, saves the document with `role: 'customer'`, and returns the sanitized customer object (never the password hash).
2. **Agent Provisioning:** Agent accounts are inserted directly into MongoDB (not via `/register`) with `role: 'agent'` and a bcrypt-hashed password.
3. **Login (`POST /api/v1/auth/login`):** Server queries the user with `.select('+password')`, verifies the plaintext password via `bcrypt.compare()`, and signs a JWT containing `{ id, role }` with `{ expiresIn: '1h' }`.
4. **Protected Requests:** Clients send `Authorization: Bearer <token>`. `authGuard` verifies the token and populates `req.user`, after which `authorize('customer')` or `authorize('agent')` enforces role-based access control.

---

## Richardson Maturity Model (RMM) Assessment

**Level: Level 2 (HTTP Verbs + Resource URIs + Status Codes)**

This API uses resource-oriented URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/my`) paired with proper HTTP methods (`GET`, `POST`, `PATCH`) and semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses return structured JSON data without hypermedia (`HATEOAS`) action links.

---

## Frontend Lazy Loading & Performance Evidence (`npm run build`)

`AgentPanel` is code-split using `React.lazy()` and `<Suspense fallback={...}>` in `frontend/src/App.jsx`, emitting a dedicated chunk (`dist/assets/AgentPanel-Cyc4fVd6.js`, `0.63 kB` / `0.35 kB` gzip) that is downloaded only when an authenticated agent navigates to `/agent`.

| Build | Main JS bundle size |
| :--- | :--- |
| Before lazy loading | `328.88 kB` (`106.70 kB` gzip) — `dist/assets/index-JhK5r3hK.js` |
| After lazy loading | `330.30 kB` (`107.32 kB` gzip) — `dist/assets/index-CuK2vOld.js` (+ `AgentPanel-Cyc4fVd6.js`: `0.63 kB`) |

---

## Task 5: Hub Caching (`node-cache`) & Asynchronous Notifications (`EventEmitter`)

### Hub Caching (`backend/utils/cache.js`, `backend/controllers/hubController.js`)
- **Cache key & TTL:** Uses a single shared `NodeCache` instance storing all hubs under key `hubs:all` with a **60-second** TTL (`stdTTL: 60`).
- **Meaning of `X-Cache` headers on `GET /api/v1/hubs`:**
  - `X-Cache: MISS` — Data was not found in memory (expired, invalidated, or first request), so the server queried MongoDB, stored the result in `hubs:all` for 60 seconds, and returned the fresh list.
  - `X-Cache: HIT` — Data was served directly from the in-memory `node-cache` without querying MongoDB.
- **Cache invalidation on `PATCH /api/v1/hubs/:id`:** After an authorized agent successfully saves the toggled `isOperational` flag to MongoDB, the controller calls `cache.del('hubs:all')`. If the hub is not found or the database write fails, the cache is not invalidated. The next `GET /api/v1/hubs` sees a `MISS` and refreshes the cache with updated data.

### Event-Driven Notifications (`backend/events/parcelEvents.js`, `backend/listeners/notificationListener.js`)
- **Shared EventEmitter:** `ParcelEventEmitter` extends Node.js `EventEmitter` and exports one shared `parcelEvents` singleton instance.
- **Listener Registration:** `server.js` imports `backend/listeners/notificationListener.js` once at startup so the `parcel-booked` listener is registered once.
- **Notification Flow:**
  1. In `POST /api/v1/parcels`, after `Parcel.create()` succeeds, the controller resolves the customer's email (`req.user.email` or a `Customer` lookup) and calls `parcelEvents.emit('parcel-booked', { trackingId, destinationCity, customerEmail })`.
  2. The listener logs `[NOTIFY] start` with an ISO timestamp, simulates ~2 seconds of SMS processing via an awaited `setTimeout` delay, and logs `[NOTIFY] done` with an ISO timestamp. Errors inside the listener are caught and logged without crashing the server.
- **Why HTTP `201` returns immediately:** `EventEmitter.emit()` triggers the listener without `await`ing the asynchronous 2-second SMS simulation in the request handler, so the client receives the HTTP `201` booking confirmation right away while notification processing finishes in the background.



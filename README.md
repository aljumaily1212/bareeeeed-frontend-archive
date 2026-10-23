# Bareeeeed — Web dashboard

Website for **Bareeeeed** (Team 8): a landing page, a customer area, and the warehouse-staff dashboard. Staff: register packages that arrive at the US warehouse,
handle shipping requests, move shipments through their statuses, assign drivers, and set rates.

Stack: Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · axios · zod + react-hook-form · sonner.
Arabic (RTL) and English, switchable.

## How to run

```bash
npm install
cp .env.example .env    # then edit the values if needed
npm run dev
```

Open http://localhost:3000.

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of the FastAPI backend (staging or production) |
| `NEXT_PUBLIC_USE_MOCK` | `false` = real API (**default**), `true` = fake data from `lib/api/mock.ts` |
| `NEXT_PUBLIC_APK_URL` | Link to the Android APK on the team server (DevOps). Empty = "coming soon" |

`.env` is ignored by git. Only `.env.example` is committed. Never put secrets in either: every
`NEXT_PUBLIC_` value is visible in the browser.

**Real API (default):** log in with a staff account from the backend team.

**Mock mode** (when the API is down or a feature isn't ready yet): set `NEXT_PUBLIC_USE_MOCK=true`,
restart `npm run dev`, and log in with phone `07700000000`, password `staff123` (staff) or `07701111111`, `customer123` (customer).
Mock data resets when you reload the page.

Other commands: `npm run lint`, `npm run build`.

## Pages

The API is described on the backend's `/docs` page (staging: `https://178.18.249.160:8008/docs`).

| Page | Route | API |
|---|---|---|
| Landing page (public, APK download) | `/` | `GET /rates` (public, no login) |
| Login | `/login` | `POST /auth/login` (after 5 wrong passwords the API answers 429; the page shows how many seconds to wait from `Retry-After`) |
| Receive package | `/packages/new` | `GET /po-boxes/{number}` (who owns it), then `POST /packages` (form-data: po_box_number, weight_kg, size, photo); `DELETE /packages/{id}` for one registered by mistake (only while still in the warehouse) |
| Shipping requests | `/shipments/requests` | `GET /shipments?status=requested` (with customer name + phone), `PATCH /shipments/{id}/status` |
| Shipment board | `/shipments/board` | `GET /shipments`, `GET /users/drivers`, `PATCH /shipments/{id}/status` (staff set packing / shipped / arrived_in_iraq only) |
| Assign driver | `/shipments/assign` | `GET /shipments?status=arrived_in_iraq`, `GET /users/drivers`, `POST /shipments/{id}/driver` (assigns and sends it out for delivery) |
| Users (staff, drivers, customers) | `/users` | `GET /users`, `POST /users`, `PATCH /users/{id}` (edit, ban with `is_active`), `PUT /users/{id}/password`, `DELETE /users/{id}`. Shows a role-permissions table; safety rules stop you banning/deleting/changing your own account or the last active staff (`lib/permissions.ts`) |
| Rates | `/rates` | `GET /rates`, `PUT /rates` (one row per city: price_per_kg + delivery_fee) |
| Analytics | `/analytics` | `GET /shipments`, `GET /packages`, `GET /users`, `GET /rates` — revenue, shipments over time, by status and city, top customers, for 7/30/90 days or all (worked out in `lib/analytics.ts`) |

**Customer area** (the same things the mobile app does, for customer accounts):

| Page | Route | API |
|---|---|---|
| Customer login / sign-up | `/account/login`, `/account/register` | `POST /auth/login`, `POST /auth/register` (then logs in) |
| Home: US address, recent packages, shipments on the way | `/account` | `GET /me/address`, `GET /me/packages`, `GET /me/shipments` |
| My packages + request shipping | `/account/packages` | `GET /me/packages`, `GET /rates`, `GET /shipping/quote`, `POST /shipments` |
| My shipments (timeline + delivery code) | `/account/shipments` | `GET /me/shipments` — live: refreshes itself every 20 s and when the tab is opened again, with a toast when a status changes |

`GET /shipments` and `GET /users` are paginated (max `page_size` 100); `lib/api/http.ts` fetches every page.
Package photos: `photo_url` from the API is a path, shown as `NEXT_PUBLIC_API_URL + photo_url`.

## How it works

- **API calls** — pages import `api` from `lib/api`. It is the mock or the real API, depending on `NEXT_PUBLIC_USE_MOCK`.
- **Auth** — `lib/api/axios.ts` has interceptors:
  - adds `Authorization: Bearer <token>` to every request **except public ones** (`/auth/login`, `/auth/register`)
  - adds `Accept-Language` (the site language), so API error messages come in Arabic or English
  - unwraps the `{ success, data, message }` envelope, so pages only get `data`
  - on `401` it clears the session, and the dashboard layout sends the user to `/login`
- **Validation** — zod schemas in `lib/validation.ts`, used with react-hook-form. Error messages are translation keys.
- **Loading** — skeletons (`components/skeleton.tsx`) in the same shape as the content.
- **Messages** — toasts with sonner: `toast.success(...)` / `toast.error(...)`.
- **Landing page** — `components/landing/`, animations with Motion (`motion/react`). Respects the "reduce motion" setting.
- **Languages** — texts in `lib/i18n/ar.ts` and `lib/i18n/en.ts`; use `const { t } = useT()` in components.
  Every key must exist in both files (TypeScript checks this).

## Project structure

```
app/
  login/                 login page
  (dashboard)/           pages that need a logged-in staff user (layout = sidebar + auth guard)
lib/
  api/index.ts           `api` — import this in pages
  api/axios.ts           axios instance + interceptors
  api/http.ts            real API functions
  api/mock.ts            fake backend with the same functions and business rules
  api/types.ts           types for every request/response in the contract
  i18n/                  Arabic + English texts, useT(), language switch store
  validation.ts          zod schemas
  auth.ts                session (token + user) in localStorage
  status.ts              shipment status order (forward only)
  useLoad.ts             hook: loading / error / success for a page
components/              shared UI, skeletons, toaster, language switch
```

## Open requests for Backend

1. **CORS** — `CORS_ORIGINS` on the server must include `http://localhost:3000` and the dashboard staging URL (now `https://178.18.249.160:3008`).
2. **User name on login** — the login returns only token + role, so the sidebar shows the phone number.

## Deploy

- **Merge to `main` → `Deploy Frontend to Staging`** (`.github/workflows/deploy-staging.yml`). Merge one pull request at a time and wait for its deploy to finish before the next.

## Team rules

- `main` is protected: work on a branch, open a pull request, get one review.
- Never commit `.env` or any secret.

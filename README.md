# Bareeeeed — Web dashboard

Warehouse-staff dashboard for **Bareeeeed** (Team 8): register packages that arrive at the US warehouse,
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
| `NEXT_PUBLIC_USE_MOCK` | `true` = fake data from `lib/api/mock.ts`, `false` = real API |
| `NEXT_PUBLIC_APK_URL` | Link to the Android APK on the team server (DevOps). Empty = "coming soon" |

`.env` is ignored by git. Only `.env.example` is committed. Never put secrets in either: every
`NEXT_PUBLIC_` value is visible in the browser.

**Mock mode login:** phone `07700000000`, password `staff123`. Mock data resets when you reload the page.

Other commands: `npm run lint`, `npm run build`.

## Pages

| Page | Route | API |
|---|---|---|
| Landing page (public, APK download) | `/` | `GET /public/rates`* |
| Login | `/login` | `POST /auth/login` |
| Receive package | `/packages/new` | `GET /po-boxes/{number}`*, `POST /packages` |
| Shipping requests | `/shipments/requests` | `GET /shipments?status=requested`, `PATCH /shipments/{id}/status` |
| Shipment board | `/shipments/board` | `GET /shipments`, `PATCH /shipments/{id}/status` |
| Assign driver | `/shipments/assign` | `GET /shipments?status=out_for_delivery`, `GET /users?role=driver`*, `POST /shipments/{id}/driver` |
| Rates | `/rates` | `GET /rates`, `PUT /rates` |

\* Not in the draft contract yet. See "Questions for Backend".

## How it works

- **API calls** — pages import `api` from `lib/api`. It is the mock or the real API, depending on `NEXT_PUBLIC_USE_MOCK`.
- **Auth** — `lib/api/axios.ts` has interceptors:
  - adds `Authorization: Bearer <token>` to every request **except public ones** (`/auth/login`, `/auth/register`)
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

## Questions for Backend (agree in the team channel)

1. **PO box lookup** — add `GET /po-boxes/{number}` → `{ id, number, customer_id, customer_name }`?
2. **Drivers list** — add `GET /users?role=driver` (needed for the Assign driver page)?
3. **First shipment status** — we use `requested` before `packing`. Exact status strings?
4. **Pagination shape** — we expect `{ items, total, page, size }`.
5. **Login response** — we expect `{ access_token, token_type, role, user }`.
6. **Photo URL** — is `photo_path` a full URL or a path under `NEXT_PUBLIC_API_URL`?
7. **Rates shape** — we expect `{ cities: [{ id, city, price_per_kg }], delivery_fee }`.
8. **Currency** — USD or IQD?
9. **Public rates** — the landing page calculator needs rates without login. Add `GET /public/rates` (or make `/shipping/quote` public)?
10. **Error messages** — can the API send Arabic messages (e.g. based on `Accept-Language`)?

## Team rules

- `main` is protected: work on a branch, open a pull request, get one review.
- Never commit `.env` or any secret.

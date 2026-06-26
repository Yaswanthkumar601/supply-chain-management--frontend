# SCM Frontend — Architecture Overview

## Project at-a-glance
- **Name:** SCM Frontend
- **Purpose:** Single-page frontend for a Supply Chain Management (SCM) system providing dashboards, orders, inventory, procurement, suppliers, warehouse, logistics, fleet, and reports.
- **Owner / Audience:** Product/Engineering manager who needs a concise technical overview and implementation details.

## Problem statement
- Centralize supply-chain operations data and workflows behind a responsive web UI so operators and managers can view metrics, manage orders, inventory, procurement, and coordinate logistics in one place.
- Requirements: fast navigation, secure API access, role-protected routes, charts & visualizations, and offline-friendly state persistence for auth.

## High-level solution
- A React single-page application (SPA) built with Vite for fast development and production builds. UI is composed of pages (Dashboard, Orders, Inventory, etc.) routed with React Router. Data fetching is handled with React Query. Global/local state: `zustand` for auth persistence; component state where appropriate. API communication uses `axios` with a centralized `axiosInstance` that sets `baseURL` and an auth interceptor.

## Tech stack
- Framework: React 19
- Bundler / Dev tooling: Vite
- Styling: Tailwind CSS (via postcss)
- State management: Zustand (persisted middleware) for auth; React Query for server state and caching
- HTTP client: Axios (centralized instance in `src/api/axiosInstance.js`)
- Routing: react-router-dom
- Charts: Recharts
- Icons: lucide-react
- Linting: ESLint
- Languages: JavaScript (ESM)

Dependencies (from package.json): @tanstack/react-query, axios, lucide-react, react, react-dom, react-router-dom, recharts, zustand

## Repository structure (relevant)
- `src/` — application code
  - `api/` — API wrappers and `axiosInstance.js`
  - `components/` — shared UI components and layout (`Sidebar`, `ProtectedRoute`, `Navbar`, etc.)
  - `pages/` — feature pages: `dashboard`, `orders`, `inventory`, `procurement`, `warehouse`, `logistics`, `fleet`, `reports`, `auth` (Login)
  - `store/` — small global stores like `authStore.js`
  - `utils/` — helper utilities
  - `main.jsx` — app entry and render
  - `App.jsx` — routes and top-level providers (React Query, Router)

See code: `src/App.jsx`, `src/api/axiosInstance.js`, `src/store/authStore.js` for core wiring.

## How it works — request & data flows
1. User opens app; `main.jsx` mounts `App`.
2. `App.jsx` wraps app in `QueryClientProvider` and `BrowserRouter`. Routes are declared for each feature page. `ProtectedRoute` guards authenticated routes; unauthenticated users are redirected to `/login`.
3. Authentication:
   - `src/pages/auth/Login.jsx` posts credentials to backend; on success `authStore.login(token, user)` is called.
   - `authStore` persists token and user using `zustand` persist middleware (localStorage).
4. API calls:
   - `src/api/axiosInstance.js` uses `baseURL: http://localhost:8080/api` and attaches `Authorization: Bearer <token>` from `authStore` on each request.
   - Response interceptor detects `401` and triggers `useAuthStore.getState().logout()` and redirects to `/login`.
5. Server state management:
   - Pages/components use React Query to fetch and cache data (lists, metrics, stats). This provides background refetch, stale-while-revalidate behavior, and minimized network usage.
6. UI composition:
   - `Sidebar` shows navigation; `Layout` wraps pages for consistent layout. Each page composes charts (Recharts), lists, and CRUD controls.

## Security & auth
- Token-based authentication: token stored via `zustand` persist in local storage. Axios attaches token automatically.
- On 401, app clears token and forces a redirect to login.
- Recommendation: switch from localStorage to httpOnly cookie or implement refresh tokens to reduce XSS risk; add role checks server-side and client-side route guards if needed.

## Performance & UX
- Vite + React 19: fast dev HMR and optimized production bundles.
- React Query reduces repeated fetches and improves perceived performance.
- Tailwind CSS for utility-first styling keeps CSS small via purge in production.
- Consider implementing code-splitting (route-level lazy loading) for large pages to reduce initial bundle size.

## Dev / Build / Run
- Start dev server: `npm run dev` (Vite)
- Build for production: `npm run build`
- Preview production build: `npm run preview`

## Deployment notes
- The frontend is static assets after build (Vite). Host on static hosting (Netlify, Vercel, S3 + CloudFront) or behind a CDN.
- API `baseURL` currently set to `http://localhost:8080/api` — update at deploy time via environment variables or runtime config.

## Observability & error handling
- Axios response interceptor handles 401. Other HTTP errors bubble up to components — use React Query error boundaries or onError callbacks.
- Recommend adding global error logging (Sentry, LogRocket) and analytics for feature usage, plus health alerts.

## Data contracts / Backend expectations
- Base API path: `/api` hosted on same domain or cross-origin with CORS allowed.
- Endpoints expected: authentication endpoints (login/logout/refresh), CRUD endpoints for orders, inventory, procurement, suppliers, warehouse, logistics, fleet, and reporting endpoints for dashboard metrics.
- Responses should include standard HTTP status codes; 401 triggers logout.

## Assumptions & open questions
- Backend auth token format and refresh-token flow — not present in repo; assumed single JWT with short expiry.
- RBAC: Are there multiple roles (admin/operator)? If so, client-side should render UI conditionally and server must enforce permissions.
- Offline-first or background sync not implemented.

## Risks & recommendations
- Risk: storing JWT in localStorage exposes token to XSS. Recommendation: move to httpOnly cookie + refresh token flow.
- Risk: CORS or environment configuration for production. Recommendation: use environment variables for `VITE_API_BASE_URL` and build-time config.
- Recommendation: add route-based code-splitting, unit tests for critical flows (auth, API), and E2E smoke tests.

## Manager-friendly summary (one-paragraph)
This project is a modern React SPA built with Vite that centralizes supply-chain operations into a single web UI. It uses React Query for efficient server-state handling, Zustand for minimal persisted auth state, and axios for API communication with an authentication interceptor. The app provides guarded routes for operational pages (dashboard, orders, inventory, procurement, logistics, fleet, reports), visualization via Recharts, and a responsive layout. Production builds are static assets served via any CDN/host; the app needs a backend API at `/api` and should be hardened for token storage, refresh flows, and monitoring before production rollout.

---

## Files referenced while creating this document
- [package.json](package.json)
- [src/App.jsx](src/App.jsx#L1-L200)
- [src/main.jsx](src/main.jsx#L1-L200)
- [src/api/axiosInstance.js](src/api/axiosInstance.js#L1-L200)
- [src/store/authStore.js](src/store/authStore.js#L1-L200)


## Next steps (suggested)
- Replace localStorage token storage with refresh-token flow (httpOnly cookie).
- Add E2E smoke test for login → dashboard → basic API fetch.
- Add environment-based runtime config for API base URL.
- Add monitoring/rollbar/Sentry.


*Document generated from repository scan on 2026-04-20.*

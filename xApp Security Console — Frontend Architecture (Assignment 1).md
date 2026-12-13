# xApp Security Console — Frontend Architecture (Assignment 1)

Dec 12, 2026 · @n

## Overview

The xApp Security Console is a React single-page application for security analysts who monitor xApps running on an O-RAN Near-Real-Time RIC. It shows who is authenticating, which xApps hold which permissions, and which events look like attacks.

The domain follows the author's master's research on access control, authentication and attack detection for xApps in O-RAN. The frontend is the subject of the assignment; the backend is replaced by a mock REST API.

**Scope of Assignment 1:** a modular, feature-based architecture with four independent features, global state in Redux Toolkit, asynchronous data with explicit loading, success and error states, and one demonstrated cross-feature interaction.

**Deadline:** Dec 16, 2026.

## Functional requirements and feature modules

The application has five feature modules. Four are required for the submission; Settings is optional and only extends Notifications.

| Feature | Assignment module it covers | User can | Required |
| --- | --- | --- | --- |
| **auth** | Authentication and profile | Log in as an analyst, see the profile and role, log out; protected routes redirect to login | Yes |
| **xapps** | Project / task management | Browse the registry of xApps, filter by status, open details, change an xApp's permissions or revoke its access | Yes |
| **security-events** | Dashboard, analytics, data visualization | See KPI tiles (failed authentications, blocked calls, active alerts) and charts of security events over time and by type | Yes |
| **notifications** | Notifications | See an unread badge in the header and a list of alerts; mark alerts as read | Yes |
| **settings** | User settings | Choose the theme and which alert severities trigger notifications | Optional |

**Non-functional requirements**

- Features are developed independently: no feature imports another feature's internal files.
- Every server request shows a loading state, a success state and a readable error state.
- State changes are predictable: one store, changes only through actions.
- The app runs with one command against a mock API, with no real backend.

## Technology stack

The stack is React with TypeScript, Redux Toolkit and RTK Query, served by Vite and backed by a Mock Service Worker API.

| Concern | Choice | Why |
| --- | --- | --- |
| UI library | React 18 + TypeScript | Required option of the assignment; types make the contracts between layers explicit |
| Build tool | Vite | Fast start, zero-config TypeScript, one command to run |
| Routing | React Router | Lazy routes per feature, protected routes for auth |
| Global state | Redux Toolkit | One predictable store; slices map one-to-one to features |
| Server state | RTK Query | Generates loading, success and error states, caches responses, invalidates data by tags |
| Mock API | Mock Service Worker (MSW) | Intercepts real `fetch` calls in the browser, so the data layer is identical to production |
| Charts | Recharts | Declarative React charts for the security-events dashboard |
| Quality | ESLint + Prettier | Code-quality criterion; an import rule enforces feature boundaries |

Context API is still used, but only for low-frequency UI values that are not business state (the theme).

## Layers, patterns and dependency rules

The code is split into four layers, and dependencies point only downward: `app` → `features` → `shared`, with `mocks` outside the app.

| Layer | Contains | May import |
| --- | --- | --- |
| **app** | Store setup, router, root providers, app layout (header, sidebar) | features (only through their public `index.ts`), shared |
| **features** | One folder per feature: its slice, API endpoints, hooks, containers, presentational components | shared; never another feature's internals |
| **shared** | Base API client, UI kit (Button, Card, Spinner, ErrorState), generic hooks, utilities, common types | nothing above it |
| **mocks** | MSW handlers and seed data | nothing in the app; started only in development |

**Patterns inside every feature**

- **Container / Presenter.** A container calls hooks, reads the store and passes plain props down. A presenter only renders props and raises callbacks. Example: `XAppListContainer` fetches the list; `XAppTable` draws it.
- **Custom hooks as the business-logic layer.** Logic that is not rendering lives in hooks (`useAuth`, `useXAppFilters`, `useSecuritySummary`). Components stay thin and easy to test.
- **Data access layer.** Only RTK Query endpoint files talk to the network. Components never call `fetch` directly.
- **Public API per feature.** Each feature exports a small surface from `index.ts` (its routes, one or two hooks, a header widget). Everything else is private.

**How the rules are enforced:** the ESLint `no-restricted-imports` rule forbids paths like `features/*/components/*` from outside the feature, so a boundary violation fails the lint step.

## Architecture diagram

&#91;embedded content: layered architecture · 3 layers, 4 features, mock API\]

When the analyst revokes an xApp, the xapps mutation invalidates tags in baseApi; security-events and notifications refetch on their own, with no import between the three features.

## Project structure

Every feature has the same internal layout, so a new feature is added by copying the shape, not by touching other folders.

```text
src/
  app/
    store.ts            # configureStore: feature slices + baseApi reducer and middleware
    router.tsx          # lazy routes collected from each feature's index.ts
    providers.tsx       # Redux Provider, ThemeContext, Router
    layout/             # AppLayout, Header (hosts NotificationBell), Sidebar
  features/
    auth/
      api/              # authApi: login, getProfile endpoints
      model/            # authSlice: token, current user, role
      hooks/            # useAuth
      containers/       # LoginPageContainer, ProfileContainer
      components/       # LoginForm, ProfileCard (presenters)
      routes.tsx        # /login, /profile, ProtectedRoute
      index.ts          # public API
    xapps/
      api/              # xappsApi: list, details, updatePermissions, revoke
      model/            # xappsSlice: filters and selected xApp (UI state only)
      hooks/            # useXAppFilters
      containers/       # XAppListContainer, XAppDetailsContainer
      components/       # XAppTable, XAppStatusBadge, PermissionEditor
      routes.tsx
      index.ts
    security-events/
      api/              # eventsApi: summary, timeline, byType
      hooks/            # useSecuritySummary
      containers/       # DashboardContainer
      components/       # KpiTile, EventsTimelineChart, EventsByTypeChart
      routes.tsx
      index.ts
    notifications/
      api/              # notificationsApi: list, markRead
      model/            # notificationsSlice: unread count, items
      hooks/            # useNotifications
      components/       # NotificationBell, NotificationList
      index.ts
    settings/           # optional
  shared/
    api/baseApi.ts      # createApi with fetchBaseQuery, auth header, tag types
    ui/                 # Button, Card, Spinner, ErrorState, EmptyState
    hooks/              # useDebounce, useAppDispatch, useAppSelector
    lib/                # formatters, date helpers
    types/              # shared domain types (Severity, Role)
  mocks/
    handlers/           # one handler file per feature
    data/               # seed xApps, events, users
    browser.ts          # MSW worker setup
  main.tsx
```

RTK Query endpoints are added to one shared `baseApi` with `injectEndpoints`, so each feature owns its endpoints while the app keeps a single cache and middleware.

## State management and async flow

Server data lives in the RTK Query cache; client-only state lives in feature slices; the theme lives in Context. Each kind of state has exactly one home.

| State | Home | Examples |
| --- | --- | --- |
| Server state | RTK Query cache in `baseApi` | xApp list, security events, notifications |
| Client state shared across the app | Redux slices | auth token and user, unread count |
| Client state local to a feature | Redux slice of that feature, or `useState` | xApp filters, selected row, open dialog |
| Rarely changing UI preference | ThemeContext | light or dark theme |

**Loading, success and error states.** Every query hook returns `isLoading`, `isFetching`, `isError`, `error` and `data`. Each container renders exactly one of four views: `Spinner`, `ErrorState` with a Retry button, `EmptyState`, or the presenter with data. The four shared components keep this identical across features.

**Predictable updates.** Slices change only through reducers created by `createSlice`; mutations change server data only through RTK Query, which then refreshes the affected queries. Redux DevTools shows every action in order, which is useful in the demonstration.

**Communication between independent features** happens through the store, never through direct imports:

1. **Tag invalidation.** Tag types (`XApp`, `SecurityEvent`, `Notification`) are declared once in `shared/api/baseApi.ts`. When the analyst revokes an xApp in **xapps**, the mutation invalidates `XApp`, `SecurityEvent` and `Notification`. The **security-events** dashboard refetches its KPIs, and the **notifications** bell in the header shows the new alert. Neither feature knows the other exists.
2. **Shared action.** A `sessionEnded` action is defined in `shared`. **auth** dispatches it on logout; **notifications** and **xapps** reset their slices in `extraReducers`. This is the classic Redux way for slices to react to each other without coupling.
3. **Polling.** The notifications list uses a polling interval, so new alerts generated by the mock API appear without a page reload.

The revoke scenario (1) is the one to show in the oral defense: one click in one feature visibly updates two others.

## Mock API contract

The mock API has ten REST endpoints under `/api`, served by MSW handlers with an artificial delay of 300–800 ms so loading states are visible.

| Method | Path | Feature | Returns | Tags |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | auth | token + user | — |
| GET | `/api/auth/me` | auth | user: id, name, role (`analyst` or `admin`) | — |
| GET | `/api/xapps?status=` | xapps | list: id, name, vendor, status (`active`, `suspended`, `revoked`), permissions\[\], lastAuthAt | provides `XApp` |
| GET | `/api/xapps/:id` | xapps | one xApp with its recent auth attempts | provides `XApp` |
| PATCH | `/api/xapps/:id/permissions` | xapps | updated xApp | invalidates `XApp` |
| POST | `/api/xapps/:id/revoke` | xapps | updated xApp; the mock also creates an event and an alert | invalidates `XApp`, `SecurityEvent`, `Notification` |
| GET | `/api/events/summary` | security-events | KPI counts | provides `SecurityEvent` |
| GET | `/api/events/timeline?range=24h` | security-events | counts per hour by type (`auth_failure`, `unauthorized_call`, `anomaly`) | provides `SecurityEvent` |
| GET | `/api/notifications` | notifications | list: id, severity, message, createdAt, read | provides `Notification` |
| PATCH | `/api/notifications/:id/read` | notifications | updated notification | invalidates `Notification` |

**Error simulation.** A query parameter or a toggle in the mock (for example `?fail=1`, or a 10% random failure on `/api/events/timeline`) returns HTTP 500. This makes the error state and the Retry button easy to show during the defense.

Permissions use names close to O-RAN interfaces, for example `E2:subscribe`, `E2:control`, `A1:policy-read`, `SDL:write`.

## Implementation plan

The work fits into four days if the code follows this order: skeleton first, then one feature end to end, then the rest by the same pattern.

**Dec 12 — skeleton (criterion: architecture, 5 pts)**

- [ ] Create the Vite + React + TypeScript project and the folder tree above
- [ ] Set up the store, `baseApi` with tag types, router and providers
- [ ] Start MSW with seed data for xApps
- [ ] Add the ESLint boundary rule

**Dec 13 — first two features (criteria: implementation 5 pts, async 4 pts)**

- [ ] auth: login, profile, ProtectedRoute, `useAuth`
- [ ] xapps: list with filters, details, permissions editor, revoke
- [ ] Shared `Spinner`, `ErrorState`, `EmptyState` used in both

**Dec 14 — remaining features and cross-feature flow**

- [ ] security-events: KPI tiles and two charts
- [ ] notifications: bell with unread badge, list, mark as read, polling
- [ ] Check the revoke scenario updates the dashboard and the bell
- [ ] `sessionEnded` resets slices on logout

**Dec 15 — documents (criteria: justification 4 pts, docs 2 pts)**

- [ ] README: requirements, install, run, scripts, structure
- [ ] Technical report, 5–7 pages: patterns, scalability risks, comparison with an alternative, justification
- [ ] Export the architecture diagram as an image for the repository

**Dec 16 — submission**

- [ ] Final lint and a clean run from a fresh clone
- [ ] Rehearse the 5–7 minute demo: structure → revoke scenario → error state → Redux DevTools

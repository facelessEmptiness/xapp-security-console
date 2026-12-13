# xApp Security Console — Technical Report

**Assignment 1: Frontend Architecture** · December 2026

## 1. Purpose and scope

The xApp Security Console is a single-page application for security analysts who monitor xApps running on an O-RAN Near-Real-Time RIC. It answers three questions: who is authenticating, which xApps hold which permissions, and which events look like attacks. The domain comes from the author's master's research on access control, authentication and attack detection for xApps. The backend is replaced by a mock REST API, so the frontend is the subject of the work.

The assignment asked for a modular, feature-based architecture with at least four independent features, global state in Redux Toolkit, asynchronous data with explicit loading, success and error states, and at least one cross-feature interaction. This report describes the architecture that was built, the patterns used inside it, the risks it carries as the application grows, how it compares with a common alternative, and why each major decision was made.

**What was delivered**

| Feature           | What the user can do                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| `auth`            | Log in as an analyst or admin, see the profile and role, log out. Protected routes redirect to `/login`.  |
| `xapps`           | Browse the xApp registry, filter by status, search by name, open details, edit permissions, revoke access |
| `security-events` | See five KPI tiles and two charts (events over time, events by type) for a 6 h or 24 h range             |
| `notifications`   | See an unread badge in the header, open the alert list, mark alerts as read. New alerts arrive by polling |
| `settings`        | Choose the theme, choose which alert severities appear, switch simulated API errors on and off           |

The code base has about 4,000 lines of TypeScript and CSS. The mock API has ten REST endpoints. `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build` all pass. The full scenario was checked in a real browser: login, dashboard, filters, permission edit, revoke, mark as read, settings, error simulation, analyst role, logout.

## 2. Architecture overview

The code is split into four top-level folders. Dependencies point only downward (Figure 1).

| Layer      | Contains                                                                                      | May import                                   |
| ---------- | --------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `app`      | Store, router, providers, layout (header, sidebar), 404 page, global styles                   | features through `index.ts` only, shared     |
| `features` | One folder per feature: API endpoints, slice, hooks, containers, presentational components    | shared, and its own files                    |
| `shared`   | Base API client, `sessionEnded` action, UI kit, generic hooks, formatters, domain types, theme | nothing above it                             |
| `mocks`    | MSW handlers and in-memory seed data                                                          | shared types; loaded only when mocks are on  |

![Layered, feature-based architecture](architecture.png)

*Figure 1. Layers, features and the revoke flow. The source is `docs/architecture.svg`.*

`app` is the **composition root**. It is the only place that knows every feature. It mounts their reducers in `store.ts`, spreads their route arrays into `router.tsx`, and places their widgets in the layout. If a feature is removed, only lines in `app` change.

`shared` is deliberately small: 300 lines. It holds things that have no business meaning of their own, such as a button, a spinner or a date formatter. The two exceptions carry cross-feature contracts on purpose: `baseApi.ts` declares the cache tag types, and `sessionEnded.ts` declares the action that ends a session. Both are covered in section 4.

`mocks` sits outside the application. `main.tsx` loads it with a dynamic `import()` only in development or when `VITE_ENABLE_MOCKS=true`. A production build without the flag contains no mock code. MSW intercepts real `fetch` calls in a service worker, so the data layer runs the same code it would run against a real backend.

## 3. Inside a feature: patterns

Every feature has the same internal layout. A developer who knows one feature can find their way in all of them, and a new feature is added by copying the shape.

```text
features/<name>/
  api/         endpoints injected into baseApi
  model/       Redux slice and selectors (client state only)
  hooks/       business logic that combines queries and slice state
  containers/  call hooks; render exactly one of four views
  components/  presentational components; props in, callbacks out
  routes.tsx   RouteObject[] with React.lazy containers
  index.ts     public API
```

### 3.1 Data access layer

Only files in `api/` talk to the network, and they do it through RTK Query. Each feature adds its endpoints to one shared API object with `baseApi.injectEndpoints`. The feature owns its endpoints, and the application still has one cache, one middleware and one place that attaches the `Authorization` header. No component calls `fetch`.

```ts
// features/xapps/api/xappsApi.ts
revokeXApp: build.mutation<XApp, string>({
  query: (id) => ({ url: `/xapps/${encodeURIComponent(id)}/revoke`, method: 'POST' }),
  invalidatesTags: ['XApp', 'SecurityEvent', 'Notification'],
}),
```

### 3.2 Custom hooks as the business-logic layer

Logic that is not rendering lives in hooks:

- `useAuth` exposes the user, the role, `isAuthenticated` and `logout`.
- `useXAppFilters` splits the filters. The status goes to the server as a query parameter. The search text is debounced and applied on the client, because the list is small and a request per keystroke would add nothing.
- `useSecuritySummary(range)` combines the summary and timeline queries, computes totals by event type from the timeline, and gives one `refetchAll`. Each block keeps its own loading and error state, so a failed timeline does not hide the KPI tiles.
- `useNotifications(severities)` polls every 15 seconds, builds a stable cache key from the chosen severities, and skips the request with `skipToken` when every severity is muted.

These hooks can be tested without rendering anything, and the containers that call them stay short.

### 3.3 Container / Presenter

A container calls hooks, reads the store and passes plain props down. A presenter renders props and raises callbacks. For example, `XAppListContainer` loads the list and chooses the view, `XAppToolbar` draws the filters, and `XAppTable` draws the rows. Presenters import nothing from Redux or the router, so they can be reused or moved without changes.

Every container renders **exactly one** of four views: `Spinner`, `ErrorState` with a Retry button, `EmptyState`, or the presenter with data. The four components come from `shared/ui`, so every page looks and behaves the same when it loads, fails or has nothing to show. Error text always goes through `getErrorMessage(error)`, which reads the `{ message }` body of the mock API and falls back to the HTTP status.

### 3.4 Public API per feature

`index.ts` is the only file other code may import. It exports what the rest of the application needs and nothing more. For `xapps` that is the reducer, two selectors, two types and the routes. For `notifications` it is the reducer and the `NotificationBell` header widget. Containers, components and endpoints stay private, so they can be renamed or split without touching other folders.

### 3.5 Lazy routes

Each feature exports a `RouteObject[]` whose page elements are `React.lazy` containers. Vite therefore produces one chunk per page. Recharts, the largest dependency, is only in the dashboard chunk (about 119 KB gzipped). The login page does not download it. `AppLayout` wraps the outlet in `Suspense` with the shared `Spinner`.

## 4. State management and asynchronous flow

Each kind of state has exactly one home:

| State                                 | Home                         | Examples                                         |
| ------------------------------------- | ---------------------------- | ------------------------------------------------ |
| Server state                          | RTK Query cache (`state.api`) | xApp list and details, KPIs, timeline, alerts    |
| Client state shared across the app    | Redux slices                 | token, user and role; unread count               |
| Client state of one feature           | That feature's slice         | xApp filters, selected xApp, bell panel open      |
| Local, short-lived UI state           | `useState`                   | revoke confirmation step, unsaved permission edit |
| Rarely changing UI preference         | `ThemeContext`               | light or dark theme                              |

The store has five keys: `auth`, `xapps`, `notifications`, `settings` and `api`. Slices change only through reducers made by `createSlice`. Server data changes only through RTK Query mutations, which then refresh the affected queries. Redux DevTools shows every step in order: `xapps/statusFilterChanged`, `api/executeMutation/fulfilled`, the refetches that follow, and `session/ended` on logout.

**Loading, success and error.** RTK Query gives each query `isLoading`, `isFetching`, `isError`, `error`, `data` and `currentData`. The project uses `currentData` wherever the query argument can change: the xApp list when the status filter changes, the timeline when the range changes, and notifications when the severities change. `data` would keep showing the previous result under the new filter until the response arrives. `currentData` is empty in that window, so the container shows a spinner instead of rows that are wrong.

**Persistence.** The token and the settings are saved to `localStorage` by one `store.subscribe` in `app/store.ts`. It writes only when the value changes. Slices stay pure, and the side effect lives in one place.

### 4.1 Communication between independent features

Features never import each other. They communicate in four ways, all of them through the store or the composition root.

1. **Tag invalidation (the main scenario).** The tag types `XApp`, `SecurityEvent` and `Notification` are declared once, in `shared/api/baseApi.ts`. When an admin revokes an xApp, the mutation invalidates all three tags. RTK Query then refetches every mounted query that provides one of them: the xApp list and details, the dashboard KPIs and timeline, and the notification list behind the bell. The revoked xApp is shown as `revoked`, *Revoked xApps* and *Active alerts* go up, the timeline shows an `access_revoked` event, and the bell shows a new critical alert. `xapps` does not know that `security-events` or `notifications` exist.
2. **Shared action.** `sessionEnded` is a plain action in `shared/model`. `auth` dispatches it on logout, and `baseApi` dispatches it on any HTTP 401 except a failed login. Every slice resets in `extraReducers`, and a listener middleware in `app/store.ts` calls `baseApi.util.resetApiState()`. Nothing from the previous user stays in memory.
3. **Reading another slice through the store.** `xapps` must know whether the user is an admin. It reads `state.auth.role` with `useAppSelector`, the same way it would read any part of `RootState`. It does not import from `features/auth`.
4. **Wiring in the composition root.** The bell must show only the severities chosen in Settings. Instead of `notifications` importing `settings`, `app/layout/Header.tsx` reads `selectNotifySeverities` from the settings public API and passes the value as a prop: `<NotificationBell severities={severities} />`. The dependency is visible in one line of `app`.

**Polling** adds a fifth, time-based link. The mock API creates a new alert and a matching security event when 40 seconds or more have passed since the last one. The bell polls every 15 seconds, pauses while the window is unfocused, and shows new alerts without a reload.

## 5. Enforcing the rules

Rules that exist only in a document are broken under deadline pressure, so the boundaries are checked by tools.

- **ESLint boundary rule.** The assignment suggested `no-restricted-imports`. That rule matches import strings as patterns. With relative imports, the same file can be reached as `../auth/model/authSlice` or `../../features/auth/model/authSlice`, and a pattern cannot tell whether the importing file belongs to the same feature. The project therefore uses a 90-line local plugin, `eslint/feature-boundaries.js`. Its rule `boundaries/feature-imports` resolves each relative import to an absolute path, works out which layer and feature the source and target belong to, and reports three cases: a feature that reaches into another feature's internals, `app` code that imports anything other than `features/<name>/index.ts`, and `shared` code that imports any feature. It checks static imports, re-exports and dynamic `import()`. Test imports of each kind were added and failed `npm run lint` as expected, then were removed.
- **TypeScript in strict mode** (the default since TS 6, plus `noUnusedLocals` and `noUnusedParameters`) makes the contracts between layers explicit: endpoint argument and result types, props of every presenter, and the shape of `RootState`.
- **Prettier** removes formatting from code review. `eslint-config-prettier` turns off the ESLint rules that would conflict with it.
- **React hooks rules** (`eslint-plugin-react-hooks`) and **react-refresh** catch dependency mistakes and non-component exports in component files.

## 6. Scalability risks and mitigations

The architecture fits the current size well. These are the places where it will strain as the application grows, and what would be done about each.

**R1. The shared tag list couples features through strings.** Tag types live in `baseApi.ts`, and a mutation in one feature names tags that another feature provides. This is the mechanism that keeps features independent, but it is also an implicit contract. If `security-events` renamed its tag, the revoke scenario would stop refreshing the dashboard, and nothing would fail at compile time. *Mitigation:* keep tag types in the `tagTypes` tuple so that TypeScript rejects unknown names (already done), add an integration test for the revoke scenario, and document which feature provides which tag. With many features, consider domain events instead (see R3).

**R2. Over-invalidation.** `revokeXApp` invalidates whole tag types, not single ids. Every mounted query with `SecurityEvent` or `Notification` refetches. With three queries this costs nothing. With dozens of widgets it would create bursts of requests. *Mitigation:* invalidate by id where possible (permission updates already do this), use `onQueryStarted` with `updateQueryData` for optimistic patches, or move hot data to server push.

**R3. Hidden coupling through the store.** Reading `state.auth.role` from `xapps` avoids an import but still depends on the shape of another slice. If many features read each other's state this way, the store becomes a global variable with extra steps. *Mitigation:* put cross-cutting facts that many features need, such as the role, into `shared` selectors with a stable contract. Or let `app` pass them down as props, as the Header already does for settings. For reactions between features, prefer shared actions like `sessionEnded` or listener middleware over reading foreign state.

**R4. The composition root grows.** `store.ts`, `router.tsx` and `Header.tsx` list every feature by name. At 5 features this is clear. At 30 it becomes a merge-conflict hotspot. *Mitigation:* let each feature export a descriptor `{ reducer, routes, navItem, headerWidgets }` and have `app` loop over a registry. RTK 2's `combineSlices` with lazily injected slices would also let features that are code-split register their reducers on first load.

**R5. Polling does not scale with users.** Each open tab requests the notification list every 15 seconds. With thousands of analysts this is a constant load on the API and still has up to 15 seconds of latency. *Mitigation:* switch to Server-Sent Events or WebSockets and feed messages into the cache with `updateCachedData` in `onCacheEntryAdded`. The containers would not change.

**R6. Client-side search on a full list.** The xApp registry is fetched in one request and searched in the browser. That is fine for tens of xApps, not for thousands. *Mitigation:* move search and pagination to the server. `useXAppFilters` already separates server parameters from client filtering, so the change stays inside one hook and one endpoint.

**R7. `shared` becoming a dumping ground.** Every team will be tempted to put "just one helper" in `shared`. *Mitigation:* code review rule: something enters `shared` only when two features need it and it has no business meaning. Split `shared/ui` into its own package once it has its own release cycle.

**R8. No automated tests yet.** Correctness was checked with typecheck, lint, an endpoint smoke test of the mocks and manual browser runs. The architecture makes testing easy (pure presenters, hooks, MSW handlers that can run in Node), but the tests do not exist. *Mitigation:* the next step is Vitest with React Testing Library for presenters and hooks, plus one Playwright test for the revoke scenario against the same MSW handlers.

## 7. Comparison with an alternative

The most common alternative for a project of this size is a **layer-based ("by type") structure with React Context and `useEffect` data fetching**: top-level folders `components/`, `pages/`, `hooks/`, `services/`, `context/`, and one or several Context providers that hold fetched data.

| Criterion                     | Feature-based + Redux Toolkit / RTK Query (chosen)                              | Layer-based + Context + `useEffect` fetching                                              |
| ----------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Where a change lands          | Mostly in one feature folder                                                     | Spread over `pages/`, `components/`, `services/`, `context/`                              |
| Feature independence          | Enforced by the lint rule; features talk through the store                        | No natural boundary; any file can import any other                                       |
| Loading / error states        | Generated per query; one four-view rule in every container                         | Written by hand with `useState` per request; easy to forget the error branch             |
| Caching and deduplication     | Built in; two components using one query send one request                          | None by default; each mount refetches unless a cache is written by hand                  |
| Refresh after a mutation      | Declarative: the mutation lists the tags it invalidates                             | Imperative: the caller must know which other data to reload, so it must import it        |
| Cross-feature interaction     | Tags, shared actions, listener middleware: no imports between features              | Shared Context or prop drilling; the revoke button would need to know the dashboard      |
| Re-render behaviour           | `useSelector` re-renders only subscribers of the changed value                      | Every consumer of a Context re-renders when any part of its value changes               |
| Debugging                     | Redux DevTools: ordered action log, state diff, time travel                         | React DevTools only; no log of why the state changed                                     |
| Boilerplate and learning curve | Higher: slices, endpoints, tags, typed hooks                                     | Lower for a first screen; grows quickly with every new request                           |
| Bundle size                   | Adds Redux Toolkit, RTK Query and React Redux to the main chunk                     | No extra dependencies                                                                    |

The layer-based structure is quicker to start and is reasonable for a small app with two or three pages that never interact. This project needs the opposite: one action in `xapps` must update `security-events` and `notifications`. With Context and `useEffect`, the revoke handler would have to call the dashboard's and the bell's reload functions. That means importing them, which breaks feature independence, the first non-functional requirement. With RTK Query the dependency is a declaration on the mutation, and the receiving features do nothing special.

Two other alternatives were considered and rejected:

- **TanStack Query + Zustand.** This gives the same server-state benefits (cache, invalidation by query key) with less boilerplate. It was not chosen because the assignment requires Redux Toolkit, and because having server and client state in one store gives one DevTools timeline and lets slices react to API results with `addMatcher`. The notification slice uses this to keep `unreadCount` current after every poll.
- **Strict Feature-Sliced Design** (`app / pages / widgets / features / entities / shared`). FSD would move the domain types to `entities` and the header bell to `widgets`. With five features, the extra layers would add folders without solving a real problem. The current structure is FSD-compatible in spirit (layers, public API, downward imports), so the migration path is open if the app grows.

## 8. Justification of key decisions

**Redux Toolkit with RTK Query for all async data.** The grading focuses on async handling and predictable state. RTK Query produces loading, success and error states for every request without hand-written reducers, caches and deduplicates requests, and makes the cross-feature scenario declarative through tags. Keeping it inside the same store as the slices lets one tool (Redux DevTools) explain everything that happens.

**One `baseApi` with `injectEndpoints`.** Separate `createApi` instances per feature would each have their own cache, middleware and tags, so a mutation in `xapps` could not invalidate a query in `security-events`. One base API with injected endpoints keeps ownership per feature and one shared cache.

**Session handling in `shared`, not in `auth`.** If `sessionEnded` lived in `auth`, every slice that resets on logout would import `auth`. Placing the action in `shared` lets `auth` dispatch it and the other features react, without any dependency between them. The same action is dispatched on HTTP 401, so an expired token and a logout follow the same path.

**Context only for the theme.** The theme changes rarely, is needed by CSS more than by logic, and is not business state. A small `ThemeProvider` that sets `data-theme` on `<html>` is simpler than a slice and keeps the store for data that matters to the domain.

**MSW instead of a fake API module.** A fake `services/api.ts` returning promises would skip `fetch`, headers, status codes and serialization, which is exactly where real integration bugs happen. MSW runs in a service worker, so RTK Query sends real HTTP requests with a real `Authorization` header and receives real 401, 403, 409 and 500 responses. Moving to a real backend means turning the mocks off.

**Built-in error simulation.** Error states are part of the grade and must be shown in the demo. A Settings switch (`localStorage.mockFail`), the `?fail=1` parameter and the 10% random failure on the timeline make every `ErrorState` and Retry button reproducible on demand. Login ignores the switch, so it cannot lock the user out.

**Accessible, theme-aware charts.** Chart colours are CSS variables, so both themes work without re-rendering logic. The palette was checked for colour-vision deficiencies. Because three colours fall below 3:1 contrast on the light background, the bar chart labels its values and the timeline has a *Show table* button. Each event type keeps the same colour in both charts.

**Deviations from the assignment text.** The project uses React 19 instead of 18: it is the current stable version, and nothing in the code depends on the difference. TypeScript is pinned to 6.x because `typescript-eslint` does not yet support 7. The ESLint boundary check is a small custom rule instead of `no-restricted-imports`, for the reason given in section 5. The `settings` feature, listed as optional, was implemented because it shows a second cross-feature dependency resolved in the composition root.

## 9. Conclusion

The console meets the requirements of Assignment 1. Five features have the same internal shape and do not import each other. One store holds all state. Every request shows a loading, success or error view through the same four shared components. A single revoke in `xapps` visibly updates the dashboard and the notification bell through cache tags alone. The rules are enforced by a lint step rather than by convention. The main risks for growth are the string contract of shared tags, coarse invalidation, polling, and a composition root that lists every feature by name. Each has a known, local fix that does not change the overall structure, which is the main argument for the architecture.

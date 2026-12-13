# xApp Security Console

A single-page app that monitors the security of O-RAN xApps. It shows authentication attempts, permission changes, unauthorized API calls and security alerts. Built with a **feature-based architecture** on React + TypeScript + Redux Toolkit / RTK Query, with a mock backend served by MSW.

## Requirements

- Node.js `^20.19` or `>=22.12` (required by Vite 8)
- npm 10+

## Installation and running

```bash
npm install
npm run dev          # http://localhost:5173, the MSW mock API starts automatically in dev
```

Production build with mocks enabled (there is no real backend):

```bash
VITE_ENABLE_MOCKS=true npm run build
npm run preview
```

### Mock accounts

| Role    | Email               | Password     | Can edit permissions / revoke |
| ------- | ------------------- | ------------ | ----------------------------- |
| admin   | `admin@ran.lab`     | `admin123`   | yes                           |
| analyst | `analyst@ran.lab`   | `analyst123` | no (read-only, server returns 403) |

## Scripts

| Script                 | What it does                                  |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Vite dev server with MSW                      |
| `npm run build`        | `tsc -b` + production build                   |
| `npm run preview`      | Serves `dist/`                                |
| `npm run typecheck`    | `tsc -b` only                                 |
| `npm run lint`         | ESLint, including the feature-boundary rule   |
| `npm run lint:fix`     | ESLint with `--fix`                           |
| `npm run format`       | Prettier `--write`                            |
| `npm run format:check` | Prettier `--check`                            |

## Tech stack

React 19, TypeScript 6, Redux Toolkit 2 + RTK Query, React Router 7, Recharts 3, MSW 3, Vite 8, ESLint 10 + Prettier.

> The assignment mentions React 18. The project uses React 19, the current stable version. Nothing in the code depends on the difference. TypeScript stays on 6.x because `typescript-eslint` does not support TS 7 yet.

## Project structure

```
src/
├── app/                    # composition root: wires features together
│   ├── store.ts            # configureStore, listener middleware, localStorage persistence
│   ├── router.tsx          # route tree: public routes + ProtectedRoute → AppLayout
│   ├── providers.tsx       # Redux Provider → ThemeProvider → RouterProvider
│   ├── layout/             # AppLayout (Suspense), Header (NotificationBell), Sidebar
│   ├── pages/NotFound.tsx
│   └── styles.css          # CSS variables for light and dark themes
├── features/
│   ├── auth/               # login, session, profile, ProtectedRoute
│   ├── xapps/              # xApp list, details, permission editor, revoke
│   ├── security-events/    # dashboard: KPIs, timeline, events by type
│   ├── notifications/      # bell + dropdown, polling, mark as read
│   └── settings/           # theme, notification severities, error simulation
├── shared/                 # feature-agnostic building blocks
│   ├── api/baseApi.ts      # single RTK Query api (auth header, 401 → sessionEnded)
│   ├── model/sessionEnded.ts
│   ├── ui/                 # Button, Card, Spinner, ErrorState, EmptyState
│   ├── hooks/              # useAppDispatch, useAppSelector, useDebounce
│   ├── lib/                # formatters, date helpers, getErrorMessage
│   ├── theme/              # ThemeProvider / useTheme
│   └── types/              # domain types shared across features
├── mocks/                  # MSW: in-memory data + 10 handlers
└── main.tsx                # starts MSW (dev / VITE_ENABLE_MOCKS), then renders
```

Each feature has the same layout:

```
features/<name>/
├── api/          # endpoints injected into baseApi (injectEndpoints)
├── model/        # Redux slice + selectors
├── hooks/        # hooks that combine queries and slice state for containers
├── containers/   # call hooks; render exactly one of Spinner / ErrorState / EmptyState / presenter
├── components/   # presentational components, props only
├── routes.tsx    # RouteObject[] with React.lazy containers (code splitting per page)
└── index.ts      # public API: the only thing app/ may import
```

### Architectural rules (checked by ESLint)

`eslint/feature-boundaries.js` is a local plugin. Its rule `boundaries/feature-imports` resolves every relative import and reports:

- a feature that imports another feature's internals (anything other than `features/<x>` or `features/<x>/index`);
- `app/` code that imports `features/<x>/<anything but index>`;
- `shared/` code that imports any feature.

Features never import each other. They communicate **only through the store**. Examples:

- `sessionEnded` (in `shared/model`) is dispatched on logout and on any 401. Every slice resets on it in `extraReducers`, and a listener calls `baseApi.util.resetApiState()`.
- Revoking an xApp invalidates the `SecurityEvent` and `Notification` tags. The dashboard KPIs, the timeline and the notification bell then refetch without knowing about `xapps`.
- The `xapps` feature reads `state.auth.role` through `useAppSelector` and does not import `auth`.
- `app/layout/Header` reads `selectNotifySeverities` from `settings` and passes it to `<NotificationBell severities={…}/>` from `notifications`.

### Store shape

```ts
{
  auth:          { token, user, role },
  xapps:         { filters: { status, search }, selectedId },
  notifications: { isOpen, unreadCount },
  settings:      { notifySeverities, simulateErrors },
  api:           /* RTK Query cache */
}
```

## Mock API

The base path is `/api`. Every request is delayed by 300–800 ms. The token format is `mock-token-<userId>`.

| Method | Endpoint                          | Notes                                               |
| ------ | --------------------------------- | --------------------------------------------------- |
| POST   | `/api/auth/login`                 | returns `{ token, user }`                           |
| GET    | `/api/auth/me`                    | current user                                        |
| GET    | `/api/xapps?status=`              | list, optional status filter                        |
| GET    | `/api/xapps/:id`                  | details + auth attempts                             |
| PATCH  | `/api/xapps/:id/permissions`      | admin only, validated against the O-RAN permissions |
| POST   | `/api/xapps/:id/revoke`           | admin only, creates an event + critical notification |
| GET    | `/api/events/summary`             | KPIs for the last 24 h                              |
| GET    | `/api/events/timeline?range=6h\|24h` | hourly buckets per event type, fails ~10% of the time |
| GET    | `/api/notifications?severity=a,b` | generates a new notification every 40 s or more     |
| PATCH  | `/api/notifications/:id/read`     | mark as read                                        |

Status codes: a request without a token gets `401` (the app ends the session). An analyst calling a mutation gets `403`. Revoking an already revoked xApp gets `409`. Error bodies are `{ message }`.

## Demo scenario: revoke

1. Log in as `admin@ran.lab`. The dashboard shows the KPIs and charts.
2. Go to **xApps**, filter by status or search by name, and open an xApp.
3. Change its permissions and click **Save**. The list and the details update.
4. Click **Revoke** and confirm. Then check that:
   - the xApp status is `revoked` and its permissions are cleared;
   - on the **Dashboard**, *Revoked xApps* and *Active alerts* went up and the timeline shows an `access_revoked` event;
   - the **bell** shows a new critical notification. **Mark as read** lowers the badge count and *Active alerts*.
5. Log out and log in as `analyst@ran.lab`. The permission editor is read-only and the Revoke panel is hidden.

## Simulating errors

- **Settings → Simulate API errors** sets `localStorage.mockFail = '1'`. Every endpoint except login then returns `500`, and each block shows an `ErrorState` with a **Retry** button. Turn the switch off and click Retry to recover.
- You can also add `?fail=1` to a request URL, or wait for the timeline's random 10% failure.

## Redux DevTools

The store is created with `configureStore`, so DevTools is enabled in development. With the [Redux DevTools extension](https://github.com/reduxjs/redux-devtools) you can inspect:

- slice actions such as `xapps/statusFilterChanged`, `notifications/panelToggled`, `settings/severityToggled` and `session/ended`;
- RTK Query lifecycle actions (`api/executeQuery/pending|fulfilled|rejected`) and the cache under `state.api`, including tag invalidation after a revoke.

## Documentation

- [`docs/REPORT.md`](docs/REPORT.md) ([PDF](docs/REPORT.pdf)): technical report (patterns, state and async flow, scalability risks, comparison with an alternative, justification).
- [`docs/architecture.svg`](docs/architecture.svg) and [`docs/architecture.png`](docs/architecture.png): architecture diagram (layers, features, revoke flow).

![Architecture](docs/architecture.png)

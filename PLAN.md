# План: xApp Security Console — Assignment 1 (по этапам)

## Контекст
Задание описано в `xApp Security Console — Frontend Architecture (Assignment 1).md` в корне проекта
`/home/nadir/Projects/Advanced_Frontend/Assignment1`, дедлайн 16 дек 2026. Нужна SPA на React + TS + RTK/RTK Query + Vite + MSW:
4 обязательные фичи (auth, xapps, security-events, notifications) и опциональная settings,
10 мок-эндпоинтов, состояния loading/success/error, межфичевое взаимодействие только через стор.

Пользователь очищает контекст после каждого этапа, поэтому каждый этап самодостаточен.
Сразу после одобрения план копируется в `PLAN.md` в корне проекта. Новая сессия начинается с команды
«выполни этап N из PLAN.md». В конце этапа его чекбокс отмечается `[x]`, а в «Журнал» дописывается
1–3 строки о том, что сделано и какие решения приняты.

**Как начинать каждый этап:** прочитать `PLAN.md` (раздел «Общие соглашения» и свой этап) и только
те файлы, которые перечислены в этапе. Весь проект не перечитывать, документ задания — только если этап это требует.

## Общие соглашения (действуют во всех этапах)
- Стек: React 19, TS ~6.0 (на 7 откатываться нельзя: typescript-eslint его не поддерживает), RTK 2, react-router-dom 7, msw 3 (`http`, `HttpResponse`, `delay` из `msw`; `setupWorker` из `msw/browser`), recharts 3, ESLint 10 + Prettier.
- Импорты только относительные, алиасов нет. Фича импортирует только `shared/*` и свои файлы. `app/` импортирует фичи только через `features/<x>/index.ts`. `shared/` не импортирует фичи (исключение — type-импорт `RootState/AppDispatch` в `shared/hooks`).
- Внутри фичи: `api/` (эндпоинты через `baseApi.injectEndpoints`) → `model/` (slice) → `hooks/` → `containers/` (вызывают хуки, рендерят ровно одно из: Spinner / ErrorState+Retry / EmptyState / presenter) → `components/` (только props) → `routes.tsx` (`RouteObject[]`, контейнеры через `React.lazy`) → `index.ts` (public API).
- Ошибки показываются через `getErrorMessage(error)` из `shared/lib`.
- Shared (готово): `shared/types` (Role `analyst|admin`, Severity + `SEVERITIES`, User, XApp, XAppStatus + `XAPP_STATUSES`, `ALL_PERMISSIONS`/Permission, AuthAttempt, XAppDetails, EventType + `EVENT_TYPES` (`auth_failure|unauthorized_call|anomaly|access_revoked`), SecuritySummary {failedAuth24h, blockedCalls24h, anomalies24h, activeAlerts, revokedXApps}, TimelineRange `6h|24h`, TimelinePoint {bucket, ...counts}, AppNotification {id, severity, message, createdAt, read}); `shared/model/sessionEnded.ts`; `shared/api/baseApi.ts` (reducerPath `api`, tagTypes `XApp|SecurityEvent|Notification`, Bearer из `state.auth.token`, при 401 (кроме `login`) диспатчит `sessionEnded`); `shared/ui` (Button{variant}, Card{title,actions}, Spinner, ErrorState{title,message,onRetry}, EmptyState); `shared/hooks` (useAppDispatch, useAppSelector, useDebounce); `shared/lib` (formatNumber, capitalize, humanize, getErrorMessage, formatDateTime, formatHour, timeAgo); `shared/theme/ThemeContext.tsx` (ThemeProvider, useTheme).
- Форма стора: `auth {token,user,role}`, `xapps {filters:{status:'all'|XAppStatus, search}, selectedId}`, `notifications {isOpen, unreadCount}`, `settings {notifySeverities: Severity[], simulateErrors: boolean}`, `api`. Каждый слайс сбрасывается по `sessionEnded` в `extraReducers`.
- Мок-API: базовый путь `/api`, задержка 300–800 мс, токен `mock-token-<userId>`, без токена 401, analyst на мутациях получает 403. Ошибка 500 возвращается при `?fail=1` или `localStorage.mockFail === '1'`, а также в 10% случаев на timeline. Аккаунты: `admin@ran.lab/admin123` (admin), `analyst@ran.lab/analyst123` (analyst).
- Проверка в конце каждого этапа: `npx tsc -b` (или `npm run typecheck`, когда скрипт появится) без ошибок.

## Этапы

### [x] Этап 0 — скелет и shared (сделано)
Vite-проект, зависимости, `public/mockServiceWorker.js`, дерево папок с пустыми файлами, shared-слой целиком.

### [x] Этап 1 — мок-API (`src/mocks`)
Читать: `src/shared/types/index.ts`, раздел «Mock API contract» документа задания.
- `data/`: `users.ts`, `xapps.ts` (8 xApps с O-RAN permissions и сгенерированными authAttempts), `events.ts` (события за 24 ч, детерминированный PRNG mulberry32), `notifications.ts`. Изменяемые массивы в памяти.
- `handlers/` + `handlers/index.ts`: общие хелперы `withDelay`, `requireUser(request)` (401/403), `maybeFail`. Все 10 эндпоинтов: auth (login, me), xapps (list `?status=`, details, PATCH permissions с валидацией по ALL_PERMISSIONS, POST revoke: status `revoked`, permissions `[]`, плюс событие `access_revoked` и critical-уведомление), events (summary, timeline `?range=6h|24h`, почасовые бакеты по EVENT_TYPES, 10% fail), notifications (list с опциональным `?severity=a,b`; если с прошлой генерации прошло больше 40 с, добавляется новое уведомление и событие; PATCH `:id/read`).
- `browser.ts`: `export const worker = setupWorker(...handlers)`.

### [x] Этап 2 — фича auth + app-слой (store, router, providers, layout, main, стили)
Читать: `shared/api/baseApi.ts`, `shared/model/sessionEnded.ts`, `shared/ui/index.ts`.
- auth: `authApi` (login mutation, getMe query → `/auth/me`), `authSlice` (token из localStorage; matchers login/getMe; `logout` = `sessionEnded`), `useAuth`, LoginForm/LoginPageContainer (редирект на `from`), ProfileCard/ProfileContainer, `ProtectedRoute` в `routes.tsx` (без токена → /login; восстанавливает user через getMe; опционально `roles`), экспорты `authPublicRoutes`, `authRoutes`.
- `app/store.ts`: configureStore; listener middleware: `sessionEnded` → `baseApi.util.resetApiState()`; subscribe сохраняет token в localStorage. Экспорт RootState, AppDispatch. Пока подключить только редьюсеры auth и api, остальные добавят следующие этапы.
- `app/router.tsx`: `/login`, далее защищённая ветка ProtectedRoute → AppLayout: `/` → `/dashboard`, сюда же маршруты фич, 404. Для ещё не готовых фич временные заглушки.
- `app/providers.tsx` (Redux Provider → ThemeProvider → RouterProvider), `app/layout/` (AppLayout с Suspense; Header: имя, роль, Logout, переключатель темы, место под NotificationBell; Sidebar: Dashboard, xApps, Profile, Settings).
- `app/styles.css`: CSS-переменные для светлой и тёмной темы, layout, card, btn, table, badge, state, spinner, form.
- `main.tsx`: если DEV или `VITE_ENABLE_MOCKS === 'true'`, сначала `await worker.start({ onUnhandledRequest: 'bypass' })`, затем рендер.
- Проверка: `npm run dev` поднимается, логин и логаут работают, профиль загружается.

### [x] Этап 3 — фича xapps
Читать: `app/store.ts`, `app/router.tsx`, `features/auth/routes.tsx` (как образец).
- `xappsApi`: getXApps(status?) с тегом `{type:'XApp', id:'LIST'}` и тегами по id; getXApp(id); updatePermissions({id, permissions}) инвалидирует XApp; revokeXApp(id) инвалидирует `XApp`, `SecurityEvent`, `Notification`.
- `xappsSlice` + `useXAppFilters` (status уходит на сервер, search с debounce фильтрует на клиенте).
- XAppListContainer + XAppTable (поиск, фильтр по статусу, строки ведут на `/xapps/:id`), XAppDetailsContainer (инфо, XAppStatusBadge, PermissionEditor с чекбоксами и Save, Revoke с подтверждением, таблица authAttempts). Только admin может редактировать: роль читается из стора `state.auth.role` через useAppSelector, импорта из auth нет.
- Подключить редьюсер в store и маршруты в router.

### [x] Этап 4 — фича security-events (dashboard)
Сначала загрузить скилл `dataviz`. Читать: `app/router.tsx`, `features/xapps/routes.tsx`.
- `eventsApi`: getSummary, getTimeline(range); оба providesTags `SecurityEvent`.
- `useSecuritySummary(range)`: объединяет запросы, считает byType из timeline, общий refetch.
- DashboardContainer (переключатель 6h/24h, каждый блок со своим состоянием загрузки и ошибки), KpiTile ×5, EventsTimelineChart (Recharts stacked area), EventsByTypeChart (bar). Цвета графиков через CSS-переменные, чтобы работали обе темы.
- Подключить `/dashboard`.

### [x] Этап 5 — notifications + settings
Читать: `app/store.ts`, `app/layout/Header.tsx`, `app/router.tsx`.
- notifications: `notificationsApi` (getNotifications(severities?) с `?severity=`; markRead инвалидирует Notification), slice (isOpen, unreadCount через matcher), `useNotifications(severities)` с `pollingInterval: 15000`, NotificationBell (бейдж + dropdown), NotificationList (Mark as read). Экспортировать NotificationBell и редьюсер.
- settings: `settingsSlice` (notifySeverities, simulateErrors; начальные значения из localStorage, сохраняются через subscribe в store), SettingsForm/SettingsContainer (тема через useTheme, чекбоксы severity, переключатель Simulate API errors пишет `localStorage.mockFail`), маршрут `/settings`.
- Header: `app` берёт `selectNotifySeverities` из settings index и передаёт severities в `<NotificationBell severities=…/>`. Так фичи не импортируют друг друга.
- Убрать временные заглушки маршрутов.

### [x] Этап 6 — ESLint-границы, Prettier, README, финальная проверка
Читать: `package.json`.
- `eslint.config.js`: @eslint/js + typescript-eslint + react-hooks + react-refresh + eslint-config-prettier + локальный плагин `boundaries/feature-imports`. Правило резолвит относительный импорт через `path.resolve(dirname(filename), source)`: фича → чужая фича, если это не корень или `index` чужой фичи; app → `features/x/<не index>`; shared → features.
- `.prettierrc`, `.prettierignore`; скрипты `lint`, `format`, `typecheck`.
- `README.md`: требования, установка, запуск, скрипты, структура, аккаунты, демо-сценарий revoke, симуляция ошибок, Redux DevTools.
- Проверка: `npm run typecheck && npm run lint && npm run build`; временный кросс-фичевый импорт должен валить lint (потом удалить). Полный прогон в браузере: логин admin → dashboard → xApps (фильтр, поиск) → детали → permissions → Revoke (обновились KPI, график и колокольчик) → mark read → settings (тема, severity, mockFail → ErrorState → Retry) → логин analyst (редактирование отключено) → logout.

### [x] Этап 7 (по желанию) — технический отчёт на 5–7 страниц и экспорт диаграммы
Делается только по отдельной просьбе.

## Журнал
- Этап 0: TS откатан на ~6.0, oxlint заменён на ESLint, React 19 вместо 18 из документа (упомянуть в README).
- Этап 1: мок-API готов, все 10 эндпоинтов прогнаны smoke-тестом через msw/node. Тело ошибок `{message}` (его читает getErrorMessage). Хелперы лежат в `handlers/utils.ts`, PRNG в `data/prng.ts`. Login игнорирует `localStorage.mockFail`, чтобы тумблер не блокировал вход. Повторный revoke и PATCH прав у revoked xApp дают 409. `activeAlerts` = непрочитанные high/critical. Ошибки tsc в `shared/hooks` (нет `app/store`) уйдут на этапе 2.
- Этап 2: auth + app-слой готовы, `tsc -b` и `vite build` проходят. `ProtectedRoute` вынесен в `features/auth/containers/ProtectedRoute.tsx`, чтобы `routes.tsx` содержал только данные (react-refresh). Временные страницы лежат в `app/pages/Placeholder.tsx` (убрать на этапе 5), там же `NotFound.tsx`. В MSW 3 опция называется `onUnhandledFrame`, а не `onUnhandledRequest`. Моки подключаются динамическим импортом. `useAuth()` отдаёт {token,user,role,isAuthenticated,logout}, ключ localStorage — `TOKEN_STORAGE_KEY`.
- Этап 3: фича xapps готова, `tsc -b` и `vite build` проходят, в браузере не проверялось. Кроме компонентов из плана добавлены XAppToolbar, XAppInfo, RevokePanel (подтверждение в два шага, без `window.confirm`) и AuthAttemptsTable. Список берёт `currentData`, чтобы при смене статуса не мелькали старые строки. PermissionEditor пересоздаётся через `key` при изменении прав. Мутация прав инвалидирует теги по id и `LIST`. Слайс экспортирует селекторы `selectXAppFilters` и `selectSelectedXAppId`. Временная заглушка `xapps/*` удалена из router.
- Этап 4: dashboard готов, `tsc -b` и `vite build` проходят, проверен в браузере (Playwright, обе темы, тултип, 6h/24h, ошибок в консоли нет). `--chart-1..4` заменены на палитру, прошедшую CVD-валидатор dataviz. В светлой теме у трёх цветов контраст ниже 3:1, поэтому на столбцах есть подписи значений, а на таймлайне — кнопка Show table. Цвет закреплён за типом события (`components/eventColors.ts`). Добавлен RangeSwitch. KPI всегда за 24 ч, диапазон влияет только на графики. Таймлайн берёт `currentData`.
- Этап 5: notifications и settings готовы, `tsc -b` и `vite build` проходят, проверено в браузере через Playwright (бейдж, mark read, Escape, фильтр severity, mockFail → ErrorState, logout). Колокольчик экспортируется как `NotificationBell` (это `containers/NotificationBellContainer`). markRead инвалидирует ещё и `SecurityEvent`, потому что activeAlerts считает непрочитанные. Если все severity выключены, запрос пропускается через skipToken. Settings хранятся в `features/settings/model/storage.ts` (`saveSettings` вызывается из subscribe в store). По `sessionEnded` сбрасывается только simulateErrors, severity сохраняются. Заглушка `Placeholder.tsx` удалена.
- Этап 6: ESLint (flat config, `defineConfig`) с локальным плагином `eslint/feature-boundaries.js`, Prettier (singleQuote, printWidth 100), весь код отформатирован, скрипты `typecheck/lint/lint:fix/format/format:check`. `react-refresh/only-export-components` отключено для `features/*/routes.tsx`, потому что это модули с данными. Пробные кросс-фичевые импорты (feature→feature internals, app→deep, shared→feature) валят lint, после проверки удалены. README переписан. `typecheck`, `lint`, `format:check` и `build` проходят. Полный сценарий проверен в браузере через Playwright: KPI и колокольчик обновляются после revoke, у analyst редактор только для чтения, а Revoke скрыт.
- Этап 7: отчёт `docs/REPORT.md` (англ., ~3700 слов, 9 разделов: паттерны, state/async, 4 способа связи фич, enforcement, 8 рисков масштабирования, сравнение с layer-based + Context/useEffect, обоснование решений) и `docs/REPORT.pdf` (7 стр. A4, собран через marked + headless Chrome). Диаграмма `docs/architecture.svg` + `architecture.png` (2x), ссылки добавлены в конец README.

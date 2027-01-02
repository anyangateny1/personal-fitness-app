# Milestone 1 Specification: Backend, Authentication & App Shell

> **Branch**: `feat/backend-auth-shell` **Architecture Baseline**:
> [architecture.md](../architecture/architecture.md),
> [data-model.md](../architecture/data-model.md),
> [sign-in.puml](../architecture/sequences/sign-in.puml),
> [component-web-app.puml](../architecture/c4/component-web-app.puml).

## 1. Objective

Stand up the local and cloud AWS Amplify Gen 3 backend (`ap-southeast-2`), enforce single-user
Google OAuth authentication (with a deterministic local-only test user for Playwright and CI),
create the thin typed PostgREST Data Client with Zod boundary validation, and ship the mobile-first
navigation shell and `/settings` preference management page.

## 2. Database Schema & Generated Types

### 2.1 Migration (`migrations/20270102113000_user_preference.sql`)

Amplify Gen 3 migrations require the `YYYYMMDDHHMMSS_<description>.sql` filename convention.
`migrations/20270102113000_user_preference.sql` creates `public.user_preference`:

| Column                 | PostgreSQL Type | Constraints & Default                                                         |
| ---------------------- | --------------- | ----------------------------------------------------------------------------- |
| `user_id`              | `TEXT`          | `PRIMARY KEY DEFAULT auth.uid() REFERENCES auth."user"(id) ON DELETE CASCADE` |
| `weight_unit`          | `TEXT`          | `NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg', 'lb'))`                   |
| `distance_unit`        | `TEXT`          | `NOT NULL DEFAULT 'km' CHECK (distance_unit IN ('km', 'mi'))`                 |
| `effort_scale`         | `TEXT`          | `NOT NULL DEFAULT 'rpe' CHECK (effort_scale IN ('rpe', 'rir'))`               |
| `default_rest_seconds` | `INTEGER`       | `NOT NULL DEFAULT 120 CHECK (default_rest_seconds >= 0)`                      |
| `barbell_weight_kg`    | `NUMERIC`       | `NOT NULL DEFAULT 20 CHECK (barbell_weight_kg > 0)`                           |
| `created_at`           | `TIMESTAMPTZ`   | `NOT NULL DEFAULT now()`                                                      |
| `updated_at`           | `TIMESTAMPTZ`   | `NOT NULL DEFAULT now()`                                                      |

Row-Level Security (RLS) is enabled on `public.user_preference` with explicit `SELECT`, `INSERT`,
`UPDATE`, and `DELETE` policies for the `authenticated` role enforcing
`(SELECT auth.uid()) = user_id` (including `WITH CHECK` on `INSERT` and `UPDATE`), plus
`GRANT SELECT, INSERT, UPDATE, DELETE` to `authenticated`.

### 2.2 Generated Types (`src/types/db.types.ts`)

`src/types/db.types.ts` is generated via
`aws amplifygen3 local gen-types --output-file src/types/db.types.ts` and must not be hand-edited.

## 3. Environment Configuration (`src/lib/env.ts`)

### 3.1 Public Environment (`parsePublicEnv` & `env`)

Preserve existing behaviour for `NEXT_PUBLIC_APP_NAME` (default `"Gym Tracker"`),
`NEXT_PUBLIC_APP_URL` (default `"http://localhost:3000"`), and `NEXT_PUBLIC_AWS_REGION` (default
`"ap-southeast-2"`).

### 3.2 Server Environment (`parseServerEnv` & `getServerEnv`)

`parseServerEnv(raw)` validates server-side environment variables with Zod and throws a descriptive
`Error` prefixed with `"Invalid server environment variables:"` when invalid:

- `AMPLIFY_BACKEND_URL`: valid URL string, defaulting to `"http://localhost:3001"`.
- `AMPLIFY_BACKEND_PUBLISHABLE_KEY`: non-empty trimmed string, defaulting to `"hpk_v1.local"`.
- `AUTH_ALLOWED_EMAIL`: optional trimmed, lowercased email string (blank strings treated as
  `undefined`; malformed non-empty strings fail validation).
- `ENABLE_LOCAL_TEST_AUTH`: boolean parsed strictly as `raw["ENABLE_LOCAL_TEST_AUTH"] === "true"`
  (defaults to `false`).

### 3.3 Loopback & Local Test Auth Guard (`isLoopbackUrl` & `isLocalTestAuthEnabled`)

- `isLoopbackUrl(rawUrl)`: returns `true` **only** when `rawUrl` parses as an `http:` or `https:`
  URL whose hostname is `localhost`, `127.0.0.1`, `[::1]` / `::1`, or a `*.localhost` subdomain.
  Returns `false` for all other hosts or malformed URLs.
- `isLocalTestAuthEnabled(serverEnv, appUrl?)`: returns `true` **only** when:
  1. `serverEnv.ENABLE_LOCAL_TEST_AUTH === true`, **and**
  2. `isLoopbackUrl(serverEnv.AMPLIFY_BACKEND_URL)` is `true`, **and**
  3. if `appUrl` is supplied, `isLoopbackUrl(appUrl)` is `true`.

Local credential sign-in is therefore impossible on deployed cloud environments even if
`ENABLE_LOCAL_TEST_AUTH` were misconfigured.

## 4. Shared Error Types (`src/lib/errors.ts`)

- `NotImplementedError`: thrown by unimplemented stubs prior to Task 3.
- `AuthError`: carries `code: AuthErrorCode`
  (`"UNAUTHENTICATED" | "FORBIDDEN" | "INVALID_CREDENTIALS" | "OAUTH_FAILED" | "LOCAL_AUTH_DISABLED" | "CONFIG_ERROR" | "UNKNOWN"`)
  and `status: number`.
- `DataClientError`: carries `code: DataClientErrorCode`
  (`"UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "VALIDATION_ERROR" | "NETWORK_ERROR" | "UNKNOWN"`),
  optional `status?: number`, optional `requestId?: string`, and optional `cause?: unknown`.

## 5. Authentication & Single-User Allowlist (`src/lib/auth/`)

### 5.1 Owner Allowlist (`src/lib/auth/allowlist.ts`)

- `normaliseEmail(email)`: trims leading/trailing whitespace and converts to lowercase.
- `isOwnerEmail(email, allowedEmail)`: returns `true` only when both `email` and `allowedEmail` are
  non-empty after trimming and match case-insensitively. Fails closed (`false`) whenever
  `allowedEmail` is `undefined`, `null`, or blank.

### 5.2 Session & Route Guard Evaluation (`src/lib/auth/session.ts`)

- `evaluateRouteAccess(session, allowedEmail)`: pure decision helper:
  - `session === null` → `{ status: "unauthenticated" }`
  - `isOwnerEmail(session.user.email, allowedEmail)` → `{ status: "authenticated", session }`
  - otherwise → `{ status: "forbidden", user: session.user }`
- `getServerSession(cookieSource?)`: reads the active session on the server via
  `@aws-amplifygen3/auth-js/server` (`createServerAuth`), passing `baseUrl`
  (`${AMPLIFY_BACKEND_URL}/auth`), `publishableKey`, incoming cookies, and
  `secureCookies: appUrl.startsWith("https://")` (ensuring compatibility with Mobile Safari WebKit
  over `http://localhost`). Returns `AuthSession | null`
  (`{ accessToken, user: { id, email, name } }`).
- `requireOwnerSession(cookieSource?)`: resolves `getServerSession()` and evaluates
  `evaluateRouteAccess()`:
  - `"unauthenticated"` → redirects to `/sign-in`.
  - `"forbidden"` → redirects to `/access-denied`.
  - `"authenticated"` → returns `AuthSession`.

### 5.3 Browser Auth Client (`src/lib/auth/client.ts`)

- `createBrowserAuthClient({ backendUrl, publishableKey })`: instantiates
  `@aws-amplifygen3/backend-client-js` with `{ auth: { sessionStore: "cookie" } }` so both same-host
  local dev and cross-host Amplify Hosting share session cookies with Next.js SSR.
- `signInWithGoogle(client, callbackUrl?)`: calls
  `client.auth.signIn.social({ provider: "google", callbackURL })`, returning the Google
  authorisation URL or throwing `AuthError` (`code: "OAUTH_FAILED"`).
- `signInWithLocalCredentials(client, { email, password })`: calls
  `client.auth.signIn.email({ email, password })`, throwing `AuthError`
  (`code: "INVALID_CREDENTIALS"`) on failure.
- `signOutUser(client)`: calls `client.auth.signOut()`, throwing `AuthError` on failure.

### 5.4 Local-Only Seeded Test Users

`tools/local/seed-test-users.mjs` (`npm run local:seed-users`) idempotently creates two verified
local-only accounts in the local Better Auth container:

- Owner test user: `e2e-owner@gym-tracker.local` (password `GymTrackerTest!123` unless overridden
  via `LOCAL_TEST_USER_PASSWORD`)
- Non-owner test user: `e2e-intruder@gym-tracker.local` (same password)

Public email/password sign-up is disabled in `amplify.jsonc` (`disableSignUp: true`).

### 5.5 Auth Routes & Status Codes

- `/sign-in`:
  - Renders heading `"Sign in to Gym Tracker"` (`<h1>`), explanatory copy, and a primary button
    labelled `"Sign in with Google"`.
  - When `isLocalTestAuthEnabled(...)` is `true`, renders a `"Local Test Sign In"` section with:
    - Email input labelled `"Email"`
    - Password input labelled `"Password"`
    - Submit button labelled `"Sign in with test account"`
    - Error feedback (`role="alert"`) on invalid credentials.
  - When `isLocalTestAuthEnabled(...)` is `false`, the local test form must not be rendered in the
    DOM.
  - Authenticated owner visitors navigating to `/sign-in` are redirected to `/`.
- `/access-denied`:
  - Responds with **HTTP 403 Forbidden** (using Next.js `forbidden()` + `src/app/forbidden.tsx` with
    `experimental.authInterrupts: true`).
  - Displays heading `"Access denied"` (`<h1>`), explains that this application is restricted to the
    authorised owner account, and provides a `"Sign out"` button (clearing the session and
    navigating to `/sign-in`).
- Protected application routes (`/`, `/routines`, `/exercises`, `/analytics`, `/settings`):
  - Unauthenticated requests redirect to `/sign-in`.
  - Authenticated non-owner requests redirect to `/access-denied` (HTTP 403).

## 6. Thin Typed Data Client (`src/lib/data-client.ts`)

- `createDataClient({ backendUrl, publishableKey, accessToken, fetch? })`: creates a typed
  `BackendClient<Database>` using `webTokenProvider: () => accessToken` so every PostgREST request
  executes under the `authenticated` PostgreSQL role subject to RLS.
- `parseBoundaryData(schema, rawData, context)`: validates raw PostgREST payloads with Zod. On
  failure, throws `DataClientError` with `code: "VALIDATION_ERROR"` and an informative message
  naming `context`.
- `mapPostgrestError(error, context)`: maps PostgREST / HTTP / network errors to `DataClientError`:
  - HTTP `401` or code `PGRST301` / `invalid_credential` → `"UNAUTHENTICATED"`
  - HTTP `403` or PostgreSQL code `42501` → `"FORBIDDEN"`
  - HTTP `404` or code `PGRST116` → `"NOT_FOUND"`
  - HTTP `409` or PostgreSQL code `23505` → `"CONFLICT"`
  - HTTP `400` / `422` or PostgreSQL `22*` / `23514` / `23502` → `"VALIDATION_ERROR"`
  - Status `0` / network failure → `"NETWORK_ERROR"`
  - Anything else → `"UNKNOWN"` Preserves `status` and `requestId` when available.
- `executeValidatedQuery(operation, schema, context)`: awaits `{ data, error }`, throws
  `mapPostgrestError(error, context)` if `error` is present, and returns
  `parseBoundaryData(schema, data, context)`.
- `executeValidatedNullableQuery(operation, schema, context)`: same as `executeValidatedQuery`,
  except returns `null` when `error` is `null` and `data` is `null`.

## 7. User Preferences & `/settings` (`src/features/settings/`)

### 7.1 Schemas, Defaults & Barbell Presets (`src/features/settings/schemas.ts`)

- `WEIGHT_UNITS = ["kg", "lb"] as const`
- `DISTANCE_UNITS = ["km", "mi"] as const`
- `EFFORT_SCALES = ["rpe", "rir"] as const`
- `BARBELL_PRESETS`:
  - `{ label: "20 kg", weightKg: 20 }`
  - `{ label: "15 kg", weightKg: 15 }`
  - `{ label: "45 lb", weightKg: 20.41 }` (canonical kg equivalent of 45 lb rounded to 2 d.p.)
- `DEFAULT_USER_PREFERENCES`:
  - `weightUnit: "kg"`
  - `distanceUnit: "km"`
  - `effortScale: "rpe"`
  - `defaultRestSeconds: 120`
  - `barbellWeightKg: 20`
- Validation invariants (`userPreferencesSchema` / `updateUserPreferencesInputSchema`):
  - `weightUnit`: `"kg" | "lb"`
  - `distanceUnit`: `"km" | "mi"`
  - `effortScale`: `"rpe" | "rir"`
  - `defaultRestSeconds`: integer `0 <= n <= 3600`
  - `barbellWeightKg`: finite number `0 < n <= 100`
- Pure mappers:
  - `mapRowToUserPreferences(row)` converts snake_case `user_preference` row to `UserPreferences`.
  - `mapPreferencesToInsertRow(userId, input)` validates `input` and produces the snake_case upsert
    payload for `user_preference`.

### 7.2 Data Access (`src/features/settings/data.ts`)

- `getUserPreferences(client, userId)`: queries `user_preference` by `user_id` using
  `executeValidatedNullableQuery`; returns `DEFAULT_USER_PREFERENCES` when no row exists.
- `saveUserPreferences(client, userId, input)`: validates `input` with Zod, upserts into
  `user_preference` (`onConflict: "user_id"`), selects the persisted row, validates with
  `userPreferenceRowSchema`, and returns `UserPreferences`.

### 7.3 `/settings` Page UI (`src/app/settings/page.tsx`)

- Protected owner route.
- Displays heading `"Settings"` (`<h1>`).
- Controls with accessible labels and mobile-friendly touch targets (`>= 44×44 px`):
  - `"Weight unit"` group: `"Kilograms (kg)"` (`kg`), `"Pounds (lb)"` (`lb`)
  - `"Distance unit"` group: `"Kilometres (km)"` (`km`), `"Miles (mi)"` (`mi`)
  - `"Effort scale"` group: `"RPE"` (`rpe`), `"RIR"` (`rir`)
  - `"Default rest timer (seconds)"` numeric input (`0`–`3600`)
  - `"Default barbell weight (kg)"` numeric input (`> 0`–`100`) accompanied by quick preset buttons
    labelled `"20 kg"`, `"15 kg"`, and `"45 lb"`
  - Submit button labelled `"Save settings"`
- Feedback:
  - Displays `role="status"` containing `"Settings saved"` after successful persistence.
  - Displays `role="alert"` on validation or save failure without crashing.
- Reloading `/settings` displays the persisted values from PostgreSQL.

## 8. Mobile-First Navigation Shell (`src/components/layout/app-shell.tsx`)

### 8.1 Primary Navigation Items (`PRIMARY_NAV_ITEMS`)

| Label       | Route        | Icon (Lucide)   |
| ----------- | ------------ | --------------- |
| `Today`     | `/`          | `Dumbbell`      |
| `Routines`  | `/routines`  | `CalendarRange` |
| `Exercises` | `/exercises` | `ListChecks`    |
| `Analytics` | `/analytics` | `BarChart3`     |

Placeholder protected pages exist at `/routines`, `/exercises`, and `/analytics` so every tab
renders cleanly with a descriptive heading (ready for Milestones 2, 3, and 6).

### 8.2 Layout & Accessibility Requirements

- **Crisp utilitarian aesthetic**: high-contrast monochrome surfaces with subtle accent styling in
  both light and dark themes.
- **Mobile (`< md`)**:
  - Sticky top header (`<header>`) with brand link (`Gym Tracker`), `"Settings"` link (`/settings`),
    `ThemeToggle`, and `"Sign out"` button (when authenticated).
  - Fixed bottom navigation bar (`<nav aria-label="Primary navigation">`) displaying all 4 primary
    items with `>= 44×44 px` touch targets and `aria-current="page"` on the active destination.
  - `<main>` reserves bottom clearance (`pb-24 md:pb-12`) so content is never covered by the bottom
    bar.
- **Desktop (`>= md`)**:
  - Sticky top header includes inline horizontal navigation
    (`<nav aria-label="Primary navigation">`) for all 4 items with `aria-current="page"` on the
    active destination, plus `"Settings"` link, `ThemeToggle`, and `"Sign out"` button.
  - Mobile bottom bar is hidden at desktop widths.
- **Auth screens (`/sign-in`, `/access-denied`)**:
  - Render without primary navigation tabs or `"Sign out"` button in the header/bottom bar while
    retaining `ThemeToggle`.
- **Responsive integrity**: Zero horizontal overflow
  (`document.documentElement.scrollWidth <= window.innerWidth`) on Desktop Chrome and Mobile Safari
  (iPhone 15) across all routes.

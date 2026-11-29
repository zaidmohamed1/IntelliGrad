# Doctor & TA Portal (`src/portal`)

A self-contained copy of **Login**, **Registration**, the **Doctor** section and the **TA** section,
served as its own page at **`/portal`** (entry: `portal/index.html` → `src/portal/main.tsx`).

The original app (`index.html` → `src/main.tsx`) is unchanged.

## What is copied vs. shared

| Copied into `src/portal` (own files)             | Shared with the main app (imported via `@/`)          |
|--------------------------------------------------|-------------------------------------------------------|
| `pages/auth/*` — sign in, forgot/reset password, registration steps | `context/AuthContext`, `context/ThemeContext` — same session |
| `pages/doctor-ta/*` — dashboard, requests, calendar, chats, Doctor↔TA chat, notifications, profile | `store/*` — same data, actions and selectors |
| `layouts/AuthLayout`, `layouts/PortalShell`      | `services/authApi` — same backend endpoints (`VITE_API_URL`) |
| `routes/*` — paths, guards, adapters, route tree | `services/socket` — same Socket.IO client (`VITE_SOCKET_URL`) |
|                                                  | `components/*`, `utils/*`, `data/*`, `types`, `index.css` |

Nothing in the backend or data layer is duplicated. Signing in on `/portal` also signs you in to the
main app (and vice versa), because both use the same `AuthProvider` storage.

## Routes (all under `/portal`)

| URL | Page | Who |
|---|---|---|
| `/portal/signin`, `/portal/forgot-password`, `/portal/reset-password` | Login | Signed out |
| `/portal/register` → `/basic` → `/academic` → `/interests` → `/review` → `/success` | Registration (Doctor or TA) | Signed out |
| `/portal/dashboard`, `/portal/profile`, `/portal/notifications` | Doctor / TA dashboard | Doctor or TA |
| `/portal/supervisor/requests`, `/calendar`, `/chats`, `/chats/:teamId`, `/doctor-ta-chat` | Doctor & TA sections | Doctor or TA |
| `/portal/supervisor/chats/:teamId/leader` | Private chat with team leader | TA only |

A signed-in account that is not a Doctor or TA sees a notice with a link back to the main app.

## Differences from the originals

- `RoleSelection` lists only Doctor and TA.
- `PortalShell` is `AppShell` without the student-only navigation.
- `vite.config.ts` adds `portal/index.html` as a build input and a dev/preview fallback so
  `/portal/*` URLs load the portal page.

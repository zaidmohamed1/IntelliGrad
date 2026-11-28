# IntelliGrad — Frontend

Graduation project management and collaboration platform for the Faculty of Computers & Information.
Connects **students**, **team leaders**, **doctors** and **teaching assistants**.

Built with **React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router v7**.
The UI was first designed in Figma Make and has been turned into a standalone React app with real URLs.

> All data is mocked (`src/data/mockData.ts`). There is no backend yet.

## Getting started

```bash
pnpm install      # or: npm install
pnpm dev          # http://localhost:5173
pnpm build        # production build in dist/
pnpm typecheck    # TypeScript check
```

To try it, sign in with any email and a password of 4+ characters (`wrongpassword` shows the error state).
To try the Doctor / TA views, register with that role.

## Project structure

```
src/
├── main.tsx                 React entry point
├── App.tsx                  Router + providers
├── routes/
│   ├── paths.ts             Every URL in one place (PATHS) + page titles
│   ├── AppRoutes.tsx        The route tree
│   ├── guards.tsx           RequireAuth, GuestOnly, RequireAccess (role / team checks)
│   └── pageAdapters.tsx     Connects router + context to each page's props
├── layouts/
│   ├── AuthLayout.tsx       Brand panel + form (sign in, register)
│   └── AppShell.tsx         Sidebar + top bar (signed-in pages)
├── context/
│   ├── AuthContext.tsx      Current user, sign in / sign out (mock)
│   ├── WorkspaceContext.tsx Team state: hasTeam, isLeader, project idea
│   ├── ThemeContext.tsx     Light / dark mode
│   ├── ProfileContext.tsx   Opens the profile modal from anywhere
│   └── storageKeys.ts       localStorage keys
├── pages/
│   ├── auth/                SignIn, ForgotPassword, RoleSelection, BasicInfo, ...
│   ├── app/                 Dashboard, TeamWorkspace, Tasks, CalendarView, ...
│   └── NotFound.tsx
├── components/              Shared UI (Avatar, Logo, ThemeToggle, AIAssistant, ui/*)
├── data/mockData.ts         All mock data
├── hooks/usePersistentState.ts
└── types.ts
docs/design-references/      Original Figma briefs and reference screenshots
```

## Routes

| URL | Page | Who can open it |
|---|---|---|
| `/signin` | Sign in | Signed out |
| `/forgot-password` | Reset password | Signed out |
| `/register` | Choose role | Signed out |
| `/register/basic` → `/academic` → `/interests` → `/review` → `/success` | Registration steps | Signed out, role chosen |
| `/dashboard` | Student or supervisor dashboard | Everyone signed in |
| `/profile` | My profile | Everyone signed in |
| `/notifications` | Notifications | Everyone signed in |
| `/supervisors` | Find supervisors | Students |
| `/team/create`, `/team/join` | Create / join a team | Students |
| `/team` | Team overview | Students in a team |
| `/team/channels` | Team channels | Students in a team |
| `/team/tasks` | Task board | Students in a team |
| `/team/calendar` | Team calendar | Students in a team |
| `/team/project-idea` | Project idea + AI validation | Team leaders |
| `/team/channels/ta` | Private chat with the TA | Team leaders |
| `/supervisor/requests` | Supervision requests | Doctors & TAs |
| `/supervisor/calendar` | Calendar across teams | Doctors & TAs |
| `/supervisor/chats` | All team chats | Doctors & TAs |
| `/supervisor/chats/:teamId` | One team's chat | Doctors & TAs |
| `/supervisor/chats/:teamId/leader` | Private chat with the team leader | TAs |
| `/supervisor/doctor-ta-chat` | Doctor ↔ TA chat | Doctors & TAs |

Rules:
- Signed-out users who open a protected URL are sent to `/signin`, then taken back to it after signing in.
- A URL the user's role cannot open redirects to `/dashboard`.
- Unknown URLs show the 404 page.

## How navigation works

Pages don't import the router. They keep their original props (`onNext`, `onNavigate('tasks')`, ...),
and `routes/pageAdapters.tsx` connects those props to real navigation. To add a page:

1. Add its URL to `PATHS` in `routes/paths.ts` (and a title in `pageTitle`).
2. Write an adapter in `pageAdapters.tsx` that passes the page its props.
3. Add a `<Route>` in `AppRoutes.tsx`, inside the right access group.
4. Add a sidebar entry in `layouts/AppShell.tsx` if needed.

## Session persistence (mock)

The user profile, signed-in flag, team state and theme are kept in `localStorage`
so refreshing any page keeps you where you were. Passwords are never stored.
When the backend is ready, replace `signIn` / `signOut` in `AuthContext.tsx` with real API calls
and keep the auth token there.

## Deploying

This is a single-page app, so the host must serve `index.html` for every URL.
- **Vercel:** add `vercel.json` with `{ "rewrites": [{ "source": "/(.*)", "destination": "/" }] }`
- **Netlify:** add `public/_redirects` with `/*  /index.html  200`

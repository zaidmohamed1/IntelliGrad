/**
 * Every URL in the app lives here, so links never hard-code strings.
 * Change a path in one place and every link and redirect follows.
 */
export const PATHS = {
  // Public / auth
  signIn: '/signin',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  register: '/register',
  registerBasic: '/register/basic',
  registerAcademic: '/register/academic',
  registerInterests: '/register/interests',
  registerReview: '/register/review',
  registerSuccess: '/register/success',

  // Shared (all roles)
  dashboard: '/dashboard',
  profile: '/profile',
  notifications: '/notifications',

  // Students
  supervisors: '/supervisors',
  createTeam: '/team/create',
  joinTeam: '/team/join',
  team: '/team',
  channels: '/team/channels',
  leaderTaChat: '/team/channels/ta',
  tasks: '/team/tasks',
  calendar: '/team/calendar',
  projectIdea: '/team/project-idea',

  // Doctors & TAs
  supervisorRequests: '/supervisor/requests',
  supervisorCalendar: '/supervisor/calendar',
  supervisorChats: '/supervisor/chats',
  doctorTaChat: '/supervisor/doctor-ta-chat',
  supervisorTeamChat: (teamId: string) => `/supervisor/chats/${encodeURIComponent(teamId)}`,
  supervisorLeaderChat: (teamId: string) => `/supervisor/chats/${encodeURIComponent(teamId)}/leader`,
} as const

/**
 * The old Figma prototype navigated with view names (`onNavigate('tasks')`).
 * Pages still use those names; this map turns them into real URLs.
 */
export const VIEW_PATHS = {
  'dashboard': PATHS.dashboard,
  'create-team': PATHS.createTeam,
  'join-team': PATHS.joinTeam,
  'team': PATHS.team,
  'collaboration': PATHS.channels,
  'tasks': PATHS.tasks,
  'calendar': PATHS.calendar,
  'notifications': PATHS.notifications,
  'find-supervisors': PATHS.supervisors,
  'project-idea': PATHS.projectIdea,
  'my-profile': PATHS.profile,
  'leader-ta-chat': PATHS.leaderTaChat,
  'supervisor-calendar': PATHS.supervisorCalendar,
  'supervisor-requests': PATHS.supervisorRequests,
  'supervisor-ta-chat': PATHS.doctorTaChat,
  'supervisor-chats': PATHS.supervisorChats,
} as const

export type AppView = keyof typeof VIEW_PATHS

/** Title shown in the top bar for the current URL. */
export function pageTitle(pathname: string): string {
  if (/^\/supervisor\/chats\/[^/]+\/leader$/.test(pathname)) return 'Team Leader Chat'
  if (/^\/supervisor\/chats\/[^/]+$/.test(pathname)) return 'Team Chat'
  const titles: Record<string, string> = {
    [PATHS.dashboard]: 'Dashboard',
    [PATHS.profile]: 'My Profile',
    [PATHS.notifications]: 'Notifications',
    [PATHS.supervisors]: 'Find Supervisors',
    [PATHS.createTeam]: 'Create Team',
    [PATHS.joinTeam]: 'Join a Team',
    [PATHS.team]: 'My Team',
    [PATHS.channels]: 'Channels',
    [PATHS.leaderTaChat]: 'Teaching Assistant Chat',
    [PATHS.tasks]: 'Task Board',
    [PATHS.calendar]: 'Calendar',
    [PATHS.projectIdea]: 'Project Idea',
    [PATHS.supervisorRequests]: 'Supervision Requests',
    [PATHS.supervisorCalendar]: 'Calendar',
    [PATHS.supervisorChats]: 'Team Chats',
    [PATHS.doctorTaChat]: 'Doctor & TA Chat',
  }
  return titles[pathname] ?? 'IntelliGrad'
}

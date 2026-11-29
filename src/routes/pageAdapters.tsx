/**
 * Thin adapters between the router and the page components.
 *
 * Pages read and change data through the store (useStore). These adapters only
 * turn page callbacks (`onNext`, `onNavigate('tasks')`, ...) into real navigation
 * and pass the URL parameters, so no page imports the router.
 */
import { lazy, useCallback, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../store/StoreContext'
import { getSupervisor, getTeam, supervisedTeams, teamCard } from '../store/selectors'
import { buildAssignedTaContact, buildLeaderContact } from '../data/privateChats'
import { initialsOf } from '../data/models'
import { PATHS, VIEW_PATHS, type AppView } from './paths'

const SignIn = lazy(() => import('../pages/auth/SignIn'))
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('../pages/auth/ResetPassword'))
const RoleSelection = lazy(() => import('../pages/auth/RoleSelection'))
const BasicInfo = lazy(() => import('../pages/auth/BasicInfo'))
const AcademicInfo = lazy(() => import('../pages/auth/AcademicInfo'))
const Interests = lazy(() => import('../pages/auth/Interests'))
const Review = lazy(() => import('../pages/auth/Review'))
const Success = lazy(() => import('../pages/auth/Success'))

const Dashboard = lazy(() => import('../pages/app/Dashboard'))
const SupervisorDashboard = lazy(() => import('../pages/app/SupervisorDashboard'))
const CreateTeam = lazy(() => import('../pages/app/CreateTeam'))
const JoinTeam = lazy(() => import('../pages/app/JoinTeam'))
const TeamWorkspace = lazy(() => import('../pages/app/TeamWorkspace'))
const Collaboration = lazy(() => import('../pages/app/Collaboration'))
const Tasks = lazy(() => import('../pages/app/Tasks'))
const CalendarView = lazy(() => import('../pages/app/CalendarView'))
const Notifications = lazy(() => import('../pages/app/Notifications'))
const FindSupervisors = lazy(() => import('../pages/app/FindSupervisors'))
const ProjectIdea = lazy(() => import('../pages/app/ProjectIdea'))
const MyProfile = lazy(() => import('../pages/app/MyProfile'))
const SupervisorRequests = lazy(() => import('../pages/app/SupervisorRequests'))
const DoctorTAChat = lazy(() => import('../pages/app/DoctorTAChat'))
const SupervisorChats = lazy(() => import('../pages/app/SupervisorChats'))

/** `onNavigate('tasks')` → navigate('/team/tasks') */
function useViewNavigate() {
  const navigate = useNavigate()
  return (view: AppView) => navigate(VIEW_PATHS[view])
}

/** The supervised team named in the URL (only if this Doctor/TA supervises it). */
function useSupervisedTeamFromUrl() {
  const { teamId = '' } = useParams()
  const { db, supervisorId } = useStore()
  const mine = supervisorId ? supervisedTeams(db, supervisorId).some(t => t.id === teamId) : false
  return mine ? teamCard(db, teamId) : undefined
}

// ─────────────────────────────────────────
// Auth & registration
// ─────────────────────────────────────────

export function SignInPage() {
  const { formData, update, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // RequireAuth stores the page you tried to open; go there after signing in.
  const from = (location.state as { from?: string } | null)?.from ?? PATHS.dashboard
  return (
    <SignIn
      formData={formData}
      update={update}
      onRegister={() => navigate(PATHS.register)}
      onForgot={() => navigate(PATHS.forgotPassword)}
      onSignIn={() => { signIn(); navigate(from, { replace: true }) }}
    />
  )
}

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  return (
    <ForgotPassword
      onBack={() => navigate(PATHS.signIn)}
      // The reset token travels in router state (memory/history only), never in the URL.
      onVerified={({ email, resetToken }) => navigate(PATHS.resetPassword, { replace: true, state: { email, resetToken } })}
    />
  )
}

/** /reset-password — only reachable right after a verified reset code. */
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { email?: string; resetToken?: string } | null
  const onDone = useCallback(() => navigate(PATHS.signIn, { replace: true }), [navigate])
  if (!state?.resetToken) return <Navigate to={PATHS.forgotPassword} replace />
  return (
    <ResetPassword
      resetToken={state.resetToken}
      email={state.email}
      onDone={onDone}
      onRestart={() => navigate(PATHS.forgotPassword, { replace: true })}
      onBack={() => navigate(PATHS.signIn)}
    />
  )
}

export function RoleSelectionPage() {
  const { update } = useAuth()
  const navigate = useNavigate()
  return (
    <RoleSelection
      onSelect={role => { update({ role }); navigate(PATHS.registerBasic) }}
      onSignIn={() => navigate(PATHS.signIn)}
    />
  )
}

export function BasicInfoPage() {
  const { formData, update } = useAuth()
  const navigate = useNavigate()
  return <BasicInfo formData={formData} update={update} onBack={() => navigate(PATHS.register)} onNext={() => navigate(PATHS.registerAcademic)} />
}

export function AcademicInfoPage() {
  const { formData, update } = useAuth()
  const navigate = useNavigate()
  return <AcademicInfo formData={formData} update={update} onBack={() => navigate(PATHS.registerBasic)} onNext={() => navigate(PATHS.registerInterests)} />
}

export function InterestsPage() {
  const { formData, update } = useAuth()
  const navigate = useNavigate()
  return <Interests formData={formData} update={update} onBack={() => navigate(PATHS.registerAcademic)} onNext={() => navigate(PATHS.registerReview)} />
}

export function ReviewPage() {
  const { formData } = useAuth()
  const navigate = useNavigate()
  return <Review formData={formData} onBack={() => navigate(PATHS.registerInterests)} onSubmit={() => navigate(PATHS.registerSuccess)} />
}

export function SuccessPage() {
  const { formData, signIn } = useAuth()
  const navigate = useNavigate()
  return <Success formData={formData} onSignIn={() => { signIn(); navigate(PATHS.dashboard, { replace: true }) }} />
}

// ─────────────────────────────────────────
// Shared
// ─────────────────────────────────────────

export function DashboardPage() {
  const { formData } = useAuth()
  const { isSupervisor } = useStore()
  const navigate = useNavigate()
  const go = useViewNavigate()

  if (isSupervisor) {
    return (
      <SupervisorDashboard
        formData={formData}
        onNavigate={go}
        onOpenChat={team => navigate(PATHS.supervisorTeamChat(team.id))}
        onOpenCalendar={() => navigate(PATHS.supervisorCalendar)}
      />
    )
  }
  return (
    <Dashboard
      formData={formData}
      firstName={formData.fullName.split(' ')[0] || 'Student'}
      onCreateTeam={() => navigate(PATHS.createTeam)}
      onJoinTeam={() => navigate(PATHS.joinTeam)}
      onNavigate={go}
    />
  )
}

export function MyProfilePage() {
  const { formData } = useAuth()
  const { hasTeam, isLeader } = useStore()
  return <MyProfile formData={formData} isLeader={isLeader} hasTeam={hasTeam} onNavigate={useViewNavigate()} />
}

export function NotificationsPage() {
  return <Notifications />
}

// ─────────────────────────────────────────
// Students
// ─────────────────────────────────────────

export function FindSupervisorsPage() {
  return <FindSupervisors />
}

/** Step 1 pages check the student's state once, when opened — not after their own action succeeds. */
function useMembershipOnOpen() {
  const { membership } = useStore()
  const [onOpen] = useState(membership.kind)
  return onOpen
}

export function CreateTeamPage() {
  const { formData } = useAuth()
  const navigate = useNavigate()
  const onOpen = useMembershipOnOpen()
  if (onOpen === 'member' || onOpen === 'leader') return <Navigate to={PATHS.team} replace />
  if (onOpen === 'pending') return <Navigate to={PATHS.dashboard} replace />
  return <CreateTeam formData={formData} onCreated={() => navigate(PATHS.team)} onBack={() => navigate(PATHS.dashboard)} />
}

export function JoinTeamPage() {
  const navigate = useNavigate()
  const onOpen = useMembershipOnOpen()
  if (onOpen === 'member' || onOpen === 'leader') return <Navigate to={PATHS.team} replace />
  return <JoinTeam onBack={() => navigate(PATHS.dashboard)} />
}

export function TeamPage() {
  return <TeamWorkspace onNavigate={useViewNavigate()} />
}

export function ChannelsPage() {
  const { formData } = useAuth()
  const { db, team, isLeader, stage } = useStore()
  const navigate = useNavigate()
  if (!team) return <Navigate to={PATHS.dashboard} replace />
  // The leader ↔ TA private chat exists only once a TA is assigned and the workspace is open.
  const ta = stage === 'active' ? getSupervisor(db, team.taId) : undefined
  return (
    <Collaboration
      formData={formData}
      isLeader={isLeader}
      teamId={team.id}
      assignedTaName={ta?.name}
      onChatWithAssignedTA={() => navigate(PATHS.leaderTaChat)}
    />
  )
}

export function LeaderTaChatPage() {
  const { formData } = useAuth()
  const { db, team } = useStore()
  const navigate = useNavigate()
  const ta = getSupervisor(db, team?.taId)
  if (!team || !ta) return <Navigate to={PATHS.channels} replace />
  return (
    <DoctorTAChat
      formData={formData}
      directMyId="leader"
      directMyName={formData.fullName || 'Team Leader'}
      directContact={buildAssignedTaContact(team, ta.name)}
      onBack={() => navigate(PATHS.channels)}
    />
  )
}

export function TasksPage() {
  return <Tasks />
}

export function TeamCalendarPage() {
  const { formData } = useAuth()
  const { team, isLeader } = useStore()
  if (!team) return <Navigate to={PATHS.dashboard} replace />
  return (
    <CalendarView
      isLeader={isLeader}
      teamIds={[team.id]}
      creatorName={formData.fullName || 'Team Leader'}
      creatorRole={isLeader ? 'Team Leader' : undefined}
    />
  )
}

export function ProjectIdeaPage() {
  const { formData } = useAuth()
  return <ProjectIdea formData={formData} onNavigate={useViewNavigate()} />
}

// ─────────────────────────────────────────
// Doctors & TAs
// ─────────────────────────────────────────

export function SupervisorRequestsPage() {
  const { formData } = useAuth()
  return <SupervisorRequests formData={formData} />
}

export function SupervisorCalendarPage() {
  const { formData } = useAuth()
  const { db, supervisorId } = useStore()
  const teams = supervisorId ? supervisedTeams(db, supervisorId) : []
  return (
    <CalendarView
      isLeader={false}
      teamIds={teams.map(t => t.id)}
      supervisorTeams={teams.map(t => ({ id: t.id, name: t.name }))}
      creatorName={getSupervisor(db, supervisorId)?.name ?? formData.fullName}
      creatorRole={formData.role === 'doctor' ? 'Doctor' : 'Teaching Assistant'}
    />
  )
}

export function DoctorTaChatPage() {
  const { formData } = useAuth()
  return <DoctorTAChat formData={formData} />
}

export function SupervisorChatsPage() {
  const { formData } = useAuth()
  const navigate = useNavigate()
  return (
    <SupervisorChats
      formData={formData}
      onOpenChat={team => navigate(PATHS.supervisorTeamChat(team.id))}
      onOpenPrivateChat={team => navigate(PATHS.supervisorLeaderChat(team.id))}
    />
  )
}

/** /supervisor/chats/:teamId — a supervisor inside one team's channels. */
export function SupervisorTeamChatPage() {
  const { formData } = useAuth()
  const { supervisorId } = useStore()
  const navigate = useNavigate()
  const team = useSupervisedTeamFromUrl()
  if (!team) return <Navigate to={PATHS.supervisorChats} replace />

  const isDoctor = formData.role === 'doctor'
  // Doctors talk privately to the team's TA; TAs talk privately to the team leader.
  const leader = team.members.find(m => m.role === 'leader')
  const contact = isDoctor
    ? team.taName ? { name: team.taName, initials: initialsOf(team.taName), online: true, role: 'Teaching Assistant' } : undefined
    : leader ? { name: leader.name, initials: leader.initials, online: leader.online, role: 'Team Leader' } : undefined

  return (
    <Collaboration
      formData={formData}
      isLeader={false}
      teamId={team.id}
      senderId={supervisorId}
      supervisorTeamName={team.name}
      supervisorContact={contact}
      onBack={() => navigate(PATHS.supervisorChats)}
      onChatWithContact={() => navigate(isDoctor ? PATHS.doctorTaChat : PATHS.supervisorLeaderChat(team.id))}
    />
  )
}

/** /supervisor/chats/:teamId/leader — a TA's private chat with the team leader. */
export function SupervisorLeaderChatPage() {
  const { formData } = useAuth()
  const { db } = useStore()
  const navigate = useNavigate()
  const card = useSupervisedTeamFromUrl()
  const team = getTeam(db, card?.id)
  if (!team) return <Navigate to={PATHS.supervisorChats} replace />

  const contact = buildLeaderContact(team)
  if (!contact) return <Navigate to={PATHS.supervisorTeamChat(team.id)} replace />

  return <DoctorTAChat formData={formData} directContact={contact} onBack={() => navigate(PATHS.supervisorTeamChat(team.id))} />
}

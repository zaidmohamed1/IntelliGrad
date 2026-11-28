import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../store/StoreContext'
import { PATHS } from './paths'

/** Signed-out users are sent to /signin, remembering where they were going. */
export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to={PATHS.signIn} replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}

/** Signed-in users have no business on the sign-in / register pages. */
export function GuestOnly() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Navigate to={PATHS.dashboard} replace /> : <Outlet />
}

/** Registration steps after the first need a role to have been picked. */
export function RequireRegistrationRole() {
  const { formData } = useAuth()
  return formData.role ? <Outlet /> : <Navigate to={PATHS.register} replace />
}

/**
 * student     signed in as a student
 * noTeam      student who is not in a team and has no pending join request
 * team        student who is a member of a team
 * leader      the team's leader
 * active      the team's idea was approved by the Doctor (workspace open)
 * supervisor  Doctor or TA
 * ta          TA only
 */
type Rule = 'student' | 'noTeam' | 'team' | 'leader' | 'active' | 'supervisor' | 'ta'

/**
 * Role / lifecycle based access. Anything the user may not open yet
 * sends them to the dashboard, which explains the next step.
 */
export function RequireAccess({ rules }: { rules: Rule[] }) {
  const { formData } = useAuth()
  const { isSupervisor, hasTeam, isLeader, stage, membership } = useStore()

  const passes: Record<Rule, boolean> = {
    student: !isSupervisor,
    noTeam: membership.kind === 'none',
    team: hasTeam,
    leader: isLeader,
    active: stage === 'active',
    supervisor: isSupervisor,
    ta: formData.role === 'ta',
  }

  return rules.every(r => passes[r]) ? <Outlet /> : <Navigate to={PATHS.dashboard} replace />
}

import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '@/context/AuthContext'
import Logo from '@/components/Logo'
import { PATHS, MAIN_APP_URL } from './paths'

/**
 * Doctor & TA Portal route guards (copied from routes/guards.tsx).
 * Uses the same AuthContext as the main app, so a session is shared between both.
 */

/** Signed-out users are sent to /portal/signin, remembering where they were going. */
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

/** Registration steps after the first need a role (Doctor or TA) to have been picked. */
export function RequireRegistrationRole() {
  const { formData } = useAuth()
  return formData.role === 'doctor' || formData.role === 'ta'
    ? <Outlet />
    : <Navigate to={PATHS.register} replace />
}

/** Only TAs (e.g. the TA ↔ team-leader private chat). Anyone else goes to the dashboard. */
export function RequireTa() {
  const { formData } = useAuth()
  return formData.role === 'ta' ? <Outlet /> : <Navigate to={PATHS.dashboard} replace />
}

/**
 * The portal is for Doctors and TAs. A signed-in student account is pointed
 * back to the main IntelliGrad app instead of seeing supervisor pages.
 */
export function RequireSupervisor() {
  const { formData, signOut } = useAuth()
  if (formData.role === 'doctor' || formData.role === 'ta') return <Outlet />

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24,
      background: 'var(--bg)', textAlign: 'center',
    }}>
      <Logo size="md" />
      <h1 className="font-display" style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', margin: '12px 0 0' }}>
        Doctor & TA Portal
      </h1>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, maxWidth: 380, lineHeight: 1.6 }}>
        This portal is for Doctors and Teaching Assistants. The signed-in account isn't registered as a Doctor or TA.
      </p>
      <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        <a
          href={MAIN_APP_URL}
          style={{ padding: '10px 18px', borderRadius: 10, background: 'var(--brand-blue)', color: '#fff', fontSize: 13.5, fontWeight: 700, textDecoration: 'none' }}
        >
          Open IntelliGrad
        </a>
        <button
          type="button"
          onClick={signOut}
          style={{ padding: '10px 18px', borderRadius: 10, background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-primary)', fontSize: 13.5, fontWeight: 700, cursor: 'pointer' }}
        >
          Sign out
        </button>
      </div>
    </div>
  )
}

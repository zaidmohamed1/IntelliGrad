import { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import PageLoader from '../components/PageLoader'
import AuthLayout from '../layouts/AuthLayout'
import AppShell from '../layouts/AppShell'
import { StoreProvider } from '../store/StoreContext'
import NotFound from '../pages/NotFound'
import { GuestOnly, RequireAccess, RequireAuth, RequireRegistrationRole } from './guards'
import { PATHS } from './paths'
import * as P from './pageAdapters'

/**
 * The whole URL map of the app.
 *
 *   /signin, /register/*           → AuthLayout (signed-out only)
 *   /dashboard, /team/*, ...       → AppShell   (signed-in only, then role/team checks)
 */
export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader fullScreen />}>
      <Routes>
      <Route index element={<Navigate to={PATHS.dashboard} replace />} />

      {/* ── Signed-out pages ── */}
      <Route element={<GuestOnly />}>
        <Route element={<AuthLayout />}>
          <Route path={PATHS.signIn} element={<P.SignInPage />} />
          <Route path={PATHS.forgotPassword} element={<P.ForgotPasswordPage />} />
          <Route path={PATHS.resetPassword} element={<P.ResetPasswordPage />} />
          <Route path={PATHS.register} element={<P.RoleSelectionPage />} />
          <Route element={<RequireRegistrationRole />}>
            <Route path={PATHS.registerBasic} element={<P.BasicInfoPage />} />
            <Route path={PATHS.registerAcademic} element={<P.AcademicInfoPage />} />
            <Route path={PATHS.registerInterests} element={<P.InterestsPage />} />
            <Route path={PATHS.registerReview} element={<P.ReviewPage />} />
            <Route path={PATHS.registerSuccess} element={<P.SuccessPage />} />
          </Route>
        </Route>
      </Route>

      {/* ── Signed-in pages ── */}
      <Route element={<RequireAuth />}>
        <Route element={<StoreProvider><AppShell /></StoreProvider>}>
          <Route path={PATHS.dashboard} element={<P.DashboardPage />} />
          <Route path={PATHS.profile} element={<P.MyProfilePage />} />
          <Route path={PATHS.notifications} element={<P.NotificationsPage />} />

          {/* Students — any stage (the pages redirect if the step is already done) */}
          <Route element={<RequireAccess rules={['student']} />}>
            <Route path={PATHS.supervisors} element={<P.FindSupervisorsPage />} />
            <Route path={PATHS.createTeam} element={<P.CreateTeamPage />} />
            <Route path={PATHS.joinTeam} element={<P.JoinTeamPage />} />
          </Route>

          {/* Students who are in a team */}
          <Route element={<RequireAccess rules={['student', 'team']} />}>
            <Route path={PATHS.team} element={<P.TeamPage />} />
            <Route path={PATHS.channels} element={<P.ChannelsPage />} />
          </Route>

          {/* Step 2–3 — the leader submits the idea and requests supervisors */}
          <Route element={<RequireAccess rules={['student', 'team', 'leader']} />}>
            <Route path={PATHS.projectIdea} element={<P.ProjectIdeaPage />} />
          </Route>

          {/* Step 4 — workspace, open once the Doctor approved the idea */}
          <Route element={<RequireAccess rules={['student', 'team', 'active']} />}>
            <Route path={PATHS.tasks} element={<P.TasksPage />} />
            <Route path={PATHS.calendar} element={<P.TeamCalendarPage />} />
          </Route>
          <Route element={<RequireAccess rules={['student', 'team', 'leader', 'active']} />}>
            <Route path={PATHS.leaderTaChat} element={<P.LeaderTaChatPage />} />
          </Route>

          {/* Doctors & TAs */}
          <Route element={<RequireAccess rules={['supervisor']} />}>
            <Route path={PATHS.supervisorRequests} element={<P.SupervisorRequestsPage />} />
            <Route path={PATHS.supervisorCalendar} element={<P.SupervisorCalendarPage />} />
            <Route path={PATHS.supervisorChats} element={<P.SupervisorChatsPage />} />
            <Route path="/supervisor/chats/:teamId" element={<P.SupervisorTeamChatPage />} />
            <Route path={PATHS.doctorTaChat} element={<P.DoctorTaChatPage />} />
          </Route>

          {/* TAs only: private chat with a team leader */}
          <Route element={<RequireAccess rules={['supervisor', 'ta']} />}>
            <Route path="/supervisor/chats/:teamId/leader" element={<P.SupervisorLeaderChatPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

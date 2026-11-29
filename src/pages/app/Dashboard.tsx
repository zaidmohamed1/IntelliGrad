import type { AppFormData } from '../../types'
import type { AppView } from '../../routes/paths'
import Avatar from '../../components/Avatar'
import LifecycleTracker from '../../components/LifecycleTracker'
import { DashboardSkeleton } from '../../components/Skeleton'
import { SECTION_META, initialsOf } from '../../data/models'
import { useProfile } from '../../context/ProfileContext'
import { useStore } from '../../store/StoreContext'
import { ME } from '../../store/db'
import { nextStep } from '../../store/nextStep'
import { cancelJoinRequest } from '../../store/actions'
import { getSupervisor, getTeam, teamMembers, teamProgress, teamTasks, upcomingMeetings } from '../../store/selectors'
import { IDEA_STATUS_META, TASK_STATUS_META } from '../../constants/status'

interface Props {
  formData: AppFormData
  firstName: string
  onCreateTeam: () => void
  onJoinTeam: () => void
  onNavigate: (v: AppView) => void
}

function StatCard({ label, value, sub, accent }: { label: string; value: string | number; sub?: string; accent: string }) {
  return (
    <div className="ig-stat-card" style={{ borderTop: `3px solid ${accent}` }}>
      <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Plus Jakarta Sans', sans-serif", lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

export default function Dashboard({ formData, firstName, onCreateTeam, onJoinTeam, onNavigate }: Props) {
  const { openProfile } = useProfile()
  const { db, isLoading, me, team, stage, isLeader, projectIdea } = useStore()

  if (isLoading) return <DashboardSkeleton />

  if (!team || !stage) {
    return <NoTeamDashboard firstName={firstName} formData={formData} onCreateTeam={onCreateTeam} onJoinTeam={onJoinTeam} onNavigate={onNavigate} />
  }

  const members = teamMembers(db, team.id)
  const tasks = teamTasks(db, team.id)
  const progress = teamProgress(db, team.id)
  const meetings = upcomingMeetings(db, team.id)
  const myTasks = tasks.filter(t => t.assigneeId === ME && t.status !== 'completed')
  const overdue = myTasks.filter(t => t.status === 'overdue').length
  const active = stage === 'active'
  const pendingJoins = db.joinRequests.filter(r => r.teamId === team.id && r.status === 'pending').length
  const supervisors = [getSupervisor(db, team.doctorId), getSupervisor(db, team.taId)].filter(Boolean)
  const step = nextStep(db, team.id, isLeader)
  const ideaMeta = projectIdea ? IDEA_STATUS_META[projectIdea.status] : null

  return (
    <div className="ig-page-content">
      {/* Welcome bar */}
      <div className="ig-page-header">
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px' }}>
            {greeting()}, {firstName} 👋
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 3 }}>
            Here's what's happening with <strong>{team.name}</strong> today.
          </p>
        </div>
        {isLeader && pendingJoins > 0 && (
          <button
            onClick={() => onNavigate('team')}
            style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px',
              background: 'rgba(245,158,11,0.1)', border: '1.5px solid rgba(245,158,11,0.3)',
              borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#d97706', flexShrink: 0,
            }}
          >
            <span style={{ width: 8, height: 8, background: '#d97706', borderRadius: '50%' }} />
            {pendingJoins} join request{pendingJoins > 1 ? 's' : ''}
          </button>
        )}
      </div>

      {/* Where the team is in the lifecycle, and what to do next */}
      <LifecycleTracker
        stage={stage}
        status={step.status}
        action={step.action && { label: step.action.label, onClick: () => onNavigate(step.action!.view) }}
      />

      {/* Stats */}
      <div className="ig-stats-grid" style={{ marginBottom: 24 }}>
        <StatCard label="Team Members" value={members.length} sub="of 10 max" accent="#4274D9" />
        <StatCard label="Tasks Completed" value={active ? `${progress.done}/${progress.total}` : '—'} sub={active ? `${tasks.filter(t => t.status === 'inprogress').length} in progress` : 'after idea approval'} accent="#16a34a" />
        <StatCard label="Project Progress" value={active ? `${progress.percent}%` : '—'} sub={active ? 'of assigned tasks' : 'after idea approval'} accent="#8b5cf6" />
        <StatCard label="Upcoming Meetings" value={meetings.length} sub="scheduled" accent="#f59e0b" />
      </div>

      <div className="ig-dash-grid">
        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Project overview */}
          <div className="ig-card">
            <div className="ig-card-head">
              <span className="ig-card-title">Project Overview</span>
              <button onClick={() => onNavigate('team')} className="ig-link-btn">View team →</button>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{projectIdea?.title || team.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>ID: <code style={{ background: 'var(--surface-alt)', padding: '1px 6px', borderRadius: 4, fontSize: 11 }}>{team.id}</code></div>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>{(projectIdea?.description || team.description).slice(0, 140)}{(projectIdea?.description || team.description).length > 140 ? '…' : ''}</p>
            </div>

            {active && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Overall Progress</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand-blue)' }}>{progress.percent}%</span>
                </div>
                <div style={{ height: 6, background: 'var(--surface-alt)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${progress.percent}%`, background: 'linear-gradient(90deg, #4274D9, #95CCDD)', borderRadius: 3, transition: 'width 600ms ease' }} />
                </div>
              </div>
            )}

            {/* Project idea status — visible to the whole team, editable by the leader */}
            <div style={{ marginBottom: 14, padding: '10px 12px', background: 'var(--surface-alt)', borderRadius: 8, border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>Project Idea</span>
                {ideaMeta ? (
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: ideaMeta.bg, color: ideaMeta.color, border: `1px solid ${ideaMeta.border}` }}>{ideaMeta.label}</span>
                ) : (
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Not submitted yet</span>
                )}
              </div>
              {isLeader && (
                <button onClick={() => onNavigate('project-idea')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: 'var(--brand-blue)', padding: 0 }}>
                  {projectIdea ? 'View →' : 'Submit idea →'}
                </button>
              )}
            </div>

            {/* Supervisors — only once they accepted */}
            {supervisors.length > 0 ? (
              <div style={{ display: 'flex', gap: 10 }}>
                {supervisors.map(s => s && (
                  <button key={s.id} onClick={() => openProfile({ kind: 'supervisor', id: s.id })} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', background: 'var(--surface-alt)', borderRadius: 8, border: '1px solid var(--border-subtle)', cursor: 'pointer', textAlign: 'left' }}>
                    <Avatar initials={initialsOf(s.name)} size={28} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{s.type === 'doctor' ? 'Doctor' : 'TA'}</div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No supervisors yet — they are requested after the idea passes the AI check.</div>
            )}
          </div>

          {/* My tasks */}
          <div className="ig-card">
            <div className="ig-card-head">
              <span className="ig-card-title">My Tasks</span>
              {active && <button onClick={() => onNavigate('tasks')} className="ig-link-btn">All tasks →</button>}
            </div>
            {!active ? (
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: 0 }}>Tasks are assigned by your Doctor and TA once the project idea is approved.</p>
            ) : myTasks.length === 0 ? (
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: 0 }}>Nothing assigned to you right now.</p>
            ) : (
              <>
                {overdue > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 12px', background: 'rgba(220,38,38,0.06)', border: '1px solid rgba(220,38,38,0.18)', borderRadius: 8, marginBottom: 12 }}>
                    <span style={{ width: 7, height: 7, background: '#dc2626', borderRadius: '50%', flexShrink: 0 }} />
                    <span style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 500 }}>{overdue} overdue task{overdue > 1 ? 's' : ''} — action needed</span>
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {myTasks.slice(0, 4).map(task => {
                    const sm = TASK_STATUS_META[task.status]
                    const sec = SECTION_META[task.section]
                    return (
                      <div key={task.id} style={{ padding: '10px 12px', background: 'var(--surface-raised)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{task.title}</div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: sec.bg, color: sec.color }}>{sec.label}</span>
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: sm.bg, color: sm.color }}>{sm.label}</span>
                          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Due {task.deadline} · by {task.createdBy}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Team members */}
          <div className="ig-card">
            <div className="ig-card-head">
              <span className="ig-card-title">Team Members</span>
              <button onClick={() => onNavigate('team')} className="ig-link-btn">{members.length} member{members.length === 1 ? '' : 's'}</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {members.slice(0, 5).map(m => {
                const sec = SECTION_META[m.section]
                return (
                  <button key={m.id} onClick={() => openProfile({ kind: 'member', id: m.id })} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', background: 'none', border: 'none', borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer', textAlign: 'left' }}>
                    <span style={{ position: 'relative', flexShrink: 0 }}>
                      <Avatar initials={m.avatar} photoUrl={m.id === ME ? me.photoUrl : m.photoUrl} size={30} color={sec.color} bg={sec.bg} />
                      {m.online && <span style={{ position: 'absolute', bottom: 0, right: 0, width: 8, height: 8, background: '#16a34a', borderRadius: '50%', border: '2px solid var(--surface)' }} />}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        {m.id === ME ? `${m.name} (you)` : m.name}
                        {m.role === 'leader' && <span style={{ fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 4, background: 'rgba(66,116,217,0.1)', color: '#4274D9' }}>LEADER</span>}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.projectRole || sec.label}</span>
                    </span>
                  </button>
                )
              })}
              {members.length > 5 && <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', paddingTop: 4 }}>+{members.length - 5} more</div>}
            </div>
          </div>

          {/* Upcoming meetings */}
          <div className="ig-card">
            <div className="ig-card-head">
              <span className="ig-card-title">Upcoming Meetings</span>
              {active && <button onClick={() => onNavigate('calendar')} className="ig-link-btn">Calendar →</button>}
            </div>
            {meetings.length === 0 ? (
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: 0 }}>No meetings scheduled yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {meetings.slice(0, 3).map(m => (
                  <div key={m.id} style={{ display: 'flex', gap: 12, padding: '10px 12px', background: 'var(--surface-raised)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(66,116,217,0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <div style={{ fontSize: 9, fontWeight: 700, color: '#4274D9', letterSpacing: '0.5px' }}>{MONTHS[Number(m.date.split('-')[1]) - 1]}</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: '#4274D9', lineHeight: 1 }}>{m.date.split('-')[2]}</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{m.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.time} · {m.duration} · by {m.createdBy}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function NoTeamDashboard({ firstName, formData, onCreateTeam, onJoinTeam, onNavigate }: Pick<Props, 'firstName' | 'formData' | 'onCreateTeam' | 'onJoinTeam' | 'onNavigate'>) {
  const { db, membership, run } = useStore()
  const pendingTeam = membership.kind === 'pending' ? getTeam(db, membership.teamId) : undefined

  return (
    <div className="ig-page-content">
      <div className="ig-page-header">
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px' }}>
            Welcome, {firstName} 👋
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 3 }}>
            {pendingTeam ? 'Your join request is waiting for the Team Leader.' : 'Step 1: create a team or join one with its Team ID.'}
          </p>
        </div>
      </div>

      <LifecycleTracker stage="forming" status={pendingTeam ? `Request sent to ${pendingTeam.name}. Waiting for the Team Leader…` : 'Create a team (you become the leader) or join one with its Team ID.'} />

      {pendingTeam ? (
        <div className="ig-card" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#f59e0b', flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Pending approval — {pendingTeam.name}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Team ID {pendingTeam.id}. You'll get a notification when the leader responds.</div>
          </div>
          <button className="ig-link-btn" onClick={() => run(cancelJoinRequest)}>Cancel request</button>
        </div>
      ) : (
        <div className="ig-onboard-grid" style={{ marginBottom: 32 }}>
          {formData.projectRole !== 'member' && (
            <div className="ig-onboard-card ig-onboard-primary" onClick={onCreateTeam}>
              <div className="ig-onboard-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 4 }}>Create a Team</div>
                <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.75)', lineHeight: 1.5 }}>Get a unique Team ID, approve members, then submit your idea. You become the Team Leader.</div>
              </div>
            </div>
          )}
          {formData.projectRole !== 'leader' && (
            <div className="ig-onboard-card ig-onboard-secondary" onClick={onJoinTeam}>
              <div className="ig-onboard-icon ig-onboard-icon-sec">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>Join a Team</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>Enter your team's unique ID to request access. The Team Leader approves you.</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* What comes next, in order */}
      <div className="ig-card" style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 16 }}>What happens after you have a team</div>
        <div className="ig-features-grid">
          {[
            { icon: '💡', title: '1 · AI idea validation', desc: 'The leader submits the idea. AI checks it against previous projects — duplicates are rejected automatically.' },
            { icon: '🎓', title: '2 · Supervisors', desc: 'Request a Doctor and a TA. The Doctor approves the idea, which opens the workspace.' },
            { icon: '✅', title: '3 · Tasks & deliverables', desc: 'Your Doctor and TA assign tasks. You update their status and upload deliverables.' },
            { icon: '📅', title: '4 · Meetings & messaging', desc: 'Shared calendar and team channels for students, TA and Doctor.' },
          ].map(f => (
            <div key={f.title} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 20 }}>{f.icon}</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>{f.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{f.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="ig-card" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>Not sure who could supervise you?</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {formData.department || 'Faculty of CI'} · {formData.interests.length} interests selected. Browse supervisors or ask the AI Advisor.
          </div>
        </div>
        <button onClick={() => onNavigate('find-supervisors')} style={{ background: 'var(--brand-blue)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
          Browse Supervisors
        </button>
      </div>
    </div>
  )
}

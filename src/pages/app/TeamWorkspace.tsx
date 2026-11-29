import { useState } from 'react'
import type { AppView } from '../../routes/paths'
import Avatar from '../../components/Avatar'
import LifecycleTracker from '../../components/LifecycleTracker'
import { TeamWorkspaceSkeleton } from '../../components/Skeleton'
import { MAX_TEAM_SIZE, ROLE_TO_SECTION, SECTION_META, initialsOf, projectTypeMeta, type SectionKey, type Supervisor } from '../../data/models'
import { useProfile } from '../../context/ProfileContext'
import { useStore } from '../../store/StoreContext'
import { ME } from '../../store/db'
import { respondToJoinRequest } from '../../store/actions'
import { nextStep } from '../../store/nextStep'
import { getSupervisor, teamMembers, teamProgress, teamRequestStatus, timeAgo } from '../../store/selectors'
import { IDEA_STATUS_META, REQUEST_STATUS_META } from '../../constants/status'

interface Props {
  onNavigate: (v: AppView) => void
}

function SupervisorCard({ supervisor, role, status }: { supervisor?: Supervisor; role: 'Doctor' | 'Teaching Assistant'; status?: 'pending' | 'accepted' | 'rejected' }) {
  const { openProfile } = useProfile()
  if (!supervisor) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'var(--surface-raised)', borderRadius: 10, border: '1px dashed var(--border)' }}>
        <Avatar initials="?" size={40} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>{role}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Not assigned yet</div>
        </div>
      </div>
    )
  }
  const meta = REQUEST_STATUS_META[status ?? 'accepted']
  return (
    <button onClick={() => openProfile({ kind: 'supervisor', id: supervisor.id })} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'var(--surface-raised)', borderRadius: 10, border: '1px solid var(--border-subtle)', width: '100%', cursor: 'pointer', textAlign: 'left' }}>
      <Avatar initials={initialsOf(supervisor.name)} size={40} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{supervisor.name}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{role} · {supervisor.position} · {supervisor.department}</div>
        <div style={{ display: 'flex', gap: 5, marginTop: 5, flexWrap: 'wrap' }}>
          {supervisor.interests.slice(0, 3).map(i => (
            <span key={i} style={{ fontSize: 10, padding: '2px 7px', borderRadius: 5, background: 'rgba(66,116,217,0.1)', color: '#4274D9', fontWeight: 600 }}>{i}</span>
          ))}
        </div>
      </div>
      <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 7, background: meta.bg, color: meta.color, flexShrink: 0 }}>{meta.label}</span>
    </button>
  )
}

export default function TeamWorkspace({ onNavigate }: Props) {
  const { openProfile } = useProfile()
  const { db, isLoading, me, team, stage, isLeader, projectIdea, run } = useStore()
  const [tab, setTab] = useState<'overview' | 'members' | 'sections' | 'requests'>('overview')
  if (isLoading) return <TeamWorkspaceSkeleton />
  if (!team || !stage) return null

  const members = teamMembers(db, team.id)
  const progress = teamProgress(db, team.id)
  const active = stage === 'active'
  const step = nextStep(db, team.id, isLeader)
  const type = projectTypeMeta(team.projectType)
  const sections = [...new Set(team.roles.map(r => ROLE_TO_SECTION[r]).filter(Boolean))] as SectionKey[]
  const requests = db.joinRequests.filter(r => r.teamId === team.id)
  const pendingRequests = requests.filter(r => r.status === 'pending')
  const handledRequests = requests.filter(r => r.status !== 'pending')

  // A supervisor shows once the team asked them ("Pending"), and "Accepted" once they agreed.
  const reqStatus = teamRequestStatus(db, team.id)
  const requested = (kind: 'doctor' | 'ta') => db.supervisorRequests
    .filter(r => r.teamId === team.id && r.status === 'pending')
    .map(r => getSupervisor(db, r.supervisorId))
    .find(sup => sup?.type === kind)
  const doctor = getSupervisor(db, team.doctorId) ?? requested('doctor')
  const ta = getSupervisor(db, team.taId) ?? requested('ta')
  const ideaMeta = projectIdea ? IDEA_STATUS_META[projectIdea.status] : null

  const TABS = [
    { id: 'overview',  label: 'Overview' },
    { id: 'members',   label: `Members (${members.length})` },
    { id: 'sections',  label: 'Sections' },
    ...(isLeader ? [{ id: 'requests', label: `Requests${pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ''}` }] : []),
  ]

  return (
    <div className="ig-page-content">
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px', marginBottom: 4 }}>
              {team.name}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <code style={{ fontSize: 11.5, background: 'var(--surface-alt)', padding: '3px 9px', borderRadius: 6, color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }}>{team.id}</code>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{type.icon} {type.label} · {team.department}</span>
              {isLeader && <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: 'rgba(66,116,217,0.1)', color: '#4274D9', border: '1px solid rgba(66,116,217,0.2)' }}>TEAM LEADER</span>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => onNavigate('collaboration')} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              Channels
            </button>
            {active && (
              <button onClick={() => onNavigate('tasks')} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: 'var(--brand-blue)', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#fff' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                Tasks
              </button>
            )}
          </div>
        </div>
      </div>

      <LifecycleTracker stage={stage} status={step.status} action={step.action && { label: step.action.label, onClick: () => onNavigate(step.action!.view) }} />

      {/* Progress bar */}
      <div className="ig-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Project Progress</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand-blue)' }}>{active ? `${progress.percent}% · ${progress.done}/${progress.total} tasks` : 'Starts after idea approval'}</span>
        </div>
        <div style={{ height: 8, background: 'var(--surface-alt)', borderRadius: 4, overflow: 'hidden', marginBottom: 10 }}>
          <div style={{ height: '100%', width: `${active ? progress.percent : 0}%`, background: 'linear-gradient(90deg, #293681, #4274D9, #95CCDD)', borderRadius: 4 }} />
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {[
            { label: 'Members', value: `${members.length}/${MAX_TEAM_SIZE}` },
            { label: 'Sections', value: `${sections.length}` },
            { label: 'Doctor', value: getSupervisor(db, team.doctorId)?.name ?? 'Not assigned' },
            { label: 'TA', value: getSupervisor(db, team.taId)?.name ?? 'Not assigned' },
          ].map(s => (
            <div key={s.label} style={{ fontSize: 12 }}>
              <span style={{ color: 'var(--text-muted)' }}>{s.label}: </span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 2, marginBottom: 20, borderBottom: '2px solid var(--border-subtle)', overflowX: 'auto' }}>
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            style={{
              padding: '9px 16px', background: 'none', border: 'none', cursor: 'pointer',
              fontSize: 13.5, fontWeight: tab === t.id ? 700 : 500,
              color: tab === t.id ? 'var(--brand-blue)' : 'var(--text-muted)',
              borderBottom: `2px solid ${tab === t.id ? 'var(--brand-blue)' : 'transparent'}`,
              marginBottom: -2, whiteSpace: 'nowrap', transition: 'all 150ms ease',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ig-card">
            <div className="ig-card-head"><span className="ig-card-title">About the Project</span></div>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{projectIdea?.description || team.description}</p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
              {team.roles.map(r => <span key={r} style={{ fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)' }}>{r}</span>)}
            </div>
          </div>

          {/* Project Idea status card */}
          <div className="ig-card">
            <div className="ig-card-head">
              <span className="ig-card-title">Project Idea Validation</span>
              {isLeader && (
                <button onClick={() => onNavigate('project-idea')} className="ig-link-btn">
                  {projectIdea ? 'Manage →' : 'Submit idea →'}
                </button>
              )}
            </div>
            {projectIdea ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', flex: 1 }}>{projectIdea.title}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 7, background: ideaMeta?.bg, color: ideaMeta?.color, border: `1px solid ${ideaMeta?.border}`, flexShrink: 0 }}>
                    {ideaMeta?.label}
                  </span>
                </div>
                {projectIdea.currentResult && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--surface-alt)', borderRadius: 8 }}>
                    <div style={{ width: 38, height: 38, borderRadius: 8, background: ideaMeta?.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: ideaMeta?.color }}>{projectIdea.currentResult.overallScore}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>AI Score: {projectIdea.currentResult.overallScore}/100</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{projectIdea.currentResult.summary}</div>
                    </div>
                  </div>
                )}
                <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                  {projectIdea.technologies.slice(0, 5).map(t => (
                    <span key={t} style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 5, background: 'rgba(66,116,217,0.1)', color: '#4274D9' }}>{t}</span>
                  ))}
                  {projectIdea.technologies.length > 5 && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>+{projectIdea.technologies.length - 5} more</span>}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0' }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(66,116,217,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4274D9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>No project idea submitted yet</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{isLeader ? 'Submit your project idea for AI validation.' : 'Waiting for the team leader to submit a project idea.'}</div>
                </div>
              </div>
            )}
          </div>

          <div className="ig-card">
            <div className="ig-card-head"><span className="ig-card-title">Supervisors</span><button onClick={() => onNavigate('find-supervisors')} className="ig-link-btn">Browse →</button></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <SupervisorCard supervisor={doctor} role="Doctor" status={doctor ? reqStatus[doctor.id] ?? 'accepted' : undefined} />
              <SupervisorCard supervisor={ta} role="Teaching Assistant" status={ta ? reqStatus[ta.id] ?? 'accepted' : undefined} />
            </div>
          </div>

          <div className="ig-card">
            <div className="ig-card-head"><span className="ig-card-title">Quick Actions</span></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
              {[
                { label: 'Open Channels', icon: '💬', action: () => onNavigate('collaboration') },
                ...(active ? [{ label: 'View Tasks', icon: '✅', action: () => onNavigate('tasks') }] : []),
                ...(active ? [{ label: 'Calendar', icon: '📅', action: () => onNavigate('calendar') }] : []),
                { label: 'Supervisors', icon: '🔍', action: () => onNavigate('find-supervisors') },
              ].map(a => (
                <button key={a.label} onClick={a.action} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '14px 10px', background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 10, cursor: 'pointer', transition: 'all 160ms ease' }}>
                  <span style={{ fontSize: 22 }}>{a.icon}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{a.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Members */}
      {tab === 'members' && (
        <div className="ig-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {members.map((m, i) => {
              const meta = SECTION_META[m.section]
              return (
                <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 0', borderBottom: i < members.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <button onClick={() => openProfile({ kind: 'member', id: m.id })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, position: 'relative', flexShrink: 0, borderRadius: '50%' }}>
                    <Avatar initials={m.avatar} photoUrl={m.id === ME ? me.photoUrl : m.photoUrl} size={38} color={meta.color} bg={meta.bg} />
                    {m.online && <div style={{ position: 'absolute', bottom: 0, right: 0, width: 10, height: 10, background: '#16a34a', borderRadius: '50%', border: '2px solid var(--surface)', pointerEvents: 'none' }} />}
                  </button>
                  <button onClick={() => openProfile({ kind: 'member', id: m.id })} style={{ flex: 1, background: 'none', border: 'none', cursor: 'pointer', padding: 0, textAlign: 'left' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{m.name}</span>
                      {m.role === 'leader' && <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: 'rgba(66,116,217,0.1)', color: '#4274D9' }}>LEADER</span>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>ID: {m.studentId} · {m.email}</div>
                  </button>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 6, background: meta.bg, color: meta.color }}>{meta.label}</span>
                    <span style={{ fontSize: 11, color: m.online ? '#16a34a' : 'var(--text-muted)' }}>{m.online ? '● Online' : '○ Away'}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Sections */}
      {tab === 'sections' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {sections.map(sec => {
            const meta = SECTION_META[sec]
            const secMembers = members.filter(m => m.section === sec)
            return (
              <div key={sec} className="ig-card" style={{ borderTop: `3px solid ${meta.color}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <span style={{ fontSize: 22 }}>{meta.icon}</span>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{meta.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{secMembers.length}/4 members</div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {secMembers.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => openProfile({ kind: 'member', id: m.id })}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 10px', background: 'var(--surface-raised)', borderRadius: 8, border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}
                    >
                      <Avatar initials={m.avatar} photoUrl={m.id === ME ? me.photoUrl : m.photoUrl} size={26} color={meta.color} bg={meta.bg} />
                      <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-primary)', flex: 1 }}>{m.name}</span>
                      {m.role === 'leader' && <span style={{ fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 4, background: 'rgba(66,116,217,0.1)', color: '#4274D9' }}>LEADER</span>}
                    </button>
                  ))}
                  {secMembers.length === 0 && (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', padding: '12px 0' }}>No members yet</div>
                  )}
                  {secMembers.length < 4 && (
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 4 }}>
                      {4 - secMembers.length} slot{4 - secMembers.length > 1 ? 's' : ''} available
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Join Requests (leader only) */}
      {tab === 'requests' && isLeader && (
        <div>
          {pendingRequests.length === 0 ? (
            <div className="ig-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>✅</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>No pending requests</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>All join requests have been handled.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {pendingRequests.map(req => {
                const meta = SECTION_META[req.section]
                return (
                  <div key={req.id} className="ig-card" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                    <Avatar initials={req.avatar} size={40} />
                    <div style={{ flex: 1, minWidth: 180 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 3 }}>{req.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 5 }}>ID: {req.universityId} · {req.department}</div>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 5, background: meta.bg, color: meta.color }}>
                        Wants: {meta.label}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>{timeAgo(req.requestedAt)}</div>
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                      <button
                        onClick={() => run(respondToJoinRequest, req.id, false)}
                        style={{ padding: '8px 14px', background: 'rgba(220,38,38,0.08)', border: '1.5px solid rgba(220,38,38,0.2)', borderRadius: 7, fontSize: 12.5, fontWeight: 600, color: '#dc2626', cursor: 'pointer' }}
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => run(respondToJoinRequest, req.id, true)}
                        style={{ padding: '8px 14px', background: 'rgba(22,163,74,0.1)', border: '1.5px solid rgba(22,163,74,0.25)', borderRadius: 7, fontSize: 12.5, fontWeight: 600, color: '#16a34a', cursor: 'pointer' }}
                      >
                        Accept
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Handled requests */}
          {handledRequests.length > 0 && (
            <div style={{ marginTop: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>Handled</div>
              {handledRequests.map(req => (
                <div key={req.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'var(--surface-alt)', borderRadius: 8, marginBottom: 8, border: '1px solid var(--border-subtle)', opacity: 0.7 }}>
                  <Avatar initials={req.avatar} size={30} />
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>{req.name}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 5, background: req.status === 'accepted' ? 'rgba(22,163,74,0.1)' : 'rgba(220,38,38,0.08)', color: req.status === 'accepted' ? '#16a34a' : '#dc2626' }}>
                    {req.status === 'accepted' ? 'Accepted' : 'Rejected'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

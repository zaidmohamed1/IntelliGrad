import { initialsOf } from '../../data/models'
import { useState } from 'react'
import type { Supervisor } from '../../data/models'
import Button from '../../components/ui/Button'
import Avatar from '../../components/Avatar'
import { useProfile } from '../../context/ProfileContext'
import { useStore } from '../../store/StoreContext'
import { requestSupervisor } from '../../store/actions'
import { allSupervisors, teamRequestStatus } from '../../store/selectors'

type Tab = 'all' | 'doctor' | 'ta';
const SCORE_THRESHOLD = 80;

/**
 * Browse supervisors. Sending a request follows the proposal order:
 * the leader can only ask once the idea passed the AI check, and only for a free Doctor / TA slot.
 */
export default function FindSupervisors() {
  const { openProfile } = useProfile()
  const { db, team, hasTeam, isLeader, projectIdea, run } = useStore()
  const [tab, setTab] = useState<Tab>('all')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const supervisors = allSupervisors(db)
  const selected: Supervisor | null = supervisors.find(s => s.id === selectedId) ?? null
  const setSelected = (s: Supervisor | null) => setSelectedId(s?.id ?? null)
  const requests = teamRequestStatus(db, team?.id)
  const ideaScore = projectIdea?.currentResult?.overallScore ?? 0
  const ideaReady = ideaScore >= SCORE_THRESHOLD

  /** Why the leader can't send a request to this supervisor (or null if they can). */
  const blockReason = (s: Supervisor): string | null => {
    if (!team) return null
    if (s.type === 'doctor' && team.doctorId) return 'Your team already has a Doctor.'
    if (s.type === 'ta' && team.taId) return 'Your team already has a Teaching Assistant.'
    if (!ideaReady) return projectIdea?.status === 'approved' ? null : `Submit your project idea first — requests open once your score reaches ${SCORE_THRESHOLD}%.`
    return null
  }

  const sendRequest = (id: string) => {
    if (team) run(requestSupervisor, team.id, id)
  }

  const filtered = supervisors.filter(s => {
    if (tab !== 'all' && s.type !== tab) return false
    if (search) {
      const q = search.toLowerCase()
      return s.name.toLowerCase().includes(q) || s.department.toLowerCase().includes(q) || s.interests.some(i => i.toLowerCase().includes(q))
    }
    return true
  })

  if (selected) {
    const reqStatus = requests[selected.id]
    return (
      <div className="ig-page-content" style={{ maxWidth: 620 }}>
        <button onClick={() => setSelected(null)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 13, marginBottom: 20, padding: 0 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          Back to browse
        </button>

        <div className="ig-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 18 }}>
            <Avatar initials={initialsOf(selected.name)} size={60} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: selected.type === 'doctor' ? 'rgba(66,116,217,0.1)' : 'rgba(139,92,246,0.1)', color: selected.type === 'doctor' ? '#4274D9' : '#8b5cf6' }}>
                  {selected.type === 'doctor' ? 'Doctor' : 'Teaching Assistant'}
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: selected.available && selected.projectsActive < selected.projectsMax ? 'rgba(22,163,74,0.1)' : 'rgba(220,38,38,0.08)', color: selected.available && selected.projectsActive < selected.projectsMax ? '#16a34a' : '#dc2626' }}>
                  {selected.available && selected.projectsActive < selected.projectsMax ? 'Available' : 'Full'}
                </span>
              </div>
              <h2 className="font-display" style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 4px' }}>{selected.name}</h2>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{selected.position} · {selected.department}</div>
            </div>
          </div>

          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: 16 }}>{selected.bio}</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', marginBottom: 16 }}>
            {[
              { k: 'Department', v: selected.department },
              { k: 'Position', v: selected.position },
              { k: 'Active Projects', v: `${selected.projectsActive} / ${selected.projectsMax}` },
              { k: 'Availability', v: selected.available && selected.projectsActive < selected.projectsMax ? 'Accepting requests' : 'Not available' },
            ].map(({ k, v }) => (
              <div key={k}>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)', marginBottom: 3 }}>{k}</div>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{v}</div>
              </div>
            ))}
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>Research Interests</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {selected.interests.map(i => (
                <span key={i} style={{ fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 20, background: 'var(--surface-alt)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>{i}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Request action */}
        {hasTeam && isLeader && blockReason(selected) && !requests[selected.id] ? (
          <div className="ig-card">
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{blockReason(selected)}</div>
          </div>
        ) : hasTeam && isLeader ? (
          <div className="ig-card">
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 12 }}>Send Supervision Request</div>
            {reqStatus === 'accepted' ? (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 14px', background: 'rgba(22,163,74,0.08)', border: '1.5px solid rgba(22,163,74,0.25)', borderRadius: 8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#16a34a' }}>Request accepted — {selected.name} is supervising your project.</span>
              </div>
            ) : reqStatus === 'pending' ? (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 14px', background: 'rgba(245,158,11,0.08)', border: '1.5px solid rgba(245,158,11,0.25)', borderRadius: 8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#d97706' }}>Request pending — waiting for {selected.name} to respond.</span>
              </div>
            ) : reqStatus === 'rejected' ? (
              <div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 14px', background: 'rgba(220,38,38,0.06)', border: '1.5px solid rgba(220,38,38,0.2)', borderRadius: 8, marginBottom: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#dc2626' }}>Request rejected. You may try another supervisor.</span>
                </div>
                <Button size="md" onClick={() => sendRequest(selected.id)}>Send New Request</Button>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 12 }}>
                  Sending a request notifies {selected.name} of your project. They can accept or decline.
                </p>
                <Button size="md" disabled={!selected.available || selected.projectsActive >= selected.projectsMax} onClick={() => sendRequest(selected.id)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                  Send Supervision Request
                </Button>
              </div>
            )}
          </div>
        ) : !hasTeam ? (
          <div className="ig-card">
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              You need to <strong>create or join a team</strong> before you can send supervision requests.
            </div>
          </div>
        ) : (
          <div className="ig-card">
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Only the <strong>Team Leader</strong> can send supervision requests.</div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="ig-page-content">
      <div className="ig-page-header">
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Find Supervisors</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>Browse Doctors and Teaching Assistants available for graduation project supervision.</p>
        </div>
      </div>

      {/* Where the team is: requests only open after the AI check */}
      {!(hasTeam && isLeader) ? null : (
        <div style={{ padding: '10px 14px', borderRadius: 10, marginBottom: 16, fontSize: 12.5, lineHeight: 1.5,
          background: ideaReady ? 'rgba(22,163,74,0.06)' : 'rgba(245,158,11,0.07)',
          border: `1px solid ${ideaReady ? 'rgba(22,163,74,0.2)' : 'rgba(245,158,11,0.25)'}`,
          color: 'var(--text-secondary)' }}>
          {projectIdea?.status === 'approved'
            ? 'Your idea is approved. You can still request a TA if your team has none.'
            : ideaReady
              ? 'Your idea reached the required score — send a request to one Doctor and one TA. The Doctor’s acceptance approves the idea.'
              : `Requests open after your project idea score reaches ${SCORE_THRESHOLD}%.`}
        </div>
      )}

      {/* Search + tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            className="ig-input"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, department, or interest…"
            style={{ paddingLeft: 34 }}
          />
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {(['all', 'doctor', 'ta'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: '8px 14px', borderRadius: 8, fontSize: 13, fontWeight: tab === t ? 700 : 500,
              background: tab === t ? 'var(--brand-blue)' : 'var(--surface-alt)',
              color: tab === t ? '#fff' : 'var(--text-secondary)',
              border: 'none', cursor: 'pointer',
            }}>
              {t === 'all' ? 'All' : t === 'doctor' ? 'Doctors' : 'TAs'}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>🔍</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>No results found</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>Try a different search or filter.</div>
        </div>
      ) : (
        <div className="ig-supervisor-grid">
          {filtered.map(sup => {
            const reqStatus = requests[sup.id]
            const isDoctor = sup.type === 'doctor'
            const full = !sup.available || sup.projectsActive >= sup.projectsMax
            return (
              <div key={sup.id} className="ig-card ig-supervisor-card" onClick={() => setSelected(sup)} style={{ cursor: 'pointer' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 12 }}>
                  <button onClick={e => { e.stopPropagation(); openProfile({ kind: 'supervisor', id: sup.id }) }} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, borderRadius: '50%', flexShrink: 0 }}>
                    <Avatar initials={initialsOf(sup.name)} size={44} />
                  </button>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{sup.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>{sup.position}</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 5, background: isDoctor ? 'rgba(66,116,217,0.1)' : 'rgba(139,92,246,0.1)', color: isDoctor ? '#4274D9' : '#8b5cf6' }}>
                        {isDoctor ? 'Doctor' : 'TA'}
                      </span>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 5, background: full ? 'rgba(220,38,38,0.08)' : 'rgba(22,163,74,0.1)', color: full ? '#dc2626' : '#16a34a' }}>
                        {full ? 'Full' : 'Available'}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 10 }}>{sup.department} · {sup.projectsActive}/{sup.projectsMax} projects</div>

                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 10, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{sup.bio}</p>

                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 12 }}>
                  {sup.interests.slice(0, 3).map(i => (
                    <span key={i} style={{ fontSize: 10.5, fontWeight: 600, padding: '2px 8px', borderRadius: 12, background: 'var(--surface-alt)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>{i}</span>
                  ))}
                  {sup.interests.length > 3 && <span style={{ fontSize: 10.5, color: 'var(--text-muted)', padding: '2px 6px' }}>+{sup.interests.length - 3}</span>}
                </div>

                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {reqStatus === 'accepted' ? (
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#16a34a' }}>✓ Supervising your team</span>
                  ) : reqStatus === 'pending' ? (
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#d97706' }}>⏳ Request pending</span>
                  ) : reqStatus === 'rejected' ? (
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#dc2626' }}>✗ Request rejected</span>
                  ) : (
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>View profile</span>
                  )}
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6"/>
                  </svg>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

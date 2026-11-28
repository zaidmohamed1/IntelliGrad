import { useState } from 'react'
import Button from '../../components/ui/Button'
import Avatar from '../../components/Avatar'
import { MAX_TEAM_SIZE, SECTION_META } from '../../data/models'
import { JOINABLE_TEAM_ID } from '../../data/seed'
import { useStore } from '../../store/StoreContext'
import { getSupervisor, getTeam, teamMembers } from '../../store/selectors'
import type { SectionKey } from '../../data/models'

interface Props {
  /** Back to the dashboard (also used after the request is sent). */
  onBack: () => void
}

type Step = 'input' | 'preview' | 'pending'

const SECTION_OPTIONS: { key: SectionKey; label: string; icon: string }[] = [
  { key: 'uiux',     label: 'UI/UX',    icon: '🎨' },
  { key: 'frontend', label: 'Frontend', icon: '⚡' },
  { key: 'backend',  label: 'Backend',  icon: '🔧' },
  { key: 'ai',       label: 'AI',       icon: '🤖' },
]

export default function JoinTeam({ onBack }: Props) {
  const { db, membership, requestToJoin } = useStore()
  const [step, setStep] = useState<Step>(membership.kind === 'pending' ? 'pending' : 'input')
  const [foundId, setFoundId] = useState('')
  const [teamId, setTeamId] = useState('')
  const [inputError, setInputError] = useState('')
  const [loading, setLoading] = useState(false)
  const [section, setSection] = useState<SectionKey | ''>('')

  const team = getTeam(db, membership.kind === 'pending' ? membership.teamId : foundId)
  const members = team ? teamMembers(db, team.id) : []
  const doctor = getSupervisor(db, team?.doctorId)
  const pendingSection = membership.kind === 'pending'
    ? db.joinRequests.find(r => r.id === membership.requestId)?.section ?? section
    : section

  const handleSearch = () => {
    const id = teamId.trim().toUpperCase()
    if (!id) { setInputError('Enter a Team ID.'); return }
    const found = getTeam(db, id)
    if (!found) { setInputError('Team not found. Check the ID and try again.'); return }
    if (found.memberIds.length >= MAX_TEAM_SIZE) { setInputError(`${found.name} is full (${MAX_TEAM_SIZE} members).`); return }
    setLoading(true)
    setTimeout(() => { setLoading(false); setFoundId(found.id); setStep('preview') }, 600)
  }

  const handleRequest = () => {
    if (!section || !team) return
    requestToJoin(team.id, section)
    setStep('pending')
  }

  // The leader accepted (or declined) while this page was open.
  if (step === 'pending' && membership.kind !== 'pending') {
    return (
      <div className="ig-page-content" style={{ maxWidth: 520, textAlign: 'center' }}>
        <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>
          {membership.kind === 'member' ? 'You’re in! 🎉' : 'Request declined'}
        </h2>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 }}>
          {membership.kind === 'member' ? 'The Team Leader accepted your request.' : 'Try another Team ID.'}
        </p>
        <Button size="lg" fullWidth onClick={membership.kind === 'member' ? onBack : () => setStep('input')}>
          {membership.kind === 'member' ? 'Go to Dashboard' : 'Search again'}
        </Button>
      </div>
    )
  }

  if (step === 'pending' && team) {
    return (
      <div className="ig-page-content" style={{ maxWidth: 520, textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', width: 72, height: 72, borderRadius: '50%', background: 'rgba(245,158,11,0.1)', border: '2px solid rgba(245,158,11,0.35)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>Request Sent!</h2>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: 380, margin: '0 auto 24px' }}>
          Your request to join <strong>{team.name}</strong> as <strong>{SECTION_META[pendingSection as SectionKey]?.label}</strong> has been sent to the Team Leader.
        </p>

        <div className="ig-card" style={{ textAlign: 'left', marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)', marginBottom: 10 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b', flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Pending Approval</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Waiting for {members.find(m => m.role === 'leader')?.name ?? 'the leader'} to respond</div>
            </div>
          </div>
          {[
            { k: 'Team', v: team.name },
            { k: 'Team ID', v: team.id },
            { k: 'Section', v: SECTION_META[pendingSection as SectionKey]?.label },
            { k: 'Status', v: 'Pending' },
          ].map(({ k, v }) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13, borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ color: 'var(--text-muted)' }}>{k}</span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{v}</span>
            </div>
          ))}
        </div>

        <Button size="lg" fullWidth onClick={onBack}>
          Go to Dashboard
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </Button>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10 }}>You'll get a notification when the Team Leader responds.</p>
      </div>
    )
  }

  if (step === 'preview' && team) {
    const leader = members.find(m => m.role === 'leader')
    return (
      <div className="ig-page-content" style={{ maxWidth: 560 }}>
        <div style={{ marginBottom: 24 }}>
          <button onClick={() => setStep('input')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 13, marginBottom: 14, padding: 0 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            Back to search
          </button>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>Team Found</h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>Review the team details and choose your section before requesting to join.</p>
        </div>

        {/* Team card */}
        <div className="ig-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 3, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{team.name}</div>
              <code style={{ fontSize: 11, background: 'var(--surface-alt)', padding: '2px 8px', borderRadius: 5, color: 'var(--text-muted)' }}>{team.id}</code>
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 8, background: 'rgba(22,163,74,0.1)', color: '#16a34a', border: '1px solid rgba(22,163,74,0.2)' }}>Accepting</span>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55, marginBottom: 14 }}>{team.description}</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', fontSize: 12, marginBottom: 14 }}>
            {[
              { k: 'Department', v: team.department },
              { k: 'Members', v: `${members.length} / ${MAX_TEAM_SIZE}` },
              { k: 'Doctor', v: doctor?.name ?? 'Not assigned yet' },
              { k: 'Leader', v: leader?.name || '—' },
            ].map(({ k, v }) => (
              <div key={k}>
                <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>{k}</div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{v}</div>
              </div>
            ))}
          </div>

          {/* Section slots */}
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>Section Slots</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SECTION_OPTIONS.map(s => {
              const count = members.filter(m => m.section === s.key).length
              const full = count >= 4
              const meta = SECTION_META[s.key]
              return (
                <div key={s.key} style={{
                  display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px',
                  borderRadius: 8, background: meta.bg, border: `1.5px solid ${meta.color}30`,
                  opacity: full ? 0.5 : 1,
                }}>
                  <span style={{ fontSize: 13 }}>{s.icon}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: meta.color }}>{s.label}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{count}/4</span>
                  {full && <span style={{ fontSize: 10, color: 'var(--error)' }}>Full</span>}
                </div>
              )
            })}
          </div>
        </div>

        {/* Members */}
        <div className="ig-card" style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>Current Members</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {members.map(m => {
              const meta = SECTION_META[m.section]
              return (
                <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar initials={m.avatar} size={28} color={meta.color} bg={meta.bg} />
                  <div style={{ flex: 1, fontSize: 12.5, fontWeight: 500, color: 'var(--text-primary)' }}>
                    {m.name} {m.role === 'leader' && <span style={{ fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 4, background: 'rgba(66,116,217,0.1)', color: '#4274D9', marginLeft: 4 }}>LEADER</span>}
                  </div>
                  <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 6, background: meta.bg, color: meta.color, fontWeight: 600 }}>{meta.label}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Section selection */}
        <div className="ig-card" style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 12 }}>Choose your section</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {SECTION_OPTIONS.map(s => {
              const count = members.filter(m => m.section === s.key).length
              const full = count >= 4
              const sel = section === s.key
              const meta = SECTION_META[s.key]
              return (
                <button
                  key={s.key}
                  disabled={full}
                  onClick={() => setSection(s.key)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px',
                    borderRadius: 8, cursor: full ? 'not-allowed' : 'pointer', textAlign: 'left',
                    background: sel ? meta.bg : 'var(--surface-alt)',
                    border: `1.5px solid ${sel ? meta.color : 'var(--border)'}`,
                    opacity: full ? 0.45 : 1,
                    transition: 'all 150ms ease',
                  }}
                >
                  <span style={{ fontSize: 18 }}>{s.icon}</span>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: sel ? meta.color : 'var(--text-primary)' }}>{s.label}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{count}/4 {full ? '· Full' : ''}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <Button size="lg" fullWidth disabled={!section} onClick={handleRequest}>
          Request to Join
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </Button>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10, textAlign: 'center' }}>Your request will be reviewed by the Team Leader.</p>
      </div>
    )
  }

  return (
    <div className="ig-page-content" style={{ maxWidth: 520 }}>
      <div style={{ marginBottom: 28 }}>
        <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6, letterSpacing: '-0.4px' }}>
          Join a Team
        </h2>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Enter the Team ID shared by your Team Leader to find and request to join a team.
        </p>
      </div>

      <div className="ig-card" style={{ marginBottom: 20 }}>
        <label className="ig-label">Team ID</label>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            className={`ig-input${inputError ? ' error' : ''}`}
            value={teamId}
            onChange={e => { setTeamId(e.target.value.toUpperCase()); setInputError('') }}
            placeholder={`e.g. ${JOINABLE_TEAM_ID}`}
            style={{ flex: 1, letterSpacing: 1, fontFamily: 'monospace', fontSize: 15 }}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
          />
          <Button size="md" loading={loading} onClick={handleSearch}>
            Search
          </Button>
        </div>
        {inputError && <div className="ig-error" style={{ marginTop: 6 }}>{inputError}</div>}
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.5 }}>
          Tip: try <code style={{ fontSize: 11, background: 'var(--surface-alt)', padding: '1px 5px', borderRadius: 4 }}>{JOINABLE_TEAM_ID}</code> (SmartGrad AI) to see a team preview.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 10, padding: '14px 16px', background: 'var(--surface-alt)', borderRadius: 10, border: '1px solid var(--border-subtle)', marginBottom: 24 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}>
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
          After requesting, the Team Leader can accept or reject your request. You'll receive a notification with their decision.
        </p>
      </div>

      <Button variant="secondary" size="lg" onClick={onBack}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        Back to Dashboard
      </Button>
    </div>
  )
}

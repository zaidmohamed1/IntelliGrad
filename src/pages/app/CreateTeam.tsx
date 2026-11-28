import { useState } from 'react'
import type { AppFormData } from '../../types'
import { DEPARTMENTS } from '../../types'
import Button from '../../components/ui/Button'
import { PROJECT_TYPES, ROLE_SUGGESTIONS, ROLE_TO_SECTION, type ProjectTypeId } from '../../data/models'
import { useStore } from '../../store/StoreContext'

interface Props {
  formData: AppFormData
  /** Called after the team exists, to open the team page. */
  onCreated: () => void
  onBack: () => void
}

type Step = 'type' | 'roles' | 'info' | 'created'

// Project types, suggested roles and role → section live in data/models.ts (shared with the store).

const ROLE_ICONS: Record<string, string> = {
  'UI/UX Designer':    '🎨',
  'Frontend Developer':'⚡',
  'Mobile Developer':  '📱',
  'Desktop Developer': '🖥️',
  'Backend Developer': '🔧',
  'AI / ML Engineer':  '🤖',
  'IoT Engineer':      '🔌',
}


// ── Step indicator ────────────────────────────────────────────────────────────
const STEP_LABELS = ['Project Type', 'Project Roles', 'Team Info']
function StepBar({ current }: { current: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 28 }}>
      {STEP_LABELS.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <div key={label} style={{ display: 'flex', alignItems: 'center', flex: i < STEP_LABELS.length - 1 ? 1 : 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <div style={{
                width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: done ? '#16a34a' : active ? 'var(--brand-blue)' : 'var(--surface-alt)',
                border: `2px solid ${done ? '#16a34a' : active ? 'var(--brand-blue)' : 'var(--border)'}`,
                fontSize: 11, fontWeight: 800,
                color: done || active ? '#fff' : 'var(--text-muted)',
                transition: 'all 200ms ease',
              }}>
                {done ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                ) : i + 1}
              </div>
              <span style={{ fontSize: 12.5, fontWeight: active ? 700 : 500, color: active ? 'var(--text-primary)' : done ? '#16a34a' : 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                {label}
              </span>
            </div>
            {i < STEP_LABELS.length - 1 && (
              <div style={{ flex: 1, height: 2, background: done ? '#16a34a' : 'var(--border-subtle)', margin: '0 10px', borderRadius: 1, transition: 'background 200ms ease' }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function CreateTeam({ formData, onCreated, onBack }: Props) {
  const { createTeam } = useStore()
  const [step, setStep] = useState<Step>('type')
  const [projectType, setProjectType] = useState<ProjectTypeId | null>(null)
  const [selectedRoles, setSelectedRoles] = useState<string[]>([])
  const [teamName, setTeamName] = useState('')
  const [description, setDescription] = useState('')
  const [department, setDepartment] = useState(formData.department || '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [teamId, setTeamId] = useState('')
  const [copied, setCopied] = useState(false)

  const toggleRole = (role: string) =>
    setSelectedRoles(prev => prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role])

  const handleSelectType = (id: ProjectTypeId) => {
    setProjectType(id)
    setSelectedRoles(ROLE_SUGGESTIONS[id])
    setStep('roles')
  }

  const handleRolesContinue = () => {
    if (selectedRoles.length === 0) return
    setStep('info')
  }

  const handleCreate = () => {
    const e: Record<string, string> = {}
    if (!teamName.trim()) e.teamName = 'Team name is required.'
    if (!description.trim()) e.description = 'Project description is required.'
    if (!department) e.department = 'Department is required.'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    setTeamId(createTeam({ name: teamName.trim(), description: description.trim(), department, projectType: projectType!, roles: selectedRoles }))
    setStep('created')
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(teamId).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const typeMeta = PROJECT_TYPES.find(t => t.id === projectType)
  const stepIndex = step === 'type' ? 0 : step === 'roles' ? 1 : 2

  // ── Success screen ──────────────────────────────────────────────────────────
  if (step === 'created') {
    return (
      <div className="ig-page-content" style={{ maxWidth: 560 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ display: 'inline-flex', width: 72, height: 72, borderRadius: '50%', background: 'rgba(22,163,74,0.1)', border: '2px solid rgba(22,163,74,0.35)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h2 className="font-display" style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>Team created!</h2>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: 420, margin: '0 auto' }}>
            <strong>{teamName}</strong> is now live. Share your Team ID so others can request to join.
          </p>
        </div>

        {/* Team ID */}
        <div className="ig-card" style={{ marginBottom: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>Your Team ID</div>
          <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: 2, color: 'var(--brand-blue)', fontFamily: 'monospace', marginBottom: 12 }}>{teamId}</div>
          <button
            onClick={handleCopy}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '10px 20px', borderRadius: 8, fontSize: 14, fontWeight: 600,
              background: copied ? 'rgba(22,163,74,0.1)' : 'var(--surface-alt)',
              border: `1.5px solid ${copied ? 'rgba(22,163,74,0.3)' : 'var(--border)'}`,
              color: copied ? '#16a34a' : 'var(--text-primary)',
              cursor: 'pointer', transition: 'all 200ms ease',
            }}
          >
            {copied ? (
              <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Copied!</>
            ) : (
              <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy Team ID</>
            )}
          </button>
        </div>

        {/* Summary */}
        <div className="ig-card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px', marginBottom: 14 }}>
            {[
              { k: 'Project Name', v: teamName },
              { k: 'Project Type', v: typeMeta?.label || '' },
              { k: 'Department', v: department },
              { k: 'Your Role', v: 'Team Leader' },
            ].map(({ k, v }) => (
              <div key={k}>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 2 }}>{k}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{v}</div>
              </div>
            ))}
          </div>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 8 }}>Project Roles</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {selectedRoles.map(r => (
                <span key={r} style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 10px', borderRadius: 20, background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)', border: '1px solid rgba(66,116,217,0.2)' }}>
                  {ROLE_ICONS[r] || '👤'} {r}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Next steps */}
        <div className="ig-card" style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>Next steps</div>
          {[
            'Share your Team ID and accept join requests on the Team page',
            'Submit your Project Idea — AI checks it against previous projects',
            'After it passes, request a Doctor and a TA to supervise it',
            'Once the Doctor approves, tasks and the calendar open',
          ].map((s, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '7px 0', borderBottom: i < 3 ? '1px solid var(--border-subtle)' : 'none' }}>
              <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgba(66,116,217,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 10, fontWeight: 700, color: 'var(--brand-blue)' }}>{i + 1}</div>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{s}</span>
            </div>
          ))}
        </div>

        <Button fullWidth size="lg" onClick={onCreated}>
          Go to Team Workspace
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </Button>
      </div>
    )
  }

  return (
    <div className="ig-page-content" style={{ maxWidth: 600 }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6, letterSpacing: '-0.4px' }}>
          Create Your Team
        </h2>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Set up your graduation project team. You'll become the Team Leader.
        </p>
      </div>

      <StepBar current={stepIndex} />

      {/* ── Step 1: Project Type ── */}
      {step === 'type' && (
        <div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>What type of project are you building?</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Your selection suggests the right project roles for your team.</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 12, marginBottom: 24 }}>
            {PROJECT_TYPES.map(pt => (
              <button
                key={pt.id}
                onClick={() => handleSelectType(pt.id)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8,
                  padding: '16px 16px', borderRadius: 12, cursor: 'pointer', textAlign: 'left',
                  background: 'var(--surface)', border: '2px solid var(--border)',
                  transition: 'all 180ms ease',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--brand-blue)'
                  e.currentTarget.style.background = 'rgba(66,116,217,0.04)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border)'
                  e.currentTarget.style.background = 'var(--surface)'
                }}
              >
                <span style={{ fontSize: 28 }}>{pt.icon}</span>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 3 }}>{pt.label}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.4 }}>{pt.desc}</div>
                </div>
              </button>
            ))}
          </div>
          <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 13, padding: 0 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            Back
          </button>
        </div>
      )}

      {/* ── Step 2: Project Roles ── */}
      {step === 'roles' && projectType && (
        <div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 22 }}>{typeMeta?.icon}</span>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{typeMeta?.label}</div>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
            These are the suggested project roles for your team. Toggle to customize.
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {ROLE_SUGGESTIONS[projectType].map(role => {
              const selected = selectedRoles.includes(role)
              return (
                <button
                  key={role}
                  onClick={() => toggleRole(role)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px',
                    borderRadius: 10, cursor: 'pointer', textAlign: 'left',
                    background: selected ? 'rgba(66,116,217,0.07)' : 'var(--surface-alt)',
                    border: `2px solid ${selected ? 'var(--brand-blue)' : 'var(--border)'}`,
                    boxShadow: selected ? '0 0 0 3px var(--ring)' : 'none',
                    transition: 'all 180ms ease',
                  }}
                >
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: selected ? 'rgba(66,116,217,0.12)' : 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0, border: '1px solid var(--border-subtle)', transition: 'all 180ms ease' }}>
                    {ROLE_ICONS[role] || '👤'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: selected ? 'var(--brand-blue)' : 'var(--text-primary)', marginBottom: 2 }}>{role}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>1–4 students · {ROLE_TO_SECTION[role] || 'general'} track</div>
                  </div>
                  <div style={{
                    width: 22, height: 22, borderRadius: '50%', border: `2px solid ${selected ? 'var(--brand-blue)' : 'var(--border)'}`,
                    background: selected ? 'var(--brand-blue)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    transition: 'all 180ms ease',
                  }}>
                    {selected && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                  </div>
                </button>
              )
            })}
          </div>

          <div style={{ display: 'flex', gap: 10, padding: '10px 14px', background: 'rgba(66,116,217,0.05)', border: '1px solid rgba(66,116,217,0.14)', borderRadius: 8, marginBottom: 24 }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <p style={{ fontSize: 12, color: 'var(--brand-blue)', lineHeight: 1.55, margin: 0 }}>
              Maximum 10 students · 1–4 per role · Technology details are added later in the Project Idea workflow.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <Button variant="secondary" size="lg" onClick={() => setStep('type')} style={{ flex: '0 0 auto' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              Back
            </Button>
            <Button size="lg" fullWidth onClick={handleRolesContinue} disabled={selectedRoles.length === 0}>
              Continue
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 3: Team Info ── */}
      {step === 'info' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Chosen type + roles summary */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '10px 14px', background: 'var(--surface-alt)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginRight: 4 }}>{typeMeta?.icon} {typeMeta?.label} ·</span>
            {selectedRoles.map(r => (
              <span key={r} style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)' }}>{r}</span>
            ))}
          </div>

          {/* Team name */}
          <div>
            <label className="ig-label">Project / Team Name <span style={{ color: 'var(--error)' }}>*</span></label>
            <input
              className={`ig-input${errors.teamName ? ' error' : ''}`}
              value={teamName}
              onChange={e => { setTeamName(e.target.value); setErrors(p => ({ ...p, teamName: '' })) }}
              placeholder="e.g. SmartGrad AI"
            />
            {errors.teamName && <div className="ig-error">{errors.teamName}</div>}
          </div>

          {/* Description */}
          <div>
            <label className="ig-label">Project Description <span style={{ color: 'var(--error)' }}>*</span></label>
            <textarea
              className={`ig-input${errors.description ? ' error' : ''}`}
              value={description}
              onChange={e => { setDescription(e.target.value); setErrors(p => ({ ...p, description: '' })) }}
              placeholder="Briefly describe your graduation project idea…"
              rows={3}
              style={{ resize: 'vertical', minHeight: 90 }}
            />
            {errors.description && <div className="ig-error">{errors.description}</div>}
          </div>

          {/* Department */}
          <div>
            <label className="ig-label">Department <span style={{ color: 'var(--error)' }}>*</span></label>
            <select
              className={`ig-input${errors.department ? ' error' : ''}`}
              value={department}
              onChange={e => { setDepartment(e.target.value); setErrors(p => ({ ...p, department: '' })) }}
            >
              <option value="">Select department…</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            {errors.department && <div className="ig-error">{errors.department}</div>}
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <Button variant="secondary" size="lg" onClick={() => setStep('roles')} style={{ flex: '0 0 auto' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              Back
            </Button>
            <Button size="lg" fullWidth onClick={handleCreate}>
              Create Team
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

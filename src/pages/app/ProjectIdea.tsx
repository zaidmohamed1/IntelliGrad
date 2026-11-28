import { useState, useEffect } from 'react'
import { DEPARTMENTS } from '../../types'
import type { AppFormData } from '../../types'
import type { AppView } from '../../routes/paths'
import Button from '../../components/ui/Button'
import {
  ROLE_TO_SECTION, SECTION_META,
  type AICriterion, type AIValidationResult, type ProjectIdea as ProjectIdeaData, type ProjectIdeaStatus, type SectionKey,
} from '../../data/models'
import { PRIOR_PROJECTS } from '../../data/priorProjects'
import { IDEA_STATUS_META } from '../../constants/status'
import { useStore } from '../../store/StoreContext'
import { saveIdeaDraft, submitIdea, type IdeaFields } from '../../store/actions'

interface Props {
  formData: AppFormData
  onNavigate: (v: AppView) => void
}

type View = 'form' | 'confirm' | 'analyzing' | 'result' | 'history'

const SECTIONS: { key: SectionKey; label: string; icon: string }[] = [
  { key: 'uiux',     label: 'UI/UX',    icon: '🎨' },
  { key: 'frontend', label: 'Frontend', icon: '⚡' },
  { key: 'backend',  label: 'Backend',  icon: '🔧' },
  { key: 'ai',       label: 'AI',       icon: '🤖' },
]

const STATUS_META: Record<ProjectIdeaStatus, { label: string; color: string; bg: string; border: string }> = IDEA_STATUS_META

function ScoreBar({ score, color }: { score: number; color: string }) {
  return (
    <div style={{ height: 5, background: 'var(--surface-alt)', borderRadius: 3, overflow: 'hidden', marginTop: 5 }}>
      <div style={{ height: '100%', width: `${score}%`, background: color, borderRadius: 3, transition: 'width 800ms ease' }} />
    </div>
  )
}

function CriterionRow({ c }: { c: AICriterion }) {
  const color = c.score >= 80 ? '#16a34a' : c.score >= 55 ? '#f59e0b' : '#dc2626'
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</span>
        <span style={{ fontSize: 12, fontWeight: 700, color }}>{c.score}/100</span>
      </div>
      <ScoreBar score={c.score} color={color} />
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 5, lineHeight: 1.5 }}>{c.comment}</div>
    </div>
  )
}

function StatusBadge({ status }: { status: ProjectIdeaStatus }) {
  const m = STATUS_META[status]
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: m.bg, color: m.color, border: `1px solid ${m.border}` }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: m.color, flexShrink: 0 }} />
      {m.label}
    </span>
  )
}

// ── Tag input component ────────────────────────────────────────────────────────
function TagInput({ tags, onChange, placeholder }: { tags: string[]; onChange: (t: string[]) => void; placeholder: string }) {
  const [draft, setDraft] = useState('')
  const add = (val: string) => {
    const v = val.trim()
    if (v && !tags.includes(v)) onChange([...tags, v])
    setDraft('')
  }
  return (
    <div style={{ border: '1.5px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--input-bg)', padding: '6px 10px', display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', minHeight: 44 }}>
      {tags.map(t => (
        <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 12, background: 'rgba(66,116,217,0.1)', color: '#4274D9', fontSize: 12.5, fontWeight: 600, border: '1px solid rgba(66,116,217,0.2)' }}>
          {t}
          <button onClick={() => onChange(tags.filter(x => x !== t))} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#4274D9', lineHeight: 1, fontSize: 14, display: 'flex', alignItems: 'center' }}>×</button>
        </span>
      ))}
      <input
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(draft) } }}
        onBlur={() => add(draft)}
        placeholder={tags.length === 0 ? placeholder : 'Add more…'}
        style={{ border: 'none', outline: 'none', background: 'none', fontSize: 13.5, color: 'var(--text-primary)', minWidth: 120, flex: 1, fontFamily: 'inherit' }}
      />
    </div>
  )
}

// ── Analyzing state ────────────────────────────────────────────────────────────
function AnalyzingScreen() {
  const [step, setStep] = useState(0)
  const steps = [
    'Reading the project description…',
    `Comparing with ${PRIOR_PROJECTS.length} previous graduation projects…`,
    'Looking for duplicate or very similar ideas…',
    'Checking the problem statement and solution…',
    'Scoring originality and scope…',
    'Generating feedback…',
  ]
  useEffect(() => {
    const id = setInterval(() => setStep(s => Math.min(s + 1, steps.length - 1)), 900)
    return () => clearInterval(id)
  }, [])
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 420, textAlign: 'center', padding: 40 }}>
      <style>{`
        @keyframes aiPulse { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.08);opacity:0.85} }
        @keyframes orbitA  { from{transform:rotate(0deg) translateY(-38px)} to{transform:rotate(360deg) translateY(-38px)} }
        @keyframes orbitB  { from{transform:rotate(120deg) translateY(-38px)} to{transform:rotate(480deg) translateY(-38px)} }
        @keyframes orbitC  { from{transform:rotate(240deg) translateY(-38px)} to{transform:rotate(600deg) translateY(-38px)} }
      `}</style>
      <div style={{ position: 'relative', width: 100, height: 100, marginBottom: 28 }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'linear-gradient(135deg,rgba(41,54,129,0.15),rgba(66,116,217,0.15))', animation: 'aiPulse 2s ease-in-out infinite', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'linear-gradient(135deg, #293681, #4274D9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a4 4 0 0 1 4 4v1h1a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-1v1a4 4 0 0 1-8 0v-1H7a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3h1V6a4 4 0 0 1 4-4z"/>
              <circle cx="9" cy="10" r="1" fill="#fff"/><circle cx="15" cy="10" r="1" fill="#fff"/>
            </svg>
          </div>
        </div>
        {['orbitA','orbitB','orbitC'].map((a,i) => (
          <div key={a} style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <div style={{ width:8, height:8, borderRadius:'50%', background:['#4274D9','#95CCDD','#293681'][i], animation:`${a} ${2+i*0.4}s linear infinite` }} />
          </div>
        ))}
      </div>
      <h3 className="font-display" style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>AI is analyzing your project…</h3>
      <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 28 }}>This usually takes a few seconds.</p>
      <div style={{ width: '100%', maxWidth: 340, background: 'var(--surface-alt)', borderRadius: 10, border: '1px solid var(--border-subtle)', overflow: 'hidden' }}>
        {steps.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', borderBottom: i < steps.length - 1 ? '1px solid var(--border-subtle)' : 'none', opacity: i <= step ? 1 : 0.3, transition: 'opacity 400ms ease' }}>
            <div style={{ width: 16, height: 16, borderRadius: '50%', flexShrink: 0, background: i < step ? 'rgba(22,163,74,0.15)' : i === step ? 'rgba(66,116,217,0.15)' : 'var(--surface)', border: `1.5px solid ${i < step ? '#16a34a' : i === step ? '#4274D9' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {i < step && <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
              {i === step && <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#4274D9', animation: 'aiPulse 1s ease-in-out infinite' }} />}
            </div>
            <span style={{ fontSize: 12.5, color: i <= step ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: i === step ? 600 : 400 }}>{s}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Result screen ──────────────────────────────────────────────────────────────
function ResultScreen({
  result,
  idea,
  onEdit,
  onResubmit,
  onGoToWorkspace,
  onViewHistory,
}: {
  result: AIValidationResult
  idea: ProjectIdeaData
  onEdit: () => void
  onResubmit: () => void
  onGoToWorkspace: () => void
  onViewHistory: () => void
}) {
  const isApproved = result.status === 'validated' || (result.overallScore >= 80 && result.status !== 'rejected')
  const isRevision = result.status === 'needs_revision' && result.overallScore < 80
  const isRejected = result.status === 'rejected'

  const scoreColor = result.overallScore >= 80 ? '#16a34a' : result.overallScore >= 55 ? '#f59e0b' : '#dc2626'
  const scoreBg = result.overallScore >= 80 ? 'rgba(22,163,74,0.1)' : result.overallScore >= 55 ? 'rgba(245,158,11,0.08)' : 'rgba(220,38,38,0.08)'

  return (
    <div>
      {/* Result header */}
      <div className="ig-card" style={{ marginBottom: 20, borderTop: `4px solid ${isApproved ? '#16a34a' : isRevision ? '#f59e0b' : '#dc2626'}` }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          {/* Score circle */}
          <div style={{ width: 72, height: 72, borderRadius: '50%', background: scoreBg, border: `3px solid ${scoreColor}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: scoreColor, lineHeight: 1 }}>{result.overallScore}</div>
            <div style={{ fontSize: 9, fontWeight: 700, color: scoreColor, textTransform: 'uppercase', letterSpacing: '0.5px' }}>/ 100</div>
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
              <StatusBadge status={isApproved ? 'validated' : result.status} />
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Analyzed {new Date(result.analyzedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <h3 className="font-display" style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6, letterSpacing: '-0.3px' }}>
              {isApproved ? '🎉 Passed the AI check' : isRevision ? '⚠️ Revision Required' : '❌ Rejected — duplicate idea'}
            </h3>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>{result.summary}</p>
          </div>
        </div>

        {isApproved && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button size="md" onClick={onGoToWorkspace}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              {idea.status === 'approved' ? 'Go to Project Workspace' : 'Request Supervisors'}
            </Button>
            <Button variant="secondary" size="md" onClick={onViewHistory}>View History</Button>
          </div>
        )}
        {(isRevision || isRejected) && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button size="md" onClick={onEdit}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Edit Project Idea
            </Button>
            <Button variant="secondary" size="md" onClick={onResubmit}>Resubmit</Button>
            <Button variant="ghost" size="md" onClick={onViewHistory}>View History</Button>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }} className="ig-result-grid">
        {/* Strengths */}
        <div className="ig-card">
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: '#16a34a', marginBottom: 12 }}>✓ Strengths</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {result.strengths.map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'rgba(22,163,74,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{s}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Concerns */}
        <div className="ig-card">
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: '#dc2626', marginBottom: 12 }}>⚠ Concerns</div>
          {result.concerns.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>No major concerns.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {result.concerns.map((c, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'rgba(220,38,38,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                    <span style={{ fontSize: 10, fontWeight: 800, color: '#dc2626' }}>!</span>
                  </div>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{c}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Suggestions */}
      {result.suggestions.length > 0 && (
        <div className="ig-card" style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: '#4274D9', marginBottom: 12 }}>💡 Suggestions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {result.suggestions.map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 12px', background: 'rgba(66,116,217,0.04)', borderRadius: 8, border: '1px solid rgba(66,116,217,0.1)' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand-blue)', flexShrink: 0, marginTop: 1 }}>{i + 1}.</span>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{s}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Duplicate check: closest previous projects */}
      <div className="ig-card" style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>Closest previous projects</div>
        {result.similarProjects.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>No similar project found in the archive.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {result.similarProjects.map(p => {
              const pct = Math.round(p.similarity * 100)
              const color = pct >= 45 ? '#dc2626' : pct >= 25 ? '#f59e0b' : '#16a34a'
              return (
                <div key={p.title}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.title} <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>· {p.year}</span></span>
                    <span style={{ fontWeight: 700, color, flexShrink: 0 }}>{pct}% similar</span>
                  </div>
                  <ScoreBar score={pct} color={color} />
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Criteria breakdown */}
      <div className="ig-card">
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 16 }}>Evaluation Criteria</div>
        {result.criteria.map(c => <CriterionRow key={c.name} c={c} />)}
      </div>
    </div>
  )
}

// ── History screen ─────────────────────────────────────────────────────────────
function HistoryScreen({ idea, onBack }: { idea: ProjectIdeaData; onBack: () => void }) {
  return (
    <div>
      <div className="ig-page-header" style={{ marginBottom: 20 }}>
        <div>
          <h3 className="font-display" style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Submission History</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{idea.submissions.length} submission{idea.submissions.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--brand-blue)', padding: 0 }}>← Back</button>
      </div>
      {idea.submissions.length === 0 ? (
        <div className="ig-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>📋</div>
          <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>No submissions yet.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[...idea.submissions].reverse().map((sub, i) => {
            const sm = STATUS_META[sub.status]
            return (
              <div key={sub.id} className="ig-card" style={{ borderLeft: `4px solid ${sm.color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                      Submission #{idea.submissions.length - i}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(sub.submittedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    {sub.result && (
                      <span style={{ fontSize: 13, fontWeight: 700, color: sub.result.overallScore >= 80 ? '#16a34a' : sub.result.overallScore >= 55 ? '#f59e0b' : '#dc2626' }}>
                        Score: {sub.result.overallScore}/100
                      </span>
                    )}
                    <StatusBadge status={sub.status} />
                  </div>
                </div>
                {sub.result && (
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: 10, marginBottom: 0 }}>{sub.result.summary}</p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function ProjectIdea({ formData, onNavigate }: Props) {
  const { team, projectIdea, run } = useStore()
  const teamId = team?.id ?? ''

  const [view, setView] = useState<View>(() => {
    if (!projectIdea) return 'form'
    if (projectIdea.status === 'analyzing') return 'analyzing'
    if (projectIdea.currentResult && projectIdea.status !== 'draft') return 'result'
    return 'form'
  })

  // The AI check runs in the (mock) backend; show its result as soon as it lands.
  const status = projectIdea?.status
  useEffect(() => {
    if (status === 'analyzing') setView('analyzing')
    else if (view === 'analyzing' && projectIdea?.currentResult) setView('result')
  }, [status])

  // Form state — pre-filled from the saved idea
  const [title, setTitle]       = useState(projectIdea?.title ?? '')
  const [desc, setDesc]         = useState(projectIdea?.description ?? team?.description ?? '')
  const [problem, setProblem]   = useState(projectIdea?.problemStatement ?? '')
  const [solution, setSolution] = useState(projectIdea?.proposedSolution ?? '')
  const [techs, setTechs]       = useState<string[]>(projectIdea?.technologies ?? [])
  const [dept, setDept]         = useState(projectIdea?.department ?? team?.department ?? formData.department ?? '')
  const [sections, setSections] = useState<SectionKey[]>(
    projectIdea?.sections ?? [...new Set((team?.roles ?? []).map(r => ROLE_TO_SECTION[r]).filter(Boolean))] as SectionKey[],
  )
  const [errors, setErrors]     = useState<Record<string, string>>({})

  const locked = status === 'approved' || status === 'analyzing'

  const toggleSection = (k: SectionKey) =>
    setSections(prev => prev.includes(k) ? prev.filter(s => s !== k) : [...prev, k])

  const fields = (): IdeaFields => ({
    title, description: desc, problemStatement: problem, proposedSolution: solution,
    technologies: techs, department: dept, sections,
  })

  const validate = () => {
    const e: Record<string, string> = {}
    if (!title.trim())   e.title   = 'Project title is required.'
    if (!desc.trim())    e.desc    = 'Project description is required.'
    if (!problem.trim()) e.problem = 'Problem statement is required.'
    if (!solution.trim())e.solution= 'Proposed solution is required.'
    if (!dept)           e.dept    = 'Department is required.'
    if (sections.length === 0) e.sections = 'Select at least one section.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSaveDraft = () => {
    if (!title.trim()) { setErrors({ title: 'Enter a title to save draft.' }); return }
    run(saveIdeaDraft, teamId, fields())
  }

  const handleSubmitClick = () => {
    if (!validate()) return
    setView('confirm')
  }

  const handleConfirmSubmit = () => {
    run(submitIdea, teamId, fields())
    setView('analyzing')
  }

  const handleEdit = () => setView('form')

  const handleResubmit = () => {
    if (!validate()) { setView('form'); return }
    handleConfirmSubmit()
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  const currentIdea = projectIdea

  if (view === 'analyzing') {
    return (
      <div className="ig-page-content" style={{ maxWidth: 600 }}>
        <AnalyzingScreen />
      </div>
    )
  }

  if (view === 'result' && currentIdea?.currentResult) {
    return (
      <div className="ig-page-content" style={{ maxWidth: 700 }}>
        <div style={{ marginBottom: 20 }}>
          <button onClick={() => setView('form')} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 13, padding: 0, marginBottom: 4 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            Back to idea
          </button>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px' }}>AI Validation Result</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>{currentIdea.title}</p>
        </div>
        <ResultScreen
          result={currentIdea.currentResult}
          idea={currentIdea}
          onEdit={handleEdit}
          onResubmit={handleResubmit}
          onGoToWorkspace={() => onNavigate(currentIdea.status === 'approved' ? 'team' : 'find-supervisors')}
          onViewHistory={() => setView('history')}
        />
      </div>
    )
  }

  if (view === 'history' && currentIdea) {
    return (
      <div className="ig-page-content" style={{ maxWidth: 680 }}>
        <HistoryScreen idea={currentIdea} onBack={() => setView(currentIdea.currentResult ? 'result' : 'form')} />
      </div>
    )
  }

  if (view === 'confirm') {
    return (
      <div className="ig-page-content" style={{ maxWidth: 540 }}>
        <div className="ig-card">
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(66,116,217,0.1)', border: '2px solid rgba(66,116,217,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a4 4 0 0 1 4 4v1h1a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-1v1a4 4 0 0 1-8 0v-1H7a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3h1V6a4 4 0 0 1 4-4z"/>
                <circle cx="9" cy="10" r="1" fill="var(--brand-blue)"/><circle cx="15" cy="10" r="1" fill="var(--brand-blue)"/>
              </svg>
            </div>
            <h3 className="font-display" style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>Submit for AI Validation?</h3>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              The AI will analyze your project idea and provide a structured evaluation with feedback.
            </p>
          </div>

          <div style={{ background: 'var(--surface-alt)', borderRadius: 10, padding: '14px 16px', marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>{title}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{desc.slice(0, 120)}{desc.length > 120 ? '…' : ''}</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              {sections.map(s => <span key={s} style={{ fontSize: 10.5, fontWeight: 600, padding: '2px 7px', borderRadius: 5, background: SECTION_META[s].bg, color: SECTION_META[s].color }}>{SECTION_META[s].label}</span>)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <Button variant="secondary" size="lg" onClick={() => setView('form')} style={{ flex: '0 0 auto' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              Back
            </Button>
            <Button size="lg" fullWidth onClick={handleConfirmSubmit}>
              Submit for AI Validation
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // ── Form view ──────────────────────────────────────────────────────────────
  const isEditing = !!projectIdea
  const currentStatus = projectIdea?.status

  return (
    <div className="ig-page-content" style={{ maxWidth: 680 }}>
      {/* Header */}
      <div className="ig-page-header">
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px' }}>
            {isEditing ? 'Edit Project Idea' : 'Project Idea'}
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 3 }}>
            {locked ? 'The Doctor approved this idea — it can no longer be edited.' : isEditing ? 'Update your project details, then run the AI check again.' : `Describe your idea. AI compares it with ${PRIOR_PROJECTS.length} previous projects — duplicates are rejected automatically.`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {currentStatus && <StatusBadge status={currentStatus} />}
          {currentIdea && currentIdea.submissions.length > 0 && (
            <button onClick={() => setView('history')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: 'var(--brand-blue)', padding: 0 }}>
              History ({currentIdea.submissions.length})
            </button>
          )}
        </div>
      </div>

      {/* Show current result banner if revisiting form after result */}
      {currentIdea?.currentResult && (currentIdea.status === 'needs_revision' || currentIdea.status === 'rejected') && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 14px', borderRadius: 10, marginBottom: 20, background: STATUS_META[currentIdea.status].bg, border: `1.5px solid ${STATUS_META[currentIdea.status].border}` }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: STATUS_META[currentIdea.status].color, flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span style={{ fontSize: 13, color: STATUS_META[currentIdea.status].color, fontWeight: 500, flex: 1 }}>
            Last submission was {currentIdea.status === 'needs_revision' ? 'flagged for revision' : 'rejected'}.
            Address the feedback below before resubmitting.
          </span>
          <button onClick={() => setView('result')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12.5, fontWeight: 700, color: STATUS_META[currentIdea.status].color, padding: 0, whiteSpace: 'nowrap' }}>View Feedback →</button>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Basic info */}
        <div className="ig-card">
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 16 }}>Project Details</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label className="ig-label">Project Title <span style={{ color: 'var(--error)' }}>*</span></label>
              <input className={`ig-input${errors.title ? ' error' : ''}`} value={title} onChange={e => { setTitle(e.target.value); setErrors(p => ({...p, title: ''})) }} placeholder="e.g. SmartGrad AI — Graduation Project Management Platform" />
              {errors.title && <div className="ig-error">{errors.title}</div>}
            </div>
            <div>
              <label className="ig-label">Project Description <span style={{ color: 'var(--error)' }}>*</span></label>
              <textarea className={`ig-input${errors.desc ? ' error' : ''}`} value={desc} onChange={e => { setDesc(e.target.value); setErrors(p => ({...p, desc: ''})) }} placeholder="A brief overview of your project — what it is and what it aims to accomplish." rows={3} style={{ resize: 'vertical' }} />
              {errors.desc && <div className="ig-error">{errors.desc}</div>}
            </div>
          </div>
        </div>

        {/* Problem + Solution */}
        <div className="ig-card">
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 16 }}>Problem & Solution</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label className="ig-label">Problem Statement <span style={{ color: 'var(--error)' }}>*</span></label>
              <textarea className={`ig-input${errors.problem ? ' error' : ''}`} value={problem} onChange={e => { setProblem(e.target.value); setErrors(p => ({...p, problem: ''})) }} placeholder="What specific problem does your project solve? Who is affected and how? Be precise." rows={3} style={{ resize: 'vertical' }} />
              {errors.problem && <div className="ig-error">{errors.problem}</div>}
            </div>
            <div>
              <label className="ig-label">Proposed Solution <span style={{ color: 'var(--error)' }}>*</span></label>
              <textarea className={`ig-input${errors.solution ? ' error' : ''}`} value={solution} onChange={e => { setSolution(e.target.value); setErrors(p => ({...p, solution: ''})) }} placeholder="How does your project solve the problem? Describe the core approach, key features, and mechanism." rows={3} style={{ resize: 'vertical' }} />
              {errors.solution && <div className="ig-error">{errors.solution}</div>}
            </div>
          </div>
        </div>

        {/* Tech + Department + Sections */}
        <div className="ig-card">
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 16 }}>Technical Scope</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label className="ig-label">Technologies / Tech Stack</label>
              <TagInput tags={techs} onChange={setTechs} placeholder="Type a technology and press Enter (e.g. React, Python, TensorFlow)" />
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 5 }}>Press Enter or comma to add each technology.</div>
            </div>
            <div>
              <label className="ig-label">Department <span style={{ color: 'var(--error)' }}>*</span></label>
              <select className={`ig-input${errors.dept ? ' error' : ''}`} value={dept} onChange={e => { setDept(e.target.value); setErrors(p => ({...p, dept: ''})) }}>
                <option value="">Select department…</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              {errors.dept && <div className="ig-error">{errors.dept}</div>}
            </div>
            <div>
              <label className="ig-label">Project Sections <span style={{ color: 'var(--error)' }}>*</span></label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {SECTIONS.map(s => {
                  const sel = sections.includes(s.key)
                  const meta = SECTION_META[s.key]
                  return (
                    <button key={s.key} type="button" onClick={() => { toggleSection(s.key); setErrors(p => ({...p, sections: ''})) }} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 8, cursor: 'pointer', textAlign: 'left', background: sel ? meta.bg : 'var(--surface-alt)', border: `1.5px solid ${sel ? meta.color : 'var(--border)'}`, boxShadow: sel ? `0 0 0 3px ${meta.color}20` : 'none', transition: 'all 150ms ease' }}>
                      <span style={{ fontSize: 16 }}>{s.icon}</span>
                      <span style={{ fontSize: 13, fontWeight: sel ? 700 : 500, color: sel ? meta.color : 'var(--text-primary)' }}>{s.label}</span>
                      {sel && <svg style={{ marginLeft: 'auto', flexShrink: 0 }} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={meta.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                    </button>
                  )
                })}
              </div>
              {errors.sections && <div className="ig-error" style={{ marginTop: 6 }}>{errors.sections}</div>}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" size="lg" onClick={handleSaveDraft} disabled={locked} style={{ flex: '0 0 auto' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            Save Draft
          </Button>
          <Button size="lg" fullWidth onClick={handleSubmitClick} disabled={locked}>
            Submit for AI Validation
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a4 4 0 0 1 4 4v1h1a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-1v1a4 4 0 0 1-8 0v-1H7a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3h1V6a4 4 0 0 1 4-4z"/></svg>
          </Button>
        </div>
      </div>
    </div>
  )
}

export { StatusBadge }

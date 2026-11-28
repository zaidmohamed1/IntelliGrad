import { useEffect, useState } from 'react'
import Button from '../../components/ui/Button'
import type { AppFormData, Role } from '../../types'
import { ROLE_LABELS } from '../../types'

interface Props {
  formData: AppFormData
  onSignIn: () => void
}

const ROLE_MESSAGES: Record<Role, { action: string; items: string[] }> = {
  doctor: {
    action: 'Start connecting with students, TAs, and colleagues.',
    items: ['Post research opportunities & graduation projects', 'Supervise and mentor students in your field', 'Share expertise across the faculty network'],
  },
  ta: {
    action: 'Start building your academic presence.',
    items: ['Discover courses to assist and lab sessions to lead', 'Connect with faculty supervisors in your department', 'Engage with students across your areas of expertise'],
  },
  student: {
    action: 'Explore what IntelliGrad has to offer.',
    items: ['Browse research opportunities matched to your interests', 'Connect with faculty mentors and fellow students', 'Track graduation project milestones and deadlines'],
  },
}

export default function Success({ formData, onSignIn }: Props) {
  const [visible, setVisible] = useState(false)
  const role: Role = (formData.role as Role) ?? 'student'
  const roleLabel = ROLE_LABELS[role]
  const msg = ROLE_MESSAGES[role]
  const firstName = formData.fullName.split(' ')[0] || formData.fullName

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50)
    return () => clearTimeout(t)
  }, [])

  return (
    <div style={{ textAlign: 'center' }}>
      <style>{`
        @keyframes scaleIn { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes ringPulse { 0% { transform: scale(1); opacity: 0.6; } 100% { transform: scale(1.5); opacity: 0; } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      {/* Success graphic */}
      <div style={{ position: 'relative', display: 'inline-block', marginBottom: 24 }}>
        {/* Pulsing rings */}
        <div style={{
          position: 'absolute', inset: -12, borderRadius: '50%',
          border: '2px solid rgba(22,163,74,0.25)',
          animation: visible ? 'ringPulse 2.5s ease-out 0.3s infinite' : 'none',
        }} />
        <div style={{
          position: 'absolute', inset: -6, borderRadius: '50%',
          border: '2px solid rgba(22,163,74,0.2)',
          animation: visible ? 'ringPulse 2.5s ease-out 0.8s infinite' : 'none',
        }} />

        {/* Main circle */}
        <div style={{
          width: 88, height: 88, borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--success-bg) 0%, rgba(22,163,74,0.04) 100%)',
          border: '2.5px solid var(--success)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: visible ? 'scaleIn 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards' : 'none',
          opacity: visible ? 1 : 0,
        }}>
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>

        {/* Decorative node dots */}
        {[45, 135, 225, 315].map((angle, i) => (
          <div
            key={angle}
            style={{
              position: 'absolute',
              width: 7, height: 7, borderRadius: '50%',
              background: i % 2 === 0 ? 'var(--brand-blue)' : 'var(--brand-light)',
              opacity: visible ? 0.5 : 0,
              top: '50%', left: '50%',
              transform: `rotate(${angle}deg) translateY(-66px) translateX(-3.5px)`,
              transition: `opacity 400ms ease ${200 + i * 80}ms`,
            }}
          />
        ))}
      </div>

      <div style={{ animation: visible ? 'fadeUp 0.4s ease 0.2s both' : 'none' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 12,
          fontSize: 12, fontWeight: 700, padding: '4px 14px', borderRadius: 20,
          background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)',
          border: '1px solid rgba(66,116,217,0.2)', letterSpacing: '0.2px',
        }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
          {roleLabel}
        </div>

        <h1
          className="font-display"
          style={{ fontSize: 30, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 10, letterSpacing: '-0.6px' }}
        >
          Welcome, {firstName}!
        </h1>

        <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: 28, maxWidth: 400, margin: '0 auto 28px' }}>
          Your IntelliGrad account is active. {msg.action}
        </p>
      </div>

      {/* What's next */}
      <div style={{
        animation: visible ? 'fadeUp 0.4s ease 0.35s both' : 'none',
        background: 'var(--surface)',
        border: '1.5px solid var(--border)',
        borderRadius: 16, overflow: 'hidden', marginBottom: 20, textAlign: 'left',
        boxShadow: 'var(--shadow-sm)',
      }}>
        <div style={{
          padding: '12px 18px',
          background: 'linear-gradient(135deg, rgba(66,116,217,0.06) 0%, rgba(66,116,217,0.02) 100%)',
          borderBottom: '1px solid var(--border-subtle)',
          fontSize: 11, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase',
          color: 'var(--text-muted)',
        }}>
          What you can do now
        </div>
        <div style={{ padding: '8px 0' }}>
          {msg.items.map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 18px' }}>
              <div style={{
                width: 20, height: 20, borderRadius: '50%', flexShrink: 0, marginTop: 1,
                background: 'rgba(66,116,217,0.1)',
                border: '1.5px solid rgba(66,116,217,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Account summary */}
      <div style={{
        animation: visible ? 'fadeUp 0.4s ease 0.45s both' : 'none',
        background: 'var(--surface-alt)', border: '1px solid var(--border-subtle)',
        borderRadius: 12, padding: '14px 18px', marginBottom: 24, textAlign: 'left',
      }}>
        <div className="ig-success-summary">
          {[
            { k: 'Name',       v: formData.fullName },
            { k: 'Email',      v: formData.email },
            { k: 'Department', v: formData.department || '—' },
            { k: 'Interests',  v: `${formData.interests.length} selected` },
          ].map(({ k, v }) => (
            <div key={k}>
              <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 2 }}>
                {k}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                {v}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ animation: visible ? 'fadeUp 0.4s ease 0.5s both' : 'none' }}>
        <Button size="lg" fullWidth onClick={onSignIn}>
          Sign In to IntelliGrad
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </Button>

        <p style={{ marginTop: 14, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          A verification email has been sent to{' '}
          <strong style={{ color: 'var(--text-secondary)' }}>{formData.email}</strong>
        </p>
      </div>
    </div>
  )
}

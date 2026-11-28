import { useState, useRef } from 'react'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import ProgressSteps from '../../components/ProgressSteps'
import type { AppFormData, Role } from '../../types'
import { ROLE_LABELS } from '../../types'

interface Props {
  formData: AppFormData
  update: (patch: Partial<AppFormData>) => void
  onBack: () => void
  onNext: () => void
}

interface PasswordReq {
  label: string
  test: (pw: string) => boolean
}

const PW_REQS: PasswordReq[] = [
  { label: 'At least 8 characters',    test: pw => pw.length >= 8 },
  { label: 'One uppercase letter',     test: pw => /[A-Z]/.test(pw) },
  { label: 'One lowercase letter',     test: pw => /[a-z]/.test(pw) },
  { label: 'One number',               test: pw => /\d/.test(pw) },
  { label: 'One special character',    test: pw => /[^A-Za-z0-9]/.test(pw) },
]

const vName    = (v: string) => !v.trim() ? 'Please enter your full name.' : v.trim().length < 2 ? 'Name must be at least 2 characters.' : null
const vEmail   = (v: string) => !v ? 'University email is required.' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'Please enter a valid university email.' : null
const vPass    = (v: string) => !v ? 'Password is required.' : PW_REQS.some(r => !r.test(v)) ? 'Password does not meet all requirements.' : null
const vConfirm = (pw: string, c: string) => !c ? 'Please confirm your password.' : pw !== c ? 'Passwords do not match.' : null

export default function BasicInfo({ formData, update, onBack, onNext }: Props) {
  const [name,    setName]    = useState(formData.fullName)
  const [email,   setEmail]   = useState(formData.email)
  const [pw,      setPw]      = useState(formData.password)
  const [confirm, setConfirm] = useState(formData.confirmPassword)
  const [photo,   setPhoto]   = useState(formData.profilePhotoUrl)
  const [pwFocus, setPwFocus] = useState(false)
  const [touched, setTouched] = useState({ name: false, email: false, pw: false, confirm: false })
  const fileRef = useRef<HTMLInputElement>(null)

  const t = (f: keyof typeof touched) => setTouched(p => ({ ...p, [f]: true }))

  const nameErr    = touched.name    ? vName(name)           : null
  const emailErr   = touched.email   ? vEmail(email)         : null
  const passErr    = touched.pw      ? vPass(pw)             : null
  const confirmErr = touched.confirm ? vConfirm(pw, confirm) : null

  const allValid = !vName(name) && !vEmail(email) && !vPass(pw) && !vConfirm(pw, confirm)

  const handleNext = () => {
    setTouched({ name: true, email: true, pw: true, confirm: true })
    if (!allValid) return
    update({ fullName: name, email, password: pw, confirmPassword: confirm, profilePhotoUrl: photo })
    onNext()
  }

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) setPhoto(URL.createObjectURL(file))
  }

  const roleLabel = formData.role ? ROLE_LABELS[formData.role as Role] : ''

  return (
    <div>
      {/* Role badge */}
      <div style={{ marginBottom: 10 }}>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          fontSize: 11, fontWeight: 700, padding: '3px 11px', borderRadius: 20,
          background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)',
          border: '1px solid rgba(66,116,217,0.2)',
        }}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
          {roleLabel}
        </span>
      </div>

      <ProgressSteps current="register-basic" />

      <div style={{ marginBottom: 24 }}>
        <h1 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6, letterSpacing: '-0.4px' }}>
          Basic Information
        </h1>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Set up your account credentials and personal details.
        </p>
      </div>

      {/* Profile photo */}
      <div className="ig-photo-row">
        <div style={{
          width: 60, height: 60, borderRadius: '50%', flexShrink: 0,
          border: '2px solid var(--border)', overflow: 'hidden',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: photo ? 'transparent' : 'var(--surface)',
        }}>
          {photo ? (
            <img src={photo} alt="Profile preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          )}
        </div>
        <div>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>Profile Photo</p>
          <p style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 8 }}>Optional — JPG, PNG up to 5 MB</p>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            style={{
              fontSize: 12, fontWeight: 600, color: 'var(--brand-blue)',
              background: 'rgba(66,116,217,0.08)', border: '1px solid rgba(66,116,217,0.2)',
              borderRadius: 7, padding: '5px 12px', cursor: 'pointer',
            }}
          >
            {photo ? 'Change Photo' : 'Upload Photo'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} style={{ display: 'none' }} />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Input
          label="Full Name"
          value={name}
          onChange={setName}
          onBlur={() => t('name')}
          error={nameErr}
          success={!vName(name) && name.length > 0}
          placeholder="e.g. Dr. Ahmed Hassan"
        />

        <Input
          label="University Email"
          type="email"
          value={email}
          onChange={setEmail}
          onBlur={() => t('email')}
          error={emailErr}
          success={!vEmail(email) && email.length > 0}
          placeholder="name@fci.edu.eg"
          hint="Use your official faculty email address."
          autoComplete="email"
        />

        {/* Password with requirements panel */}
        <div>
          <Input
            label="Password"
            type="password"
            value={pw}
            onChange={setPw}
            onFocus={() => setPwFocus(true)}
            onBlur={() => { t('pw'); setPwFocus(false) }}
            error={touched.pw ? passErr : null}
            placeholder="Create a strong password"
            autoComplete="new-password"
          />

          {(pwFocus || pw.length > 0) && (
            <div style={{
              marginTop: 10, padding: '12px 14px',
              background: 'var(--surface-alt)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)',
            }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Password requirements
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {PW_REQS.map(req => {
                  const ok = req.test(pw)
                  return (
                    <div key={req.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                      <div style={{
                        width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: ok ? 'var(--success-bg)' : 'var(--surface)',
                        border: `1.5px solid ${ok ? 'var(--success)' : 'var(--border)'}`,
                        transition: 'all 200ms ease',
                      }}>
                        {ok && (
                          <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                        )}
                      </div>
                      <span style={{ color: ok ? 'var(--success)' : 'var(--text-muted)', fontWeight: ok ? 500 : 400 }}>
                        {req.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <Input
          label="Confirm Password"
          type="password"
          value={confirm}
          onChange={setConfirm}
          onBlur={() => t('confirm')}
          error={confirmErr}
          success={!vConfirm(pw, confirm) && confirm.length > 0}
          placeholder="Re-enter your password"
          autoComplete="new-password"
        />

        <div className="ig-btn-row">
          <Button variant="secondary" size="lg" onClick={onBack} className="ig-back-btn" style={{ flex: '0 0 auto' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            Back
          </Button>
          <Button size="lg" fullWidth onClick={handleNext} disabled={!allValid}>
            Continue
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </Button>
        </div>
      </div>
    </div>
  )
}

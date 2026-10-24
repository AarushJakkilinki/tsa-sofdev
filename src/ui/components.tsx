import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'primary' | 'danger' | 'quiet'
  size?: 'sm' | 'md' | 'xl'
}

export function Button({ variant = 'default', size = 'md', className = '', ...rest }: ButtonProps) {
  const variantClass =
    variant === 'primary'
      ? ' btn-primary'
      : variant === 'danger'
        ? ' btn-danger'
        : variant === 'quiet'
          ? ' btn-quiet'
          : ''
  const sizeClass = size === 'sm' ? ' btn-sm' : size === 'xl' ? ' btn-xl' : ''
  return <button {...rest} className={`btn${variantClass}${sizeClass} ${className}`.trim()} />
}

export function Card({ children, flat = false }: { children: ReactNode; flat?: boolean }) {
  return <section className={`card${flat ? ' card-flat' : ''}`}>{children}</section>
}

export function Bar({ value, accent = false }: { value: number; accent?: boolean }) {
  const width = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div
      className={`bar${accent ? ' bar-accent' : ''}`}
      role="progressbar"
      aria-valuenow={width}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${width}%` }} />
    </div>
  )
}

export function Stars({ count }: { count: number }) {
  return (
    <span className="stars" aria-label={`${count} of 3 stars`}>
      {[0, 1, 2].map((index) => (
        <svg
          key={index}
          className={`star ${index < count ? 'star-on' : 'star-off'}`}
          viewBox="0 0 20 20"
          aria-hidden="true"
        >
          <path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8 4.9 17.5l1-5.7-4.1-4 5.7-.8z" />
        </svg>
      ))}
    </span>
  )
}

export function Code({ code }: { code: string }) {
  return (
    <pre>
      {code.split('\n').map((line, index) => (
        <span className="code-line" key={index}>
          {line || ' '}
        </span>
      ))}
    </pre>
  )
}

export function Pill({
  children,
  tone = 'plain',
}: {
  children: ReactNode
  tone?: 'plain' | 'due' | 'good' | 'locked'
}) {
  const className =
    tone === 'due'
      ? 'pill pill-due'
      : tone === 'good'
        ? 'pill pill-good'
        : tone === 'locked'
          ? 'pill pill-locked'
          : 'pill'
  return <span className={className}>{children}</span>
}

export type Mood = 'happy' | 'think' | 'cheer' | 'oops'

/** Byte, the mascot. Simple vector shapes so it stays readable at any text size. */
export function Byte({ mood = 'happy', size = 56 }: { mood?: Mood; size?: number }) {
  const eyeY = mood === 'think' ? 26 : 25
  const mouth =
    mood === 'oops'
      ? 'M24 38q8 -5 16 0'
      : mood === 'think'
        ? 'M25 38h14'
        : 'M24 36q8 8 16 0'
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={`Byte the robot, ${mood}`}>
      <line x1="32" y1="4" x2="32" y2="12" stroke="#16232b" strokeWidth="3" />
      <circle cx="32" cy="4" r="4" fill="#e8a33d" stroke="#16232b" strokeWidth="3" />
      <rect x="8" y="12" width="48" height="40" rx="12" fill="#d7ebf2" stroke="#16232b" strokeWidth="3" />
      <rect x="4" y="24" width="5" height="14" rx="2" fill="#1f8a70" stroke="#16232b" strokeWidth="2.5" />
      <rect x="55" y="24" width="5" height="14" rx="2" fill="#1f8a70" stroke="#16232b" strokeWidth="2.5" />
      <circle cx="24" cy={eyeY} r="5" fill="#16232b" />
      <circle cx="41" cy={eyeY} r="5" fill="#16232b" />
      <path d={mouth} stroke="#16232b" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="20" y="52" width="24" height="6" rx="3" fill="#1f8a70" stroke="#16232b" strokeWidth="2.5" />
    </svg>
  )
}

export function Feedback({
  correct,
  title,
  children,
}: {
  correct: boolean
  title: string
  children: ReactNode
}) {
  return (
    <div className={`feedback ${correct ? 'feedback-good' : 'feedback-bad'}`} role="status">
      <Byte mood={correct ? 'cheer' : 'oops'} size={44} />
      <div>
        <strong>{title}</strong>
        <div>{children}</div>
      </div>
    </div>
  )
}

export function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label className="switch">
      <span>
        <strong>{label}</strong>
        {hint ? <div className="small muted">{hint}</div> : null}
      </span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  )
}

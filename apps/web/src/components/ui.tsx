import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { Check, ChevronLeft, LoaderCircle, Lock, Star, X } from './icons'

type ButtonVariant = 'primary' | 'secondary' | 'neutral'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  block?: boolean
  loading?: boolean
}

export function Button({
  variant = 'primary',
  block = false,
  loading = false,
  className = '',
  children,
  disabled,
  ...props
}: ButtonProps) {
  const tone = variant === 'secondary' ? 'pk' : variant === 'neutral' ? 'nt' : ''
  return (
    <button
      className={['btn', tone, block ? 'w' : '', className].join(' ').replace(/\s+/g, ' ').trim()}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function Card({ className = '', children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={['card', className].join(' ').replace(/\s+/g, ' ').trim()} {...props}>
      {children}
    </div>
  )
}

export function BackLink({ label = 'Back', onClick }: { label?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="lnk inline-flex items-center gap-1 self-start"
      onClick={onClick}
    >
      <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
      {label}
    </button>
  )
}

/* ---------- economy icons ---------- */
export function XpIcon({ size = 20 }: { size?: number }) {
  return (
    <Star
      size={size}
      strokeWidth={2}
      aria-hidden="true"
      style={{ fill: 'var(--pk-butter-300)', color: 'var(--pk-ink-900)' }}
    />
  )
}

/** @deprecated use XpIcon */
export const GemIcon = XpIcon

export function CoinIcon({ size = 20 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block leading-none"
      style={{ fontSize: size }}
    >
      💎
    </span>
  )
}

export function RewardBar({
  xp,
  coins,
  streak,
}: {
  xp: number
  coins: number
  streak: number
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="cur" aria-label={`${xp} XP`}>
        <XpIcon />
        {xp.toLocaleString()} XP
      </span>
      <span className="cur pk" aria-label={`${streak} day streak`}>
        {streak} day streak
      </span>
      <span className="cur" aria-label={`${coins} gems`}>
        <CoinIcon />
        {coins.toLocaleString()}
      </span>
    </div>
  )
}

/* ---------- progress ---------- */
export function ProgressBar({
  value,
  className = '',
  label = 'Progress',
}: {
  value: number
  className?: string
  label?: string
}) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div
      className={['bar', className].join(' ').replace(/\s+/g, ' ').trim()}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
    >
      <i style={{ width: `${pct}%` }} />
    </div>
  )
}

/* ---------- data cards ---------- */
const statTones = {
  mint: 'var(--pk-mint-300)',
  sky: 'var(--pk-sky-300)',
  coral: 'var(--pk-coral-300)',
  butter: 'var(--pk-butter-300)',
  peach: 'var(--pk-peach-300)',
  lime: 'var(--pk-lime-300)',
  lilac: 'var(--pk-lilac-300)',
}

export function StatTile({
  label,
  value,
  hint,
  tone = 'mint',
  chart,
  className = '',
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: keyof typeof statTones
  chart?: ReactNode
  className?: string
}) {
  return (
    <div
      className={['soft', className].join(' ').replace(/\s+/g, ' ').trim()}
      style={{ background: statTones[tone] }}
    >
      <div className="lab" style={{ color: 'var(--pk-ink-900)' }}>
        {label}
      </div>
      <div className="num mt-1.5" style={{ fontSize: 32 }}>
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[12px] font-bold text-ink-900/70">{hint}</div>}
      {chart}
    </div>
  )
}

export function DonutGauge({
  value,
  size = 120,
  stroke = 12,
  tone = 'mint',
  label,
  delta,
}: {
  value: number
  size?: number
  stroke?: number
  tone?: 'mint' | 'coral'
  label?: ReactNode
  delta?: string
}) {
  const pct = Math.max(0, Math.min(100, value))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const color = tone === 'coral' ? 'var(--pk-coral-500)' : 'var(--pk-mint-300)'
  return (
    <div className="flex items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--pk-cream-200)" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - pct / 100)}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          {label ?? (
            <span className="text-[22px] font-extrabold tabular-nums text-ink-900">
              {Math.round(pct)}%
            </span>
          )}
        </div>
      </div>
      {delta && (
        <span className="pk-badge" style={{ background: 'var(--pk-mint-100)' }}>
          {delta}
        </span>
      )}
    </div>
  )
}

/* ---------- trend line ---------- */
export function TrendLine({
  points,
  tone = 'var(--pk-mint-300)',
  height = 90,
}: {
  points: number[]
  tone?: string
  height?: number
}) {
  const w = 240
  const n = points.length
  const xs = points.map((_, i) => 12 + (i * (w - 24)) / (n - 1))
  const ys = points.map((p) => height - 12 - p * (height - 24))
  const d = xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${(ys[i] ?? 0).toFixed(1)}`).join(' ')
  return (
    <svg
      viewBox={`0 0 ${w} ${height}`}
      width="100%"
      role="img"
      aria-label="Trend rising over time"
    >
      <path d={`${d} L${xs[n - 1]} ${height - 12} L${xs[0]} ${height - 12}Z`} fill={tone} opacity={0.55} />
      <path
        d={d}
        fill="none"
        stroke="var(--pk-line)"
        strokeWidth="2.2"
        strokeDasharray="1 6"
        strokeLinecap="round"
      />
      {xs.map((x, i) => (
        <circle key={i} cx={x} cy={ys[i]} r="5" fill="var(--pk-paper-50)" stroke="var(--pk-line)" strokeWidth="2" />
      ))}
    </svg>
  )
}

/* ---------- weekly streak ---------- */
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export function WeeklyStreak({
  done = 3,
  today = 3,
  days,
}: {
  done?: number
  today?: number
  days?: boolean[]
}) {
  return (
    <div className="flex justify-between gap-2" aria-label="Weekly streak">
      {DAYS.map((day, i) => {
        const isDone = days ? Boolean(days[i]) : i < done
        const isToday = i === today
        return (
          <span
            key={i}
            className="grid h-9 w-9 place-items-center rounded-full text-[13px] font-extrabold"
            style={{
              background: isDone ? 'var(--pk-mint-300)' : 'var(--pk-paper-50)',
              border: isToday ? '3px solid var(--pk-peach-300)' : '1.5px solid var(--pk-cream-300)',
              color: 'var(--pk-ink-900)',
            }}
            aria-label={`${day}${isDone ? ', done' : ''}`}
          >
            {day}
          </span>
        )
      })}
    </div>
  )
}

/* ---------- sticker (starburst) ---------- */
const stickerTones = {
  butter: 'var(--pk-butter-300)',
  mint: 'var(--pk-mint-300)',
  coral: 'var(--pk-coral-300)',
  sky: 'var(--pk-sky-300)',
  lime: 'var(--pk-lime-300)',
} as const

function burstPoints() {
  const pts: string[] = []
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    const r = i % 2 ? 39 : 49
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

export function Sticker({
  children,
  tone = 'butter',
  width = 110,
  rotate = -8,
  className = '',
}: {
  children: ReactNode
  tone?: keyof typeof stickerTones
  width?: number
  rotate?: number
  className?: string
}) {
  return (
    <span
      className={['relative inline-grid place-items-center', className].join(' ').trim()}
      style={{
        width,
        height: width,
        transform: `rotate(${rotate}deg)`,
        filter: 'drop-shadow(3px 3px 0 var(--pk-line))',
      }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <polygon
          points={burstPoints()}
          fill={stickerTones[tone]}
          stroke="var(--pk-line)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="relative text-center font-extrabold uppercase leading-[1.05]"
        style={{ fontSize: width * 0.14, padding: '0 14%' }}
      >
        {children}
      </span>
    </span>
  )
}

/* ---------- pastel header with wavy bottom ---------- */
export function PastelHeader({
  title,
  subtitle,
  tone = 'coral',
  action,
  compact = false,
}: {
  title: ReactNode
  subtitle?: ReactNode
  tone?: 'coral' | 'mint' | 'sky' | 'peach' | 'lime' | 'lilac' | 'butter'
  action?: ReactNode
  compact?: boolean
}) {
  const bg = statTones[tone]
  return (
    <header
      className={`relative overflow-hidden px-5 lg:px-8 ${compact ? 'pb-5 pt-4' : 'pb-8 pt-6'}`}
      style={{ background: bg }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className={`leading-tight ${compact ? 'text-[22px] lg:text-[26px]' : 'text-[28px] lg:text-[32px]'}`}>
            {title}
          </h1>
          {subtitle && (
            <p className={`mt-0.5 font-bold text-ink-900/70 ${compact ? 'text-[12px]' : 'mt-1 text-sm'}`}>
              {subtitle}
            </p>
          )}
        </div>
        {action}
      </div>
      <svg
        className="absolute inset-x-0 -bottom-px w-full"
        viewBox="0 0 400 18"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ height: compact ? 12 : 18 }}
      >
        <path
          d="M0 10 Q 50 0 100 8 T 200 8 T 300 8 T 400 6 V18 H0 Z"
          fill="var(--pk-cream-100)"
        />
      </svg>
    </header>
  )
}

/* ---------- subject selector ---------- */
export function SubjectSelector({
  items,
  selected,
  onSelect,
}: {
  items: { code: string; name: string; initial: string; color: string; locked?: boolean; icon?: ReactNode }[]
  selected: string
  onSelect: (code: string) => void
}) {
  return (
    <div className="flex gap-3.5 overflow-x-auto pb-1" role="tablist" aria-label="Subjects">
      {items.map((item) => {
        const active = item.code === selected
        return (
          <button
            key={item.code}
            type="button"
            role="tab"
            aria-selected={active}
            aria-pressed={active}
            className="grid flex-none justify-items-center gap-1.5 text-[12px] font-bold text-ink-900"
            onClick={() => !item.locked && onSelect(item.code)}
            style={{ opacity: item.locked ? 0.55 : 1 }}
          >
            <span
              className="relative grid h-14 w-14 place-items-center rounded-full text-[20px]"
              style={{
                background: item.color,
                border: active ? '2px solid var(--pk-line)' : '1.5px solid var(--pk-cream-300)',
                boxShadow: active ? '0 3px 0 var(--pk-line)' : 'none',
              }}
            >
              {item.icon ?? item.initial}
              {active && (
                <span
                  className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full text-[11px]"
                  style={{ background: 'var(--pk-ink-900)', color: 'var(--pk-paper-50)' }}
                  aria-hidden="true"
                >
                  ✓
                </span>
              )}
            </span>
            {item.name}
          </button>
        )
      })}
    </div>
  )
}

/* ---------- slide to start ---------- */
export function SlideToStart({
  label = 'Start mock >>>',
  onStart,
}: {
  label?: string
  onStart: () => void
}) {
  return (
    <div
      className="relative flex h-14 select-none items-center justify-center rounded-full text-[15px] font-extrabold"
      style={{ background: 'var(--pk-butter-300)', border: '2px solid var(--pk-line)' }}
    >
      <span>{label}</span>
      <div
        className="absolute left-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-full"
        style={{ background: 'var(--pk-paper-50)', border: '2px solid var(--pk-line)' }}
        aria-hidden="true"
      >
        →
      </div>
      <input
        type="range"
        min={0}
        max={100}
        defaultValue={0}
        aria-label="Slide to start mock exam"
        className="absolute inset-0 h-full w-full cursor-grab opacity-0"
        onChange={(e) => {
          if (Number(e.target.value) >= 92) onStart()
        }}
      />
    </div>
  )
}

/* ---------- subject tag / card ---------- */
export function SubjectTag({
  children,
  color = 'var(--pk-sub-bio)',
}: {
  children: ReactNode
  color?: string
}) {
  return (
    <span className="tagc" style={{ background: color }}>
      {children}
    </span>
  )
}

export function SubjectCard({
  name,
  initial,
  color,
  progress,
  locked = false,
  onClick,
}: {
  name: string
  initial: string
  color: string
  progress: number
  locked?: boolean
  onClick?: () => void
}) {
  const pct = Math.max(0, Math.min(100, progress))
  return (
    <button
      type="button"
      className="sc"
      disabled={locked}
      onClick={onClick}
    >
      <span className="bd" style={{ background: color }}>
        {initial}
      </span>
      <span className="t">
        <b>{name}</b>
        <span>{locked ? 'Locked' : `${pct}% complete`}</span>
        {!locked && (
          <div className="bar">
            <i style={{ width: `${pct}%` }} />
          </div>
        )}
      </span>
      <span className="pc">
        {locked ? <Lock size={16} strokeWidth={2} aria-hidden="true" /> : `${pct}%`}
      </span>
    </button>
  )
}

/* ---------- option button ---------- */
export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong'

export function OptionButton({
  letter,
  text,
  state,
  onClick,
  disabled,
  className = '',
}: {
  letter: string
  text: string
  state: OptionState
  onClick?: () => void
  disabled?: boolean
  className?: string
}) {
  const tone = state === 'correct' ? 'ok' : state === 'wrong' ? 'no' : ''
  return (
    <button
      type="button"
      className={['opt', tone, className].join(' ').replace(/\s+/g, ' ').trim()}
      aria-pressed={state === 'selected'}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="ltr">{letter}</span>
      <span>{text}</span>
      {state === 'correct' && (
        <span className="ic">
          <Check size={20} strokeWidth={2.5} aria-hidden="true" />
        </span>
      )}
      {state === 'wrong' && (
        <span className="ic">
          <X size={20} strokeWidth={2.5} aria-hidden="true" />
        </span>
      )}
    </button>
  )
}

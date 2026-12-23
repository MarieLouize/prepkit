import type { ReactNode } from 'react'
import { BackLink, Sticker } from '../../components/ui'

const highlights = [
  { emoji: '🎯', text: 'Know where the marks are', tone: 'var(--pk-butter-300)' },
  { emoji: '📘', text: 'Learn what actually repeats', tone: 'var(--pk-lime-300)' },
  { emoji: '⚡', text: 'Prove readiness with mocks', tone: 'var(--pk-sky-300)' },
]

export function AuthShell({
  title,
  subtitle,
  backLabel = 'Back',
  onBack,
  children,
  footer,
  emoji = '✨',
  tone = 'var(--pk-sky-300)',
}: {
  title: string
  subtitle?: string
  backLabel?: string
  onBack?: () => void
  children: ReactNode
  footer?: ReactNode
  emoji?: string
  tone?: string
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-10 pt-5 lg:max-w-6xl lg:px-8">
      <div className="flex items-center justify-between lg:hidden">
        {onBack ? <BackLink label={backLabel} onClick={onBack} /> : <span />}
        <span className="text-[20px] font-extrabold tracking-tight text-ink-900">prepkit</span>
      </div>

      <div className="flex flex-1 flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-center lg:gap-14">
        <aside className="relative hidden lg:flex lg:flex-col lg:gap-4">
          <span className="text-6xl font-extrabold tracking-tight text-ink-900">prepkit</span>
          <p className="font-extrabold text-ink-600">Study. Practise. Repeat.</p>
          <div className="mt-2 grid max-w-sm gap-3">
            {highlights.map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-3 rounded-jf-lg bg-paper-50 p-3"
                style={{ boxShadow: 'var(--pk-soft)' }}
              >
                <span
                  className="grid h-10 w-10 flex-none place-items-center rounded-full border-2 border-line text-[18px]"
                  style={{ background: item.tone }}
                  aria-hidden="true"
                >
                  {item.emoji}
                </span>
                <span className="text-sm font-bold">{item.text}</span>
              </div>
            ))}
          </div>
          <Sticker tone="butter" width={92} rotate={10} className="absolute right-8 top-0">
            NEW!
          </Sticker>
          <p className="mt-4 text-[11px] font-bold text-ink-600">
            Works offline after first load. Not affiliated with JAMB, WAEC or NECO.
          </p>
        </aside>

        <section className="flex flex-1 flex-col gap-4 lg:flex-none lg:rounded-jf-xl lg:border-2 lg:border-line lg:bg-paper-50 lg:p-8 lg:shadow-lip">
          <div className="hidden lg:block">
            {onBack ? <BackLink label={backLabel} onClick={onBack} /> : <span className="h-6" />}
          </div>

          <div className="flex items-start gap-3">
            <span
              className="grid h-12 w-12 flex-none place-items-center rounded-jf-md border-2 border-line text-[22px]"
              style={{ background: tone }}
              aria-hidden="true"
            >
              {emoji}
            </span>
            <div className="min-w-0">
              <p className="lab">PrepKit</p>
              <h1 className="mt-0.5 text-[28px] leading-tight">{title}</h1>
              {subtitle && (
                <p className="mt-1 text-sm font-bold text-ink-600">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4">{children}</div>
          {footer && <div className="mt-auto">{footer}</div>}
        </section>
      </div>
    </main>
  )
}

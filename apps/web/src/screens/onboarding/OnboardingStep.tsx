import type { ReactNode } from 'react'
import { BackLink, Button } from '../../components/ui'

const steps = [
  { label: 'Identity', emoji: '🪪', tone: 'var(--pk-mint-300)' },
  { label: 'Subjects', emoji: '📚', tone: 'var(--pk-sky-300)' },
  { label: 'Target', emoji: '🎯', tone: 'var(--pk-butter-300)' },
  { label: 'Ready', emoji: '🚀', tone: 'var(--pk-lime-300)' },
]

export function OnboardingStep({
  step,
  title,
  subtitle,
  onBack,
  onNext,
  nextLabel = 'Continue',
  nextDisabled = false,
  nextLoading = false,
  children,
}: {
  step: number
  title: string
  subtitle?: string
  onBack?: () => void
  onNext: () => void
  nextLabel?: string
  nextDisabled?: boolean
  nextLoading?: boolean
  children: ReactNode
}) {
  const total = 4
  const current = steps[Math.min(Math.max(step, 1), total) - 1] ?? steps[0]!

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-10 pt-5 lg:max-w-6xl lg:px-8">
      <div className="flex items-center justify-between lg:hidden">
        <span className="text-[20px] font-extrabold tracking-tight text-ink-900">prepkit</span>
        <span className="pk-badge" style={{ background: current.tone }}>
          Step {step} of {total}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-6 lg:grid lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-14">
        <aside className="hidden lg:flex lg:flex-col lg:gap-4">
          <span className="text-6xl font-extrabold tracking-tight text-ink-900">prepkit</span>
          <p className="font-extrabold text-ink-600">Set up your JAMB plan.</p>
          <ol className="mt-4 grid gap-2">
            {steps.map((item, index) => {
              const position = index + 1
              const done = position < step
              const active = position === step
              return (
                <li
                  key={item.label}
                  className={`flex items-center gap-3 rounded-jf-md border-2 px-3 py-2.5 text-sm font-bold ${
                    active
                      ? 'border-line bg-paper-50 text-ink-900 shadow-lip'
                      : done
                        ? 'border-line bg-cream-200 text-ink-900'
                        : 'border-transparent text-ink-600'
                  }`}
                >
                  <span
                    className="grid h-9 w-9 flex-none place-items-center rounded-jf-sm border-2 border-line text-[16px]"
                    style={{
                      background: active || done ? item.tone : 'var(--pk-paper-50)',
                      opacity: active || done ? 1 : 0.7,
                    }}
                    aria-hidden="true"
                  >
                    {done ? '✓' : item.emoji}
                  </span>
                  <span className="flex-1">{item.label}</span>
                  {active && <span className="lab">Now</span>}
                </li>
              )
            })}
          </ol>
          <p className="mt-4 text-[11px] font-bold text-ink-600">
            Takes about a minute. You can change everything later in Settings.
          </p>
        </aside>

        <section className="flex flex-1 flex-col gap-4 lg:flex-none lg:rounded-jf-xl lg:border-2 lg:border-line lg:bg-paper-50 lg:p-8 lg:shadow-lip">
          <div className="flex items-center justify-between">
            {onBack ? <BackLink label="Back" onClick={onBack} /> : <span />}
            <span className="lab">
              Step {step} of {total}
            </span>
          </div>

          <div className="flex gap-1.5" aria-hidden="true">
            {Array.from({ length: total }).map((_, index) => (
              <span
                key={index}
                className="h-2 flex-1 rounded-full"
                style={{
                  background: index < step ? 'var(--pk-mint-300)' : 'var(--pk-cream-200)',
                }}
              />
            ))}
          </div>

          <div className="flex items-start gap-3">
            <span
              className="grid h-12 w-12 flex-none place-items-center rounded-jf-md border-2 border-line text-[22px]"
              style={{ background: current.tone }}
              aria-hidden="true"
            >
              {current.emoji}
            </span>
            <div className="min-w-0">
              <p className="lab">{current.label}</p>
              <h1 className="mt-0.5 text-[28px] leading-tight">{title}</h1>
              {subtitle && <p className="mt-1 text-sm font-bold text-ink-600">{subtitle}</p>}
            </div>
          </div>

          <div className="grid gap-4">{children}</div>

          <div className="mt-auto pt-2">
            <Button block disabled={nextDisabled} loading={nextLoading} onClick={onNext}>
              {nextLabel}
            </Button>
          </div>
        </section>
      </div>
    </main>
  )
}

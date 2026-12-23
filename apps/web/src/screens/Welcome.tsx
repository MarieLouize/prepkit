import { useState } from 'react'
import { Button, Card, Sticker } from '../components/ui'
import { BookOpen, Map, Target } from '../components/icons'

const slides = [
  {
    Icon: Map,
    title: 'Know where the marks are',
    body: 'Repeated Topics shows which JAMB topics come up again and again — so you study what pays.',
  },
  {
    Icon: BookOpen,
    title: 'Learn it so it sticks',
    body: 'Short lessons and spaced review turn understanding into marks you keep.',
  },
  {
    Icon: Target,
    title: 'Prove you are ready',
    body: 'Realistic CBT mocks predict your score and show the gaps left to close.',
  },
]

function Mascot({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 300 150" aria-hidden="true">
      <path d="M20 150C20 90 70 50 150 50s130 40 130 100z" fill="var(--pk-sub-bio)" stroke="var(--pk-line)" strokeWidth="3" />
      <circle cx="150" cy="92" r="36" fill="var(--pk-sub-english)" stroke="var(--pk-line)" strokeWidth="3" />
      <path d="M134 92q6 6 12 0M156 92q6 6 12 0" stroke="var(--pk-line)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="130" cy="104" r="5" fill="var(--pk-coral-500)" />
      <circle cx="170" cy="104" r="5" fill="var(--pk-coral-500)" />
      <path d="M118 60q-8-22 12-18 4-16 20-4 16-12 20 4 20-4 12 18" fill="var(--pk-sub-chem)" stroke="var(--pk-line)" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="90" cy="82" r="8" fill="var(--pk-sub-english)" stroke="var(--pk-line)" strokeWidth="2.5" />
      <circle cx="212" cy="78" r="8" fill="var(--pk-sub-econ)" stroke="var(--pk-line)" strokeWidth="2.5" />
      <rect x="118" y="124" width="64" height="26" rx="4" fill="var(--pk-sub-maths)" stroke="var(--pk-line)" strokeWidth="3" />
    </svg>
  )
}

export default function Welcome({
  onStart,
  onLogin,
  onDemo,
  onPreview,
  onDiagnostic,
}: {
  onStart: () => void
  onLogin: () => void
  onDemo: () => void
  onPreview: () => void
  onDiagnostic: () => void
}) {
  const [index, setIndex] = useState(0)
  const slide = slides[index] ?? slides[0]!
  const Icon = slide.Icon
  const last = index === slides.length - 1

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-hidden px-5 pb-8 pt-10 lg:max-w-6xl lg:px-8 lg:pt-10">
      <div className="relative z-10 flex flex-1 flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-center lg:gap-14">
        <div className="relative flex flex-col items-center text-center lg:items-start lg:text-left">
          <span className="text-5xl font-extrabold tracking-tight text-ink-900 lg:text-7xl">prepkit</span>
          <p className="mt-2 text-[18px] font-extrabold text-ink-900">Study. Practise. Repeat.</p>
          <p className="mt-3 hidden max-w-md text-sm font-bold text-ink-600 lg:block">
            Direction under anxiety: know exactly where the marks are, then prove you can take them —
            offline, on any phone.
          </p>

          <div className="mt-6 w-full max-w-[300px]">
            <Button block onClick={onStart}>
              Start prepping
            </Button>
            <div className="h-2" />
            <Button block variant="secondary" onClick={onLogin}>
              I have an account
            </Button>
            <button type="button" className="lnk mx-auto mt-2" onClick={onDemo}>
              Continue as demo
            </button>
            <button type="button" className="lnk mx-auto mt-1" onClick={onDiagnostic}>
              Or try a free diagnostic →
            </button>
          </div>

          <Sticker tone="butter" width={92} rotate={10} className="absolute -right-1 -top-2 lg:right-6">
            NEW!
          </Sticker>

          <Mascot className="mt-6 hidden w-[min(280px,60%)] lg:block" />
        </div>

        <div className="w-full">
          <Card className="text-center lg:text-left">
            <div className="blobart mx-auto lg:mx-0" aria-hidden="true">
              <Icon size={38} className="text-ink-900" />
            </div>
            <h1 className="mt-2 text-[24px]">{slide.title}</h1>
            <p className="mt-1 text-sm font-bold text-ink-600">{slide.body}</p>

            <div className="mt-4 flex justify-center gap-2 lg:justify-start">
              {slides.map((_, slideIndex) => (
                <button
                  key={slideIndex}
                  type="button"
                  aria-label={`Go to slide ${slideIndex + 1}`}
                  aria-current={slideIndex === index}
                  className="h-2.5 w-2.5 rounded-full border-2 border-line"
                  style={{ background: slideIndex === index ? 'var(--pk-mint-300)' : 'var(--pk-paper-50)' }}
                  onClick={() => setIndex(slideIndex)}
                />
              ))}
            </div>

            <button
              type="button"
              className="lnk mt-2"
              onClick={() => (last ? onStart() : setIndex(index + 1))}
            >
              {last ? 'Start prepping' : 'Next slide'}
            </button>
          </Card>

          <Mascot className="mx-auto mt-6 w-[min(240px,70%)] lg:hidden" />
        </div>
      </div>

      <p className="mt-auto pt-4 text-center text-[11px] font-bold text-ink-600 lg:text-left">
        Works offline after first load. Not affiliated with JAMB, WAEC or NECO.
      </p>
      <button type="button" className="lnk self-center lg:self-start" onClick={onPreview}>
        Preview all screens
      </button>
    </main>
  )
}

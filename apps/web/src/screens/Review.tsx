import type { DiagnosticResult } from '../lib/score'
import { BackLink, Button, Card, ProgressBar, Sticker } from '../components/ui'
import { CircleCheck, CircleX } from '../components/icons'

export default function Review({
  result,
  onDone,
  onRetry,
  backLabel = 'Home',
}: {
  result: DiagnosticResult | null
  onDone: () => void
  onRetry: () => void
  backLabel?: string
}) {
  if (!result) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
        <BackLink label={backLabel} onClick={onDone} />
        <Card>
          <h1 className="text-[28px]">No mock yet</h1>
          <p className="mt-1 text-sm font-bold text-ink-600">Run a Biology mock to see your review here.</p>
          <div className="mt-3">
            <Button block onClick={onRetry}>
              Take a mock
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  const missed = result.review.filter((item) => !item.correct)

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
      <BackLink label={backLabel} onClick={onDone} />

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="flex flex-col gap-5">
          <section
            className="relative overflow-hidden p-5 text-center"
            style={{ background: 'var(--pk-coral-300)', borderRadius: 'var(--pk-r-xl)' }}
          >
            <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
              Biology mock
            </p>
            <div className="num mt-1 text-[64px]">{result.predicted}</div>
            <p className="mt-1 text-sm font-bold text-ink-900/70">out of 100 · estimated</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
                Top {result.topPercent}%
              </span>
              <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
                Range {result.low}–{result.high}
              </span>
              <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
                {result.correct}/{result.total} correct
              </span>
            </div>
            <Sticker tone="butter" width={86} rotate={9} className="absolute -right-2 -top-3">
              {missed.length} to fix
            </Sticker>
          </section>

          <Card>
            <h2 className="text-[20px]">Topic breakdown</h2>
            <div className="mt-3 grid gap-3">
              {result.topics.map((topic) => {
                const pct = topic.total > 0 ? (topic.correct / topic.total) * 100 : 0
                return (
                  <div key={topic.topic} className="grid gap-1">
                    <div className="flex items-center justify-between text-sm font-bold">
                      <span>{topic.topic}</span>
                      <span>
                        {topic.correct}/{topic.total}
                      </span>
                    </div>
                    <ProgressBar value={pct} label={`${topic.topic} score`} />
                  </div>
                )
              })}
            </div>
          </Card>

          <Card style={{ background: 'var(--pk-sky-300)' }}>
            <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
              Second chance
            </p>
            <p className="mt-1 text-sm font-bold text-ink-900/70">
              Missed questions are queued for a re-test on the weak high-yield topics only — so the
              next mock is easier, not harder.
            </p>
            <div className="mt-3 grid gap-2">
              <Button block variant="secondary" onClick={onRetry}>
                Retake mock
              </Button>
              <Button block variant="neutral" onClick={onDone}>
                Done
              </Button>
            </div>
          </Card>
        </div>

        <section className="grid gap-3">
          <h2 className="text-[20px]">Every question</h2>
          {result.review.map((item) => (
            <Card key={item.question.id}>
              <div className="flex items-center justify-between">
                <span className="lab">{item.question.topic}</span>
                <span
                  className="inline-flex items-center gap-1 text-[12px] font-extrabold"
                  style={{ color: item.correct ? 'var(--pk-lime-700)' : 'var(--pk-coral-700)' }}
                >
                  {item.correct ? (
                    <>
                      <CircleCheck size={14} aria-hidden="true" /> Correct
                    </>
                  ) : (
                    <>
                      <CircleX size={14} aria-hidden="true" /> Review
                    </>
                  )}
                </span>
              </div>
              <p className="mt-1 text-[15px] font-semibold">{item.question.stem}</p>
              <p className="mt-2 text-sm text-ink-600">
                Your answer: <b>{item.chosen ?? '—'}</b> · Correct: <b>{item.question.answer}</b>
              </p>
              <p className="mt-1 text-sm">{item.question.explanation}</p>
            </Card>
          ))}
        </section>
      </div>
    </main>
  )
}

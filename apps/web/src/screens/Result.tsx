import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../state/authStore'
import { api } from '../lib/api'
import type { DiagnosticResult } from '../lib/score'
import {
  BackLink,
  Button,
  Card,
  CoinIcon,
  ProgressBar,
  Sticker,
} from '../components/ui'

interface ResultProps {
  result: DiagnosticResult
  coins: number
  onHome: () => void
  onRetry: () => void
  onReview?: () => void
  title?: string
  backLabel?: string
}

export default function Result({
  result,
  coins,
  onHome,
  onRetry,
  onReview,
  title = 'Biology diagnostic',
  backLabel = 'Practice',
}: ResultProps) {
  const navigate = useNavigate()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = authenticated && !isDemo
  const [copied, setCopied] = useState(false)
  const mistakes = result.review.filter((item) => !item.correct)
  const gapTopics = result.weakTopics.slice(0, 3)

  async function share() {
    const text = `I scored an estimated ${result.predicted}/100 on the PrepKit ${title} — around the top ${result.topPercent}% of candidates. Beat me on PrepKit.`
    const nav = navigator as unknown as {
      share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>
    }
    const channel = nav.share ? 'native' : 'clipboard'
    try {
      if (nav.share) {
        await nav.share({ title: `PrepKit ${title}`, text, url: window.location.href })
      } else {
        await navigator.clipboard.writeText(`${text} ${window.location.href}`)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 2200)
      }
      if (realUser) {
        void api.share
          .record({
            artifactType: 'score_card',
            channel,
            metadata: { title, predicted: result.predicted, topPercent: result.topPercent },
          })
          .catch(() => undefined)
      }
    } catch {
      return
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
      <div className="flex items-center justify-between">
        <BackLink label={backLabel} onClick={onHome} />
        <span className="cur" aria-label={`${coins} gems`}>
          <CoinIcon />
          {coins.toLocaleString()}
        </span>
      </div>

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="flex flex-col gap-5">
          {/* shareable score card */}
          <section
            className="relative p-5"
            style={{ background: 'var(--pk-sky-300)', borderRadius: 'var(--pk-r-xl)' }}
            aria-label={`${title}: estimated ${result.predicted} out of 100, top ${result.topPercent} percent`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-extrabold tracking-tight">prepkit</span>
              <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
                Score card
              </span>
            </div>
            <p className="mt-4 text-[12px] font-bold text-ink-900/70">{title}</p>
            <div className="flex items-end gap-2">
              <span className="num text-[64px]">{result.predicted}</span>
              <span className="mb-3 text-[16px] font-bold text-ink-900/70">/100</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="pk-badge" style={{ background: 'var(--pk-lime-300)' }}>
                Top {result.topPercent}%
              </span>
              <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
                Range {result.low}–{result.high}
              </span>
              <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
                {result.correct}/{result.total} correct
              </span>
            </div>
            <p className="mt-3 text-[12px] font-bold text-ink-900/70">
              Not affiliated with JAMB. Estimated, not a guarantee.
            </p>
            <Sticker tone="butter" width={92} rotate={9} className="absolute -right-2 -top-3">
              Top {result.topPercent}%
            </Sticker>
          </section>

          {/* paywall moment — the demonstrated need */}
          <Card className="relative" style={{ background: 'var(--pk-lime-300)' }}>
            <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
              Your gap
            </p>
            <h2 className="mt-1 text-[20px]">
              You’re {gapTopics.length || 1} high-yield topic
              {gapTopics.length === 1 ? '' : 's'} from +40 marks.
            </h2>
            <p className="mt-1 text-sm font-bold text-ink-900/70">
              {gapTopics.length > 0
                ? `${gapTopics.map((topic) => topic.topic).join(', ')} — closable in about 2 weeks.`
                : 'A short guided plan can lift your score before exam day.'}
            </p>
            <div className="mt-3 grid gap-2">
              <Button block onClick={() => navigate(authenticated ? '/subscription' : '/signup')}>
                {authenticated ? 'Unlock the fix' : 'Create account to unlock'}
              </Button>
              <Button block variant="neutral" onClick={() => navigate('/marks-map')}>
                See my gaps
              </Button>
            </div>
          </Card>

          <div className="grid gap-3">
            {!authenticated && (
              <Button block onClick={() => navigate('/signup')}>
                Create free account
              </Button>
            )}
            {onReview && (
              <Button block variant="neutral" onClick={onReview}>
                Review every question
              </Button>
            )}
            <Button block onClick={share}>
              Share my score
            </Button>
            <Button block variant="neutral" onClick={onRetry}>
              Try again
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-5">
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

          {mistakes.length > 0 && (
            <section className="grid gap-3">
              <h2 className="text-[20px]">Review mistakes</h2>
              {mistakes.map(({ question, chosen }) => (
                <Card key={question.id}>
                  <p className="lab">{question.topic}</p>
                  <p className="mt-1 text-[15px] font-semibold">{question.stem}</p>
                  <p className="mt-2 text-sm text-ink-600">
                    Your answer: <b>{chosen ?? '—'}</b> · Correct: <b>{question.answer}</b>
                  </p>
                  <p className="mt-1 text-sm">{question.explanation}</p>
                </Card>
              ))}
            </section>
          )}
        </div>
      </div>

      <p className="mt-auto text-center text-[11px] text-ink-600">
        Not affiliated with JAMB, WAEC or NECO.
      </p>

      {copied && (
        <div className="toast show" role="status">
          Copied to clipboard
        </div>
      )}
    </main>
  )
}

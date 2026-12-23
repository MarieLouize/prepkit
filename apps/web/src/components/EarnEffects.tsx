import { useEffect } from 'react'
import { useAppStore, type EarnEvent } from '../state/appStore'
import { CoinIcon, XpIcon } from './ui'

function EarnItem({ event, onDone }: { event: EarnEvent; onDone: (id: number) => void }) {
  useEffect(() => {
    const id = window.setTimeout(() => onDone(event.id), 1600)
    return () => window.clearTimeout(id)
  }, [event.id, onDone])

  return (
    <span
      className="pk-earn"
      style={{
        background: event.kind === 'xp' ? 'var(--pk-butter-300)' : 'var(--pk-lilac-300)',
      }}
    >
      {event.kind === 'xp' ? <XpIcon size={15} /> : <CoinIcon size={14} />}
      +{event.amount.toLocaleString()} {event.kind === 'xp' ? 'XP' : 'gems'}
    </span>
  )
}

export default function EarnEffects() {
  const events = useAppStore((state) => state.earnEvents)
  const dismiss = useAppStore((state) => state.dismissEarnEvent)

  if (events.length === 0) return null

  return (
    <div className="pk-earn-layer" aria-live="polite" aria-atomic="false">
      {events.map((event) => (
        <EarnItem key={event.id} event={event} onDone={dismiss} />
      ))}
    </div>
  )
}

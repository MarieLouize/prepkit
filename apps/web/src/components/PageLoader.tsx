import { LoaderCircle } from 'lucide-react'

export default function PageLoader() {
  return (
    <main className="grid min-h-dvh place-items-center gap-3 px-5">
      <LoaderCircle size={30} className="animate-spin text-ink-900" aria-label="Loading" />
      <p className="text-sm font-bold text-ink-600">Loading PrepKit…</p>
    </main>
  )
}

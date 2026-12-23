import { Toaster as SonnerToaster, toast } from 'sonner'
import { useResolvedTheme } from '../lib/theme'

export { toast }

export function Toaster() {
  const theme = useResolvedTheme()
  return (
    <SonnerToaster
      position="top-center"
      theme={theme}
      toastOptions={{
        className: 'pk-toast',
        style: {
          background: 'var(--pk-ink-900)',
          color: 'var(--pk-paper-50)',
          border: '2px solid var(--pk-line)',
        },
      }}
    />
  )
}

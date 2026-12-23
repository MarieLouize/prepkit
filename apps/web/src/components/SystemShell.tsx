import type { ReactNode } from 'react'

export default function SystemShell({
  eyebrow,
  title,
  description,
  icon,
  children,
}: {
  eyebrow: string
  title: string
  description?: string
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-10 pt-10 lg:max-w-4xl lg:px-8">
      <div className="flex flex-1 flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-center lg:gap-14">
        <aside className="hidden lg:flex lg:flex-col lg:gap-4">
          <span className="text-6xl font-extrabold tracking-tight text-ink-900">prepkit</span>
          <p className="text-sm font-bold text-ink-600">Study. Practise. Repeat.</p>
          <div className="mt-4 rounded-jf-lg border-2 border-line bg-paper-50 p-6 shadow-lip">
            <div
              className="grid h-20 w-20 place-items-center rounded-full border-2 border-line"
              style={{ background: 'var(--pk-sky-300)' }}
            >
              {icon}
            </div>
            <p className="mt-4 text-sm font-bold text-ink-600">
              Not affiliated with JAMB, WAEC or NECO.
            </p>
          </div>
        </aside>

        <section className="flex flex-col gap-4 lg:rounded-jf-xl lg:border-2 lg:border-line lg:bg-paper-50 lg:p-8 lg:shadow-lip">
          <div
            className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-line lg:hidden"
            style={{ background: 'var(--pk-sky-300)' }}
          >
            {icon}
          </div>
          <div className="text-center lg:text-left">
            <p className="lab">{eyebrow}</p>
            <h1 className="mt-1 text-[32px]">{title}</h1>
            {description && <p className="mt-2 text-sm font-bold text-ink-600">{description}</p>}
          </div>
          {children}
        </section>
      </div>
    </main>
  )
}

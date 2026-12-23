import type { Tab } from '../nav'
import { BookOpen, Home, Menu, PenLine, TrendingUp, type LucideIcon } from './icons'

interface TabItem {
  id: Tab
  label: string
  Icon: LucideIcon
}

const items: TabItem[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'learn', label: 'Learn', Icon: BookOpen },
  { id: 'practice', label: 'Practice', Icon: PenLine },
  { id: 'progress', label: 'Progress', Icon: TrendingUp },
]

export default function BottomTabs({
  active,
  onChange,
  onOpenMenu,
  menuOpen = false,
}: {
  active: Tab
  onChange: (tab: Tab) => void
  onOpenMenu: () => void
  menuOpen?: boolean
}) {
  const left = items.slice(0, 2)
  const right = items.slice(2)

  function tabButton(item: TabItem) {
    const selected = item.id === active
    return (
      <button
        key={item.id}
        type="button"
        className={selected ? 'on' : ''}
        aria-current={selected ? 'page' : undefined}
        onClick={() => onChange(item.id)}
      >
        <i aria-hidden="true">
          <item.Icon size={20} strokeWidth={selected ? 2.4 : 2} />
        </i>
        {item.label}
      </button>
    )
  }

  return (
    <nav className="tabs fixed inset-x-0 bottom-0 z-20 lg:hidden" aria-label="Primary">
      {left.map(tabButton)}

      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={menuOpen}
        onClick={onOpenMenu}
      >
        <i
          className="grid place-items-center rounded-full"
          style={{
            width: 46,
            height: 30,
            background: 'var(--pk-ink-900)',
            color: 'var(--pk-paper-50)',
            border: '2px solid var(--pk-line)',
            boxShadow: menuOpen ? 'none' : '0 3px 0 var(--pk-line)',
            transform: menuOpen ? 'translateY(3px)' : undefined,
          }}
          aria-hidden="true"
        >
          <Menu size={19} />
        </i>
        Menu
      </button>

      {right.map(tabButton)}
    </nav>
  )
}

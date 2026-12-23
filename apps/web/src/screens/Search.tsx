import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState, PageHeader, SegmentedControl } from '../components/primitives'
import { ChevronRight, Search as SearchIcon } from '../components/icons'
import { searchIndex, type SearchCategory } from '../data/searchIndex'

type Filter = 'All' | SearchCategory

export default function Search() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('All')

  const normalized = query.trim().toLowerCase()
  const results = searchIndex.filter((entry) => {
    const matchesFilter = filter === 'All' || entry.category === filter
    const matchesQuery =
      normalized === '' || `${entry.label} ${entry.description}`.toLowerCase().includes(normalized)
    return matchesFilter && matchesQuery
  })

  const popular = searchIndex.slice(0, 5)

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-3xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Search"
        subtitle="Find topics, lessons, practice and screens."
        backLabel="Home"
        onBack={() => navigate('/home')}
      />

      <div className="relative">
        <SearchIcon
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-600"
          aria-hidden="true"
        />
        <input
          autoFocus
          className="pk-input pl-11"
          placeholder="Search PrepKit…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search PrepKit"
        />
      </div>

      <SegmentedControl
        label="Filter results"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'All', label: 'All' },
          { value: 'Learn', label: 'Learn' },
          { value: 'Practice', label: 'Practice' },
          { value: 'Screens', label: 'Screens' },
        ]}
      />

      {normalized === '' && (
        <div>
          <p className="lab">Popular</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {popular.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className="chip"
                onClick={() => setQuery(entry.label)}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {results.length === 0 ? (
        <EmptyState
          icon={<SearchIcon size={26} aria-hidden="true" />}
          title="No matches"
          description="Try a different word or filter."
        />
      ) : (
        <div className="grid gap-2">
          {results.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className="sc"
              style={{ background: 'var(--pk-paper-50)' }}
              onClick={() => navigate(entry.path)}
            >
              <span className="bd" aria-hidden="true">
                {entry.category.charAt(0)}
              </span>
              <span className="t">
                <b>{entry.label}</b>
                <span>{entry.description}</span>
              </span>
              <span className="pc">
                <ChevronRight size={18} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      )}

      <p className="mt-auto text-center text-[11px] text-ink-600">
        Tip: press Ctrl/⌘ + K anywhere to search.
      </p>
    </main>
  )
}

import type { ReactNode } from 'react'

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-extrabold">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      )
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-cream-200 px-1 py-0.5 font-mono text-[0.9em]"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return part
  })
}

/** Lightweight inline formatter: **bold**, *italic*, `code`, paragraphs and "- " bullets. */
export default function RichText({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/)
  return (
    <div className="grid gap-2.5">
      {blocks.map((block, i) => {
        const lines = block.split('\n')
        const isList = lines.every((line) => line.trim().startsWith('- '))
        if (isList) {
          return (
            <ul key={i} className="grid gap-1.5 pl-1">
              {lines.map((line, j) => (
                <li key={j} className="flex gap-2 text-[15px] font-semibold leading-relaxed">
                  <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-ink-900" />
                  <span>{renderInline(line.trim().slice(2))}</span>
                </li>
              ))}
            </ul>
          )
        }
        return (
          <p key={i} className="text-[15px] font-semibold leading-relaxed">
            {lines.map((line, j) => (
              <span key={j}>
                {renderInline(line)}
                {j < lines.length - 1 && <br />}
              </span>
            ))}
          </p>
        )
      })}
    </div>
  )
}

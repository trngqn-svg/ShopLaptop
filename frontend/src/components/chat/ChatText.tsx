import { parseBlocks } from '../../lib/markdown'

// Bold, italic and code. Everything else stays plain text: no HTML and no links from the model.
function inline(text: string) {
  return text.split(/(\*\*[^*\n]+\*\*|\*[^*\s][^*\n]*\*|`[^`\n]+`)/).map((part, i) => {
    if (i % 2 === 0) return part
    if (part.startsWith('**')) return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
    if (part.startsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>
    return <code key={i}>{part.slice(1, -1)}</code>
  })
}

export function ChatText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2">
      {parseBlocks(text).map((block, i) => {
        if (block.type === 'text') return <p key={i} className="whitespace-pre-line">{inline(block.text)}</p>
        const items = block.items.map((item, j) => <li key={j}>{inline(item)}</li>)
        return block.type === 'bullets'
          ? <ul key={i} className="flex list-disc flex-col gap-1 pl-5">{items}</ul>
          : <ol key={i} start={block.start} className="flex list-decimal flex-col gap-1 pl-5">{items}</ol>
      })}
    </div>
  )
}

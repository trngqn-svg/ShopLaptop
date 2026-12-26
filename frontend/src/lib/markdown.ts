export type TextBlock = { type: 'text'; text: string } | { type: 'bullets' | 'numbers'; start: number; items: string[] }

// The few Markdown blocks a chat answer uses: paragraphs, "- " and "1. " lists. A heading becomes bold text.
export function parseBlocks(markdown: string): TextBlock[] {
  const blocks: TextBlock[] = []
  let afterBlank = false
  for (const raw of markdown.split('\n')) {
    const line = raw.trim()
    const last = blocks.at(-1)
    const bullet = /^[-*•]\s+(.+)$/.exec(line)
    const number = /^(\d{1,3})[.)]\s+(.+)$/.exec(line)
    if (bullet || number) {
      const type = bullet ? 'bullets' : 'numbers'
      const item = bullet ? bullet[1] : number![2]
      if (last?.type === type) last.items.push(item)
      else blocks.push({ type, start: number ? Number(number[1]) : 1, items: [item] })
    } else if (line) {
      const text = line.replace(/^#{1,6}\s+(.+)$/, '**$1**')
      if (last?.type === 'text' && !afterBlank) last.text += `\n${text}`
      else blocks.push({ type: 'text', text })
    }
    afterBlank = !line
  }
  return blocks
}

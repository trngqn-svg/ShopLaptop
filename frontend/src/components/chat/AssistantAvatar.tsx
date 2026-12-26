import { Bot } from 'lucide-react'

// Decorative: the text beside it says who is speaking.
export function AssistantAvatar({ inverted = false }: { inverted?: boolean }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full ${inverted ? 'size-9 bg-white/15 text-white' : 'size-8 bg-primary-soft text-primary'}`}>
      <Bot className="size-5" />
    </span>
  )
}

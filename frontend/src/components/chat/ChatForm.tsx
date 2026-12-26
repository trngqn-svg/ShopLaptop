import { SendHorizontal } from 'lucide-react'
import { useState, type KeyboardEvent, type RefObject } from 'react'

interface Props {
  busy: boolean
  inputRef: RefObject<HTMLTextAreaElement | null>
  onSend: (text: string) => void
}

export function ChatForm({ busy, inputRef, onSend }: Props) {
  const [text, setText] = useState('')
  const message = text.trim()

  const submit = () => {
    if (busy || !message) return
    setText('')
    onSend(message)
    inputRef.current?.focus() // the send button is disabled now and would lose focus
  }

  // Enter sends, Shift+Enter starts a new line. While an input method (such as Telex) composes, Enter belongs to it.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    submit()
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit() }} className="shrink-0 border-t border-border p-3">
      <div className="flex items-end gap-1 rounded-panel border border-border bg-surface p-1 transition-[border-color,box-shadow] duration-200 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 hover:border-ink-muted motion-reduce:transition-none">
        {/* Grows with its text; a browser without field-sizing scrolls instead. 16px on phones, so iOS does not zoom in. */}
        <textarea
          ref={inputRef}
          aria-label="Message"
          placeholder="Ask me about laptops..."
          rows={1}
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          className="field-sizing-content max-h-32 min-w-0 flex-1 resize-none bg-transparent px-2.5 py-2 text-base outline-none placeholder:text-ink-muted sm:text-sm"
        />
        <button
          type="submit"
          aria-label="Send message"
          disabled={busy || !message}
          className="cursor-pointer rounded-full bg-primary p-2.5 text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-muted"
        >
          <SendHorizontal aria-hidden="true" className="size-4" />
        </button>
      </div>
    </form>
  )
}

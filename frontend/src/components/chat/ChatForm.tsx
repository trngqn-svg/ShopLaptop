import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Button } from '../Button'
import { TextAreaField } from '../TextAreaField'

interface Props {
  busy: boolean
  // Calls onFail when the message could not be answered, so its text can be put back.
  onSend: (text: string, onFail: () => void) => void
}

export function ChatForm({ busy, onSend }: Props) {
  const [text, setText] = useState('')
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => formRef.current?.querySelector('textarea')?.focus(), [])

  const submit = () => {
    const message = text.trim()
    if (busy || !message) return
    setText('')
    onSend(message, () => setText((current) => current || message))
  }

  // Enter sends, Shift+Enter starts a new line. While an input method (such as Telex) composes, Enter belongs to it.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    submit()
  }

  return (
    <form ref={formRef} onSubmit={(e) => { e.preventDefault(); submit() }} className="flex flex-col gap-2 border-t border-border p-4">
      <TextAreaField id="chat-message" label="Your message" rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown} />
      <Button type="submit" loading={busy}>{busy ? 'Thinking…' : 'Send'}</Button>
    </form>
  )
}

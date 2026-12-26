import { AssistantAvatar } from './AssistantAvatar'

export function TypingIndicator() {
  return (
    <div className="flex items-end gap-2">
      <AssistantAvatar />
      <p className="flex gap-1 rounded-panel rounded-bl-sm bg-canvas px-4 py-3.5">
        <span className="sr-only">Looking for laptops…</span>
        {['', '[animation-delay:150ms]', '[animation-delay:300ms]'].map((delay) => (
          <span key={delay} aria-hidden="true" className={`size-1.5 animate-bounce rounded-full bg-ink-muted motion-reduce:animate-none ${delay}`} />
        ))}
      </p>
    </div>
  )
}

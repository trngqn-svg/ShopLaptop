// The wording is agreed in docs/api/chat.md (client requirements).
export function ChatNotice() {
  return (
    <div className="text-xs text-ink-muted">
      <p>AI answers can be wrong. Google processes your messages and reviewers may read them, so don’t share personal information. For ages 18 and over.</p>
      <details className="mt-1">
        <summary className="w-fit cursor-pointer rounded-control underline underline-offset-2 hover:text-ink">What we record</summary>
        <p className="mt-1">We record the filters used and the laptops suggested, never your messages or who you are. This conversation stays in this browser tab until you start a new one, log out or close the tab.</p>
      </details>
    </div>
  )
}

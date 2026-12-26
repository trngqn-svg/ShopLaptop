interface Props {
  label: string
  prompts: { label: string; message?: string }[] // message: what is sent, when it says more than the label
  disabled?: boolean
  onChoose: (message: string) => void
}

// Questions the visitor can ask with one click.
export function ChatPrompts({ label, prompts, disabled, onChoose }: Props) {
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {prompts.map((prompt) => (
        <li key={prompt.label}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChoose(prompt.message ?? prompt.label)}
            className="cursor-pointer rounded-full border border-primary/30 bg-surface px-3 py-1.5 text-left text-sm font-medium text-primary transition-colors hover:border-primary hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50"
          >
            {prompt.label}
          </button>
        </li>
      ))}
    </ul>
  )
}

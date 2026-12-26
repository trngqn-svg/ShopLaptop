import { ChevronUp, Minus, SquarePen, X } from 'lucide-react'
import { AssistantAvatar } from './AssistantAvatar'

interface Props {
  minimized: boolean
  canStartOver: boolean
  onStartOver: () => void
  onToggleMinimized: () => void
  onClose: () => void
}

export function ChatHeader({ minimized, canStartOver, onStartOver, onToggleMinimized, onClose }: Props) {
  const actions = [
    { label: 'New conversation', Icon: SquarePen, onClick: onStartOver, disabled: !canStartOver, className: '' },
    // Phones have no room beside the window, so there it only closes.
    { label: minimized ? 'Expand chat' : 'Minimize chat', Icon: minimized ? ChevronUp : Minus, onClick: onToggleMinimized, disabled: false, className: 'max-sm:hidden' },
    { label: 'Close chat', Icon: X, onClick: onClose, disabled: false, className: '' },
  ]
  return (
    <div className="flex h-16 shrink-0 items-center gap-3 bg-primary px-4 text-white">
      <AssistantAvatar inverted />
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-semibold leading-tight">Laptop Assistant</h2>
        <p className="truncate text-xs text-white/80">Your AI shopping advisor</p>
      </div>
      <div className="-mr-2 flex">
        {actions.map(({ label, Icon, onClick, disabled, className }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            title={label}
            disabled={disabled}
            onClick={onClick}
            className={`cursor-pointer rounded-control p-2 transition-colors hover:bg-white/15 focus-visible:-outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent ${className}`}
          >
            <Icon aria-hidden="true" className="size-5" />
          </button>
        ))}
      </div>
    </div>
  )
}

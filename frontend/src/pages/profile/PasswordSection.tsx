import { useState } from 'react'
import { Button } from '../../components/Button'
import { PasswordForm } from './PasswordForm'

// One line until the user asks for the form: people rarely change their password.
export function PasswordSection() {
  const [view, setView] = useState<'initial' | 'open' | 'closed'>('initial')

  if (view === 'open') return <PasswordForm onClose={() => setView('closed')} />
  return (
    <div className="flex items-center justify-between gap-4">
      <span aria-hidden="true" className="tracking-widest text-ink-muted">••••••••</span>
      {/* After the form closes, keyboard focus comes back here. */}
      <Button variant="secondary" autoFocus={view === 'closed'} onClick={() => setView('open')}>Change password</Button>
    </div>
  )
}

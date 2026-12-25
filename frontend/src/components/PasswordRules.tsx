import { Circle, CircleCheck } from 'lucide-react'
import { PASSWORD_RULES } from '../lib/authRules'

interface Props {
  id: string
  password: string
}

// The password policy as a live checklist.
export function PasswordRules({ id, password }: Props) {
  return (
    <ul id={id} aria-label="Password conditions" className="-mt-2 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
      {PASSWORD_RULES.map(({ label, test }) => {
        const met = test(password)
        const Icon = met ? CircleCheck : Circle
        return (
          <li key={label} className={`flex items-center gap-1.5 transition-colors duration-200 ${met ? 'text-success' : 'text-ink-muted'}`}>
            <Icon aria-hidden="true" className="size-3.5 shrink-0" />
            {label}
            <span className="sr-only">{met ? '(met)' : '(not met)'}</span>
          </li>
        )
      })}
    </ul>
  )
}

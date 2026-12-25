import { useEffect } from 'react'
import { changePassword } from '../../api/profile'
import { Button } from '../../components/Button'
import { ErrorState } from '../../components/ErrorState'
import { FormField } from '../../components/FormField'
import { PasswordRules } from '../../components/PasswordRules'
import { useForm } from '../../hooks/useForm'
import { useToast } from '../../hooks/useToast'
import { newPasswordError } from '../../lib/authRules'
import { errorMessage } from '../../lib/problem'

// Closing it unmounts it, which also forgets what was typed.
export function PasswordForm({ onClose }: { onClose: () => void }) {
  const showToast = useToast()
  const { form, field, values, failure, busy } = useForm({
    initial: { currentPassword: '', newPassword: '', confirmPassword: '' },
    validate: ({ currentPassword, newPassword, confirmPassword }) => ({
      currentPassword: currentPassword === '' ? 'Enter your current password.' : undefined,
      newPassword: newPasswordError(newPassword),
      confirmPassword: confirmPassword === '' ? 'Enter your new password again.' : confirmPassword !== newPassword ? 'The passwords don’t match.' : undefined,
    }),
    send: async ({ currentPassword, newPassword }) => {
      await changePassword({ currentPassword, newPassword })
      onClose()
      showToast({ title: 'Password changed', detail: 'Your other devices will be logged out.' })
    },
  })

  // It opens at the bottom of the page, so bring all of it into view, clear of the chat button.
  const formRef = form.ref
  useEffect(() => {
    formRef.current?.scrollIntoView({ block: 'nearest' })
  }, [formRef])

  return (
    <form {...form} className="flex scroll-mb-20 flex-col gap-4 transition duration-200 starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none">
      {failure !== null && <ErrorState compact title={errorMessage(failure)} />}
      <FormField id="password-current" label="Current password" type="password" autoComplete="current-password" autoFocus {...field('currentPassword')} />
      <FormField id="password-new" label="New password" type="password" autoComplete="new-password" aria-describedby="password-new-rules" {...field('newPassword')} />
      <PasswordRules id="password-new-rules" password={values.newPassword} />
      <FormField id="password-confirm" label="Confirm new password" type="password" autoComplete="new-password" {...field('confirmPassword')} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={busy}>{busy ? 'Updating password…' : 'Update password'}</Button>
        <Button variant="ghost" disabled={busy} onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}

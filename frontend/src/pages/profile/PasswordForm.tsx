import { changePassword } from '../../api/profile'
import { Button } from '../../components/Button'
import { ErrorState } from '../../components/ErrorState'
import { FormField } from '../../components/FormField'
import { PasswordRules } from '../../components/PasswordRules'
import { useForm } from '../../hooks/useForm'
import { useToast } from '../../hooks/useToast'
import { newPasswordError } from '../../lib/authRules'
import { errorMessage } from '../../lib/problem'

export function PasswordForm() {
  const showToast = useToast()
  const { form, field, values, reset, failure, busy } = useForm({
    initial: { currentPassword: '', newPassword: '', confirmPassword: '' },
    validate: ({ currentPassword, newPassword, confirmPassword }) => ({
      currentPassword: currentPassword === '' ? 'Enter your current password.' : undefined,
      newPassword: newPasswordError(newPassword),
      confirmPassword: confirmPassword === '' ? 'Enter your new password again.' : confirmPassword !== newPassword ? 'The passwords don’t match.' : undefined,
    }),
    send: async ({ currentPassword, newPassword }) => {
      await changePassword({ currentPassword, newPassword })
      reset()
      showToast({ title: 'Password changed', detail: 'Your other devices will be logged out.' })
    },
  })

  return (
    <form {...form} className="flex flex-col gap-4">
      {failure !== null && <ErrorState compact title={errorMessage(failure)} />}
      <FormField id="password-current" label="Current password" type="password" autoComplete="current-password" {...field('currentPassword')} />
      <FormField id="password-new" label="New password" type="password" autoComplete="new-password" aria-describedby="password-new-rules" {...field('newPassword')} />
      <PasswordRules id="password-new-rules" password={values.newPassword} />
      <FormField id="password-confirm" label="Confirm new password" type="password" autoComplete="new-password" {...field('confirmPassword')} />
      <Button type="submit" loading={busy} className="self-start">{busy ? 'Changing password…' : 'Change password'}</Button>
    </form>
  )
}

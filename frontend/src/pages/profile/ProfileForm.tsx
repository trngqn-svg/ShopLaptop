import { updateProfile } from '../../api/profile'
import { Button } from '../../components/Button'
import { ErrorState } from '../../components/ErrorState'
import { FormField } from '../../components/FormField'
import { useAuth } from '../../hooks/useAuth'
import { useForm } from '../../hooks/useForm'
import { useToast } from '../../hooks/useToast'
import { errorMessage } from '../../lib/problem'
import type { UserDto } from '../../types/auth'

export function ProfileForm({ user }: { user: UserDto }) {
  const { updateUser } = useAuth()
  const showToast = useToast()
  const { form, field, failure, busy } = useForm({
    initial: { fullName: user.fullName, phoneNumber: user.phoneNumber ?? '' },
    validate: ({ fullName }) => ({ fullName: fullName.trim() === '' ? 'Enter your full name.' : undefined }),
    send: async ({ fullName, phoneNumber }) => {
      updateUser(await updateProfile({ fullName, phoneNumber: phoneNumber.trim() || null }))
      showToast({ title: 'Profile saved' })
    },
  })

  return (
    <form {...form} className="flex flex-col gap-4">
      {failure !== null && <ErrorState compact title={errorMessage(failure)} />}
      <FormField id="profile-name" label="Full name" autoComplete="name" maxLength={200} {...field('fullName')} />
      <FormField id="profile-phone" label="Phone (optional)" type="tel" autoComplete="tel" hint="We fill this in for you at checkout." {...field('phoneNumber')} required={false} />
      <FormField id="profile-email" label="Email" type="email" value={user.email} disabled hint="This is your login name, so it can’t be changed." />
      <Button type="submit" loading={busy} className="self-start">{busy ? 'Saving…' : 'Save changes'}</Button>
    </form>
  )
}

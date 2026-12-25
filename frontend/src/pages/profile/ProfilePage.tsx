import { useAuth } from '../../hooks/useAuth'
import { AvatarEditor } from './AvatarEditor'
import { PasswordSection } from './PasswordSection'
import { ProfileForm } from './ProfileForm'

const cardClass = 'flex flex-col gap-6 rounded-card bg-surface p-6 shadow-card'

export function ProfilePage() {
  const { user } = useAuth()
  if (!user) return null // RequireAuth sends guests to the login page

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-bold">My profile</h1>
      <section aria-labelledby="profile-heading" className={cardClass}>
        <h2 id="profile-heading" className="text-lg font-semibold">Personal information</h2>
        <AvatarEditor user={user} />
        <ProfileForm user={user} />
      </section>
      <section aria-labelledby="password-heading" className={cardClass}>
        <h2 id="password-heading" className="text-lg font-semibold">Password</h2>
        <PasswordSection />
      </section>
    </div>
  )
}

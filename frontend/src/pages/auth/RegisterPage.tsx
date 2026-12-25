import { Link, Navigate, useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { ErrorState } from '../../components/ErrorState'
import { FormField } from '../../components/FormField'
import { PasswordRules } from '../../components/PasswordRules'
import { useAuth } from '../../hooks/useAuth'
import { useForm } from '../../hooks/useForm'
import { useNextPath } from '../../hooks/useNextPath'
import { useToast } from '../../hooks/useToast'
import { errorMessage } from '../../lib/problem'
import { AuthCard } from './AuthCard'
import { emailError, newPasswordError } from '../../lib/authRules'

export function RegisterPage() {
  const { user, register } = useAuth()
  const next = useNextPath()
  const navigate = useNavigate()
  const showToast = useToast()
  const { form, field, values, failure, busy } = useForm({
    initial: { fullName: '', email: '', password: '', confirmPassword: '' },
    validate: ({ fullName, email, password, confirmPassword }) => ({
      fullName: fullName.trim() === '' ? 'Enter your full name.' : undefined,
      email: emailError(email),
      password: newPasswordError(password),
      confirmPassword: confirmPassword === '' ? 'Enter your password again.' : confirmPassword !== password ? 'The passwords don’t match.' : undefined,
    }),
    send: async ({ fullName, email, password }) => {
      await register({ fullName, email, password })
      showToast({ title: 'Your account is ready. Welcome to Laptopia!' })
      navigate(next, { replace: true })
    },
  })

  if (user) return <Navigate to={next} replace />

  return (
    <AuthCard
      title="Create an account"
      footer={<>Already have an account? <Link className="font-medium text-primary" to={`/login?next=${encodeURIComponent(next)}`}>Log in</Link></>}
    >
      <form {...form} className="flex flex-col gap-4">
        {failure !== null && <ErrorState compact title={errorMessage(failure)} />}
        <FormField id="register-name" label="Full name" autoComplete="name" maxLength={200} {...field('fullName')} />
        <FormField id="register-email" label="Email" type="email" autoComplete="email" maxLength={256} {...field('email')} />
        <FormField id="register-password" label="Password" type="password" autoComplete="new-password" aria-describedby="register-password-rules" {...field('password')} />
        <PasswordRules id="register-password-rules" password={values.password} />
        <FormField id="register-confirm" label="Confirm password" type="password" autoComplete="new-password" {...field('confirmPassword')} />
        <Button type="submit" loading={busy}>{busy ? 'Creating account…' : 'Create account'}</Button>
      </form>
    </AuthCard>
  )
}

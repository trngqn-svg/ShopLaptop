import { Link, Navigate, useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { ErrorState } from '../../components/ErrorState'
import { FormField } from '../../components/FormField'
import { useAuth } from '../../hooks/useAuth'
import { useForm } from '../../hooks/useForm'
import { useNextPath } from '../../hooks/useNextPath'
import { useToast } from '../../hooks/useToast'
import { errorMessage } from '../../lib/problem'
import { AuthCard } from './AuthCard'
import { emailError } from '../../lib/authRules'

export function LoginPage() {
  const { user, login } = useAuth()
  const next = useNextPath()
  const navigate = useNavigate()
  const showToast = useToast()
  const { form, field, failure, busy } = useForm({
    initial: { email: '', password: '' },
    validate: ({ email, password }) => ({
      email: emailError(email),
      password: password.trim() === '' ? 'Enter your password.' : undefined,
    }),
    send: async (values) => {
      await login(values)
      showToast({ title: 'You’re logged in.' })
      navigate(next, { replace: true })
    },
  })

  if (user) return <Navigate to={next} replace />

  return (
    <AuthCard
      title="Log in"
      footer={<>New here? <Link className="font-medium text-primary" to={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></>}
    >
      <form {...form} className="flex flex-col gap-4">
        {failure !== null && <ErrorState compact title={errorMessage(failure)} />}
        <FormField id="login-email" label="Email" type="email" autoComplete="email" {...field('email')} />
        <FormField id="login-password" label="Password" type="password" autoComplete="current-password" {...field('password')} />
        <Button type="submit" loading={busy}>{busy ? 'Logging in…' : 'Log in'}</Button>
      </form>
    </AuthCard>
  )
}

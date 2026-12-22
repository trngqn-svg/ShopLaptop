import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { ErrorState } from '../../components/ErrorState'
import { FormField } from '../../components/FormField'
import { useAuth } from '../../hooks/useAuth'
import { useNextPath } from '../../hooks/useNextPath'
import { errorMessage, fieldErrors } from '../../lib/problem'
import { AuthCard } from './AuthCard'

export function LoginPage() {
  const { user, login } = useAuth()
  const next = useNextPath()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={next} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(form)
      navigate(next, { replace: true })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  const errors = fieldErrors(error)

  return (
    <AuthCard
      title="Log in"
      footer={<>New here? <Link className="font-medium text-primary" to={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></>}
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {error !== null && Object.keys(errors).length === 0 && <ErrorState title={errorMessage(error)} />}
        <FormField id="login-email" label="Email" type="email" autoComplete="email" required value={form.email} error={errors.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <FormField id="login-password" label="Password" type="password" autoComplete="current-password" required value={form.password} error={errors.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <Button type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</Button>
      </form>
    </AuthCard>
  )
}

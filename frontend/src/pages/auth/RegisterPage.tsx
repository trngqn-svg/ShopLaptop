import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { ErrorState } from '../../components/ErrorState'
import { FormField } from '../../components/FormField'
import { useAuth } from '../../hooks/useAuth'
import { useNextPath } from '../../hooks/useNextPath'
import { errorMessage, fieldErrors } from '../../lib/problem'
import { AuthCard } from './AuthCard'

export function RegisterPage() {
  const { user, register } = useAuth()
  const next = useNextPath()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={next} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await register(form)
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
      title="Create an account"
      footer={<>Already have an account? <Link className="font-medium text-primary" to={`/login?next=${encodeURIComponent(next)}`}>Log in</Link></>}
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {error !== null && Object.keys(errors).length === 0 && <ErrorState title={errorMessage(error)} />}
        <FormField id="register-name" label="Full name" autoComplete="name" required maxLength={200} value={form.fullName} error={errors.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <FormField id="register-email" label="Email" type="email" autoComplete="email" required value={form.email} error={errors.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <FormField
          id="register-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          value={form.password}
          error={errors.password}
          hint="At least 6 characters, with upper and lower case letters, a digit and a symbol."
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <Button type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</Button>
      </form>
    </AuthCard>
  )
}

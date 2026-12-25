import { useRef, useState, type ChangeEvent, type FocusEvent, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { ApiError } from '../api/client'
import { fieldErrors } from '../lib/problem'

type Values = Record<string, string>
type Errors<T> = Partial<Record<keyof T, string>>

interface Options<T> {
  initial: T
  validate: (values: T) => Errors<T>
  send: (values: T) => Promise<void>
}

// State of a form of text fields. A field is checked when the user leaves it or submits; once it has
// failed it is re-checked on every change. `failure` is an error that belongs to no field.
export function useForm<T extends Values>({ initial, validate, send }: Options<T>) {
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState(initial)
  const [flagged, setFlagged] = useState<(keyof T)[]>([])
  const [serverErrors, setServerErrors] = useState<Errors<T>>({})
  const [failure, setFailure] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const names = Object.keys(initial) as (keyof T & string)[]
  const invalid = validate(values)
  const errorOf = (name: keyof T) => (flagged.includes(name) ? invalid[name] : undefined) ?? serverErrors[name]

  const focusField = (name: string) => formRef.current?.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus()

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setValues((v) => ({ ...v, [name]: value }))
    setServerErrors((errors) => ({ ...errors, [name]: undefined }))
  }

  const onBlur = (e: FocusEvent<HTMLInputElement>) => {
    const left = e.target.name
    // Filled fields are included, so changing the password also re-checks its confirmation.
    const failed = names.filter((name) => invalid[name] && (name === left || values[name] !== ''))
    const flag = () => setFlagged((f) => [...f, ...failed])
    // Mid-click, wait for the click to land: a new message would move the button from under the pointer.
    if (document.querySelector(':active')) window.addEventListener('click', flag, { once: true })
    else flag()
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const firstInvalid = names.find((name) => invalid[name])
    if (firstInvalid) {
      // Render the message first, so a screen reader reads it with the focused field.
      flushSync(() => setFlagged(names))
      focusField(firstInvalid)
      return
    }

    setBusy(true)
    setFailure(null)
    setServerErrors({})
    try {
      await send(values)
    } catch (error) {
      const fields = fieldErrors(error) as Errors<T>
      const firstRefused = names.find((name) => fields[name])
      const wrongCredentials = 'password' in initial && error instanceof ApiError && error.status === 401
      flushSync(() => {
        if (firstRefused) setServerErrors(fields)
        else setFailure(error)
        if (wrongCredentials) {
          setValues((v) => ({ ...v, password: '' }))
          setFlagged([])
        }
      })
      if (firstRefused) focusField(firstRefused)
      else if (wrongCredentials) focusField('password')
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    setValues(initial)
    setFlagged([])
  }

  // Everything a <FormField> needs for one field.
  const field = (name: keyof T & string) => ({ name, value: values[name], error: errorOf(name), onChange, onBlur, required: true })

  return { values, field, reset, failure, busy, form: { ref: formRef, onSubmit, noValidate: true } }
}

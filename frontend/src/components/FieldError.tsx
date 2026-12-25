interface Props {
  id: string
  children: string
}

// The message under an invalid field. Fades in; the field points to it with aria-describedby.
export function FieldError({ id, children }: Props) {
  return (
    <p id={id} className="mt-1 text-sm text-danger transition duration-200 starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none">
      {children}
    </p>
  )
}

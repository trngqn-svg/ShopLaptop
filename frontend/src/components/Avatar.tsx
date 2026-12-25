interface Props {
  name: string
  src: string | null
  size?: 'sm' | 'lg'
}

const sizes = { sm: 'size-8 text-xs', lg: 'size-20 text-2xl' }

// The user's picture, or their initials. Decorative: always shown next to the name, or inside a labelled button.
export function Avatar({ name, src, size = 'sm' }: Props) {
  if (src) return <img src={src} alt="" className={`shrink-0 rounded-full object-cover ${sizes[size]}`} />

  const words = name.trim().split(/\s+/)
  const initials = [words[0], words.length > 1 ? words.at(-1) : ''].map((w) => [...(w ?? '')][0] ?? '').join('')
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary uppercase ${sizes[size]}`}>
      {initials}
    </span>
  )
}

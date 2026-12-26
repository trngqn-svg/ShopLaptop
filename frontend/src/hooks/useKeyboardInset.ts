import { useEffect, useState } from 'react'

// Height in px of the on-screen keyboard. Phones lay it over the page, so anything fixed to the bottom has to move up.
export function useKeyboardInset() {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    // Zooming in also makes the visible part smaller, but that is no keyboard.
    const update = () => setInset(view.scale > 1 ? 0 : Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop)))
    update()
    view.addEventListener('resize', update)
    view.addEventListener('scroll', update)
    return () => {
      view.removeEventListener('resize', update)
      view.removeEventListener('scroll', update)
    }
  }, [])
  return inset
}

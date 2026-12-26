import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'

// Stops the user from leaving a page with unsaved changes. While `blocker.state` is 'blocked', ask, then proceed() or reset().
// Reloading or closing the tab shows the browser's own question. Call letGo() just before a navigation that follows a save.
export function useUnsavedChanges(dirty: boolean) {
  const saved = useRef(false)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saved.current && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  return { blocker, letGo: () => { saved.current = true } }
}

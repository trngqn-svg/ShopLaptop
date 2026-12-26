import { useSearchParams } from 'react-router'
import { useAuth } from './useAuth'

// The ?next= target after login/register. Only same-site paths, so a crafted link cannot send users elsewhere.
// Admins land in the admin area, customers never do. Until someone is logged in, it is the target as asked.
export function useNextPath() {
  const { user, isAdmin } = useAuth()
  const [params] = useSearchParams()
  const next = params.get('next') ?? '/'
  const path = next.startsWith('/') && !next.startsWith('//') ? next : '/'
  if (!user || /^\/admin(?![^/?])/.test(path) === isAdmin) return path
  return isAdmin ? '/admin' : '/'
}

import { useSearchParams } from 'react-router'

// The ?next= target after login/register. Only same-site paths, so a crafted link cannot send users elsewhere.
export function useNextPath() {
  const [params] = useSearchParams()
  const next = params.get('next') ?? '/'
  return next.startsWith('/') && !next.startsWith('//') ? next : '/'
}

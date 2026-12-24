import { ApiError } from '../api/client'

// First message per field from a 400 ProblemDetails, e.g. { email: "..." }. Empty for any other error.
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.problem.errors) return {}
  return Object.fromEntries(Object.entries(error.problem.errors).map(([key, messages]) => [key, messages[0] ?? '']))
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'That didn’t work. Please try again.')

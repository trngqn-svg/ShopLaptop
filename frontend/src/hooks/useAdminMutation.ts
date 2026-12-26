import { useMutation, useQueryClient } from '@tanstack/react-query'
import { errorMessage, fieldErrors } from '../lib/problem'
import { useToast } from './useToast'

interface Options<T, R> {
  send: (input: T) => Promise<R>
  refresh: string[] // first part of the query keys to read again
  done: (result: R, input: T) => string // toast titles
  failed?: string // leave out when the form shows the error itself
}

// A change made from an admin table: stays pending until the table shows the new data, and tells the result in a toast.
export function useAdminMutation<T = void, R = unknown>({ send, refresh, done, failed }: Options<T, R>) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  return useMutation({
    mutationFn: send,
    networkMode: 'always', // offline must show an error, not wait
    onSuccess: async (result, input) => {
      await Promise.all(refresh.map((key) => queryClient.invalidateQueries({ queryKey: [key] })))
      showToast({ title: done(result, input) })
    },
    onError: (error) => failed && showToast({ tone: 'error', title: failed, detail: Object.values(fieldErrors(error))[0] ?? errorMessage(error) }),
  })
}

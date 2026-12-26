import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getCustomer, getCustomers } from '../api/customers'
import type { CustomerQuery } from '../types/customers'

// staleTime 0: orders change these numbers, so read them again on every visit.
export function useCustomers(query: CustomerQuery) {
  return useQuery({
    queryKey: ['customers', 'list', query],
    queryFn: ({ signal }) => getCustomers(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}

export function useCustomer(id: string) {
  return useQuery({ queryKey: ['customers', id], queryFn: ({ signal }) => getCustomer(id, signal), staleTime: 0 })
}

// <input type="datetime-local"> works in the browser's time zone; the API works in UTC.
export const toDateInput = (iso: string | null) => {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export const fromDateInput = (local: string) => (local ? new Date(local).toISOString() : null)

// The one place that decides how money and specs are shown.
// Money is whole VND in Vietnamese format (29.741.500 ₫); dates follow the English UI.
const LOCALE = 'en-US'

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

export const formatPrice = (value: number) => money.format(value)

export const formatStorage = (gb: number) => (gb >= 1024 && gb % 1024 === 0 ? `${gb / 1024} TB` : `${gb} GB`)

export const formatDate = (iso: string) => new Date(iso).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })

// A calendar day (yyyy-mm-dd), read as local so it never moves to the day before.
export const formatDay = (day: string) => new Date(`${day}T00:00`).toLocaleDateString(LOCALE, { month: 'short', day: 'numeric' })

const compact = new Intl.NumberFormat(LOCALE, { notation: 'compact' })

// Chart axes only: 40M
export const formatCompact = (value: number) => compact.format(value)

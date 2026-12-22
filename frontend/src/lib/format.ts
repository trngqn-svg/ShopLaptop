// The one place that decides how money and specs are shown.
// shortcut: prices are shown in USD as in the API examples; change CURRENCY/LOCALE if the shop sells in VND.
const CURRENCY = 'USD'
const LOCALE = 'en-US'

const money = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY })

export const formatPrice = (value: number) => money.format(value)

export const formatStorage = (gb: number) => (gb >= 1024 && gb % 1024 === 0 ? `${gb / 1024} TB` : `${gb} GB`)

export const formatDate = (iso: string) => new Date(iso).toLocaleString(LOCALE)

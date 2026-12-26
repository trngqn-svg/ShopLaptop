// The server's slug rules (docs/api/brands.md#shared-behaviour), for a preview only: the server makes the real slug.
export const slugify = (name: string) =>
  name
    .toLowerCase()
    .replaceAll('đ', 'd')
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

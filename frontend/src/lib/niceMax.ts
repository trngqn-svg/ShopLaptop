// The top of a chart axis: the first of 2, 4, 10, 20, 40, 100... that fits, so half of it is a round number too.
export function niceMax(highest: number) {
  if (highest <= 0) return 2
  const power = 10 ** Math.floor(Math.log10(highest))
  return power * ([2, 4, 10].find((step) => highest <= step * power) ?? 20)
}

// Mirrors the DTOs in docs/api/ai-insights.md. Days are Vietnam days, yyyy-mm-dd.
export interface AiTotalsDto {
  answers: number
  answersWithSearch: number
  answersWithoutMatch: number
  suggestions: number
  clicks: number
}

export interface DailyAnswersDto {
  date: string
  answers: number
}

export interface DemandValueDto {
  value: string
  answerCount: number
  noMatchCount: number
  inShop: boolean
}

export interface DemandDto {
  brands: DemandValueDto[]
  categories: DemandValueDto[]
  cpus: DemandValueDto[]
  gpus: DemandValueDto[]
  ramGb: DemandValueDto[]
  storageGb: DemandValueDto[]
}

export interface BudgetDto {
  upTo: number | null // null: above the last limit
  answerCount: number
}

export interface MissedSearchDto {
  date: string
  brands: string[]
  categories: string[]
  cpu: string | null
  gpus: string[]
  ramGb: number[]
  storageGb: number[]
  minPrice: number | null
  maxPrice: number | null
  onSale: boolean
  hasText: boolean
}

export interface SuggestedProductDto {
  productId: number
  name: string
  thumbnailUrl: string | null
  suggestionCount: number
  clickCount: number
}

export interface AiInsightsDto {
  from: string
  to: string
  totals: AiTotalsDto
  daily: DailyAnswersDto[]
  demand: DemandDto
  budgets: BudgetDto[]
  noBudgetCount: number
  latestMisses: MissedSearchDto[]
  topProducts: SuggestedProductDto[]
}

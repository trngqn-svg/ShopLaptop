# AI Insights API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-26 |
| **Domain rules used** | [domain-model.md](../domain-model.md#business-rules) rule 13, [chat.md](chat.md#what-is-recorded) |

## Summary

What visitors look for through the shopping assistant, what the shop could not offer them, and which suggested laptops they open. Read-only, computed from the anonymous chat records. No new table or migration.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `getAiInsights` | `GET /api/ai-insights` | Admin | Everything the page shows |

Out of scope for this version: the conversations (never stored), orders that followed a suggestion (not linked), Gemini usage and cost, failed or refused messages (not recorded), text written by AI about these numbers, comparison with the previous period, custom date ranges, export.

## Shared behaviour

**Period**: the answers given in the last `days` Vietnam days, today included, exactly as on the [dashboard](dashboard.md#shared-behaviour). A search, suggestion or click belongs to the day of its answer.

**Everything counts answers, not searches.** The assistant can search several times for one message, so counting searches would count one visitor's wish twice. An answer counts at most once per value. One visitor can still get several answers: the records cannot tell visitors apart.

**Demand**: for each kind of filter, the values the assistant searched for.
- The kinds are brand, category, CPU, GPU, RAM and storage. Each list has the 10 values with the most answers, then alphabetical ignoring case (RAM and storage: smallest number first).
- Text values that differ only in upper and lower case are one value, shown in the spelling recorded most often (a tie: the first in ordinal order).
- **GPU names** are one value when they mean the same card: "4070", "RTX 4070", "rtx4070" and "NVIDIA GeForce RTX 4070 Laptop GPU".
  - They are compared without upper and lower case, spaces, dashes and the words NVIDIA, GeForce, AMD, Radeon, RTX, GTX, RX, Laptop and GPU. If nothing is left ("RTX" alone), the whole text is compared.
  - What remains must be equal, so "RTX 4070 Ti" is another card.
  - Shown is the spelling recorded most often among those with RTX, GTX or RX, so "RTX 4070" wins from "4070". Without one, the general rule applies.
  - This happens when reading. The records do not change, so older ones are counted correctly too, and `latestMisses` still shows them as recorded.
- `noMatchCount` counts the answers where **every** search with this value found nothing. The cause can be another filter of the same search, such as the price.
- `inShop` says whether an active product has this value **now**, matched as the assistant's search does: whole name for brand and category, part of the name for CPU and GPU, the same number for RAM and storage, never case-sensitive. A GPU also counts when a product's card is the same one by the rule above. A value with `inShop` = false is something the shop could consider selling.

**Budget**: the `MaxPrice` of the answer's **first** search that has one. Later searches are often looser because the first one found nothing.

**Searches without a match**: the latest searches with `ResultCount` = 0, with all their filters together, since one filter alone does not explain why nothing was found. They show the day, not the time.

**Values are text from outside.** The model wrote them and a visitor can influence them. The client shows them as plain text, never as HTML.

## Schemas

```yaml
AiInsightsDto:
  type: object
  required: [from, to, totals, daily, demand, budgets, noBudgetCount, latestMisses, topProducts]
  properties:
    from:          { type: string, format: date, example: "2026-11-27", description: "First Vietnam day of the range" }
    to:            { type: string, format: date, example: "2026-12-26", description: "Last Vietnam day: today" }
    totals:        { $ref: AiTotalsDto }
    daily:         { type: array, items: { $ref: DailyAnswersDto }, description: "Exactly `days` entries, oldest first, zeros included" }
    demand:        { $ref: DemandDto }
    budgets:       { type: array, items: { $ref: BudgetDto }, description: "Always the five brackets below, lowest first" }
    noBudgetCount: { type: integer, description: "Answers with a search, but none with a maximum price" }
    latestMisses:  { type: array, maxItems: 10, items: { $ref: MissedSearchDto }, description: "Newest first" }
    topProducts:   { type: array, maxItems: 10, items: { $ref: SuggestedProductDto }, description: "Most suggested first, then most clicked, then productId ascending" }

AiTotalsDto:
  type: object
  required: [answers, answersWithSearch, answersWithoutMatch, suggestions, clicks]
  properties:
    answers:             { type: integer, description: "Every recorded answer" }
    answersWithSearch:   { type: integer, description: "Answers with at least one search" }
    answersWithoutMatch: { type: integer, description: "Answers with a search where every search found nothing" }
    suggestions:         { type: integer, description: "Laptops suggested, counted per answer" }
    clicks:              { type: integer, description: "Suggestions that were opened or added to the cart" }

DailyAnswersDto:
  type: object
  required: [date, answers]
  properties:
    date:    { type: string, format: date, example: "2026-12-26" }
    answers: { type: integer }

DemandDto:
  type: object
  required: [brands, categories, cpus, gpus, ramGb, storageGb]
  description: "Each is an array of DemandValueDto, maxItems 10"

DemandValueDto:
  type: object
  required: [value, answerCount, noMatchCount, inShop]
  properties:
    value:        { type: string, example: "Razer", description: "A number as text for RAM and storage, e.g. \"16\"" }
    answerCount:  { type: integer, minimum: 1 }
    noMatchCount: { type: integer, minimum: 0 }
    inShop:       { type: boolean }

BudgetDto:
  type: object
  required: [upTo, answerCount]
  properties:
    upTo:        { type: [number, "null"], format: decimal, description: "15000000, 20000000, 30000000, 50000000, then null = above. The amount itself belongs to its bracket" }
    answerCount: { type: integer }

MissedSearchDto:
  type: object
  required: [date, brands, categories, cpu, gpus, ramGb, storageGb, minPrice, maxPrice, onSale, hasText]
  properties:
    date:       { type: string, format: date }
    brands:     { type: array, items: { type: string } }
    categories: { type: array, items: { type: string } }
    cpu:        { type: [string, "null"] }
    gpus:       { type: array, items: { type: string } }
    ramGb:      { type: array, items: { type: integer } }
    storageGb:  { type: array, items: { type: integer } }
    minPrice:   { type: [number, "null"], format: decimal }
    maxPrice:   { type: [number, "null"], format: decimal }
    onSale:     { type: boolean }
    hasText:    { type: boolean, description: "The search also had words, which are not stored" }

SuggestedProductDto:
  type: object
  required: [productId, name, thumbnailUrl, suggestionCount, clickCount]
  properties:
    productId:       { type: integer }
    name:            { type: string, description: "The product's current name. Hidden products are included" }
    thumbnailUrl:    { type: [string, "null"] }
    suggestionCount: { type: integer, minimum: 1 }
    clickCount:      { type: integer, minimum: 0 }
```

No rates are sent: the client divides, and shows "–" when there is nothing to divide by.

---

## Operation: `getAiInsights` (GET /api/ai-insights)

**Security:** `Admin`

**Request**

```yaml
parameters:
  - { name: days, in: query, schema: { type: integer, enum: [7, 30, 90], default: 30 } }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | always, even when nothing was recorded | `AiInsightsDto` |
| 400 | `days` is not 7, 30 or 90 | ProblemDetails + `errors.days` |
| 401 | no / invalid token | — |
| 403 | not Admin | — |

```json
// 200 example, lists shortened
{
  "from": "2026-11-27", "to": "2026-12-26",
  "totals": { "answers": 42, "answersWithSearch": 35, "answersWithoutMatch": 6, "suggestions": 88, "clicks": 19 },
  "daily": [{ "date": "2026-12-26", "answers": 5 }],
  "demand": {
    "brands": [{ "value": "ASUS", "answerCount": 12, "noMatchCount": 1, "inShop": true }, { "value": "Razer", "answerCount": 4, "noMatchCount": 4, "inShop": false }],
    "categories": [], "cpus": [], "gpus": [],
    "ramGb": [{ "value": "16", "answerCount": 15, "noMatchCount": 2, "inShop": true }], "storageGb": []
  },
  "budgets": [
    { "upTo": 15000000, "answerCount": 3 }, { "upTo": 20000000, "answerCount": 9 }, { "upTo": 30000000, "answerCount": 8 },
    { "upTo": 50000000, "answerCount": 2 }, { "upTo": null, "answerCount": 1 }
  ],
  "noBudgetCount": 12,
  "latestMisses": [{ "date": "2026-12-26", "brands": ["Razer"], "categories": [], "cpu": null, "gpus": [], "ramGb": [16], "storageGb": [], "minPrice": null, "maxPrice": 30000000, "onSale": false, "hasText": false }],
  "topProducts": [{ "productId": 1, "name": "ASUS ROG Strix G16", "thumbnailUrl": null, "suggestionCount": 9, "clickCount": 4 }]
}
```

**Business rules**
- The response never holds an `answerId`: whoever has one can record clicks.
- The numbers are read at request time, not cached.

**Acceptance criteria**

Tests write the chat records directly to the test database, because a real answer needs the model and always happens now. "Answer" means one given today unless stated.

| ID | Given | When | Then |
|----|-------|------|------|
| AI-GET-01 | nothing recorded | an Admin GETs | 200, matches `AiInsightsDto`; all totals and `noBudgetCount` = 0, `daily` has 30 zeros, five budgets with 0, every other list is `[]` |
| AI-GET-02 | A: no search; B: a search with 0 results, then one with 3, suggests P1 (clicked) and P2; C: two searches with 0 results | GET | `answers` = 3, `answersWithSearch` = 2, `answersWithoutMatch` = 1, `suggestions` = 2, `clicks` = 1; today's `daily` entry = 3 |
| AI-GET-03 | — | GET with `?days=7`, `?days=30`, `?days=90` | `daily` has 7, 30, 90 entries, oldest first with no gaps; the first is `from`, the last is `to` = today in Vietnam |
| AI-GET-04 | answers at the first instant of the 7-day range (00:00 Vietnam time) and one second before, each with a search for its own brand and a suggestion | GET `?days=7`, then `?days=30` | only the first counts in every part of the response; then both |
| AI-GET-05 | one answer that searched "ASUS" twice, two others that searched "Asus" | GET | one brand value, "ASUS" (both spellings were recorded twice, so the tie rule decides), `answerCount` = 3 |
| AI-GET-06 | brand "Razer": answer A found nothing, B found nothing and then 2 results with "Razer" again, C found nothing with "Razer" and 5 without a brand | GET | "Razer" has `answerCount` = 3, `noMatchCount` = 2 |
| AI-GET-07 | an active product: brand "Asus", category "Gaming", CPU "AMD Ryzen 7 7840HS", GPU "NVIDIA RTX 4060", 16 GB, 512 GB; a hidden one of brand "Dell"; searches for "asus", "Dell", "Razer", "gaming", "Office", "ryzen 7", "Intel", "rtx 4060", "RTX 4090", 16, 32, 512, 1024 | GET | `inShop` is true for "asus", "gaming", "ryzen 7", "rtx 4060", 16, 512, and false for the others |
| AI-GET-08 | 11 brands, one searched in two answers and the others in one | GET | 10 values: the one with 2 first, then alphabetical |
| AI-GET-09 | RAM 8, 16 and 32 in one answer each | GET | "8", "16", "32" in that order |
| AI-GET-10 | answers whose searches have these maximum prices: 15000000; 15000001; 20000000 then 60000000; none then 50000000; 50000001; none; and one answer without a search | GET | `budgets` = 1, 2, 0, 1, 1; `noBudgetCount` = 1 |
| AI-GET-11 | 11 searches without a match using every filter, and one with a match | GET | `latestMisses` has the 10 newest, newest first, with all filters as recorded and the Vietnam day |
| AI-GET-12 | P1 suggested twice and clicked once, P2 twice and never, P3 once and clicked; P1 renamed and P2 hidden since | GET | P1 (2, 1) with its new name, P2 (2, 0), P3 (1, 1) |
| AI-GET-13 | 11 products suggested once each | GET | the 10 lowest ids, in order |
| AI-GET-14 | recorded answers | GET | no `answerId` or answer id anywhere in the body |
| AI-GET-15 | an Admin token | GET `?days=0`, `?days=31`, `?days=abc` | 400 each time, `errors.days` present |
| AI-GET-16 | — | GET with no token, then with a Customer token | 401, then 403 |
| AI-GET-17 | GPUs, one answer each: "4070" twice, "RTX 4070", "rtx4070", "NVIDIA GeForce RTX 4070 Laptop GPU"; one answer that searched "4070" and then "RTX 4070"; one with "RTX 4070 Ti" | GET | "RTX 4070" with `answerCount` = 6 and "RTX 4070 Ti" with 1 |
| AI-GET-18 | "4070" found nothing and "RTX 4070" 2 results in answer A; both found nothing in B | GET | "RTX 4070": `answerCount` = 2, `noMatchCount` = 1 |
| AI-GET-19 | an active product with GPU "NVIDIA RTX 4060"; searches for "GeForce RTX 4060", "RTX 4060 Ti", "RTX", "Arc" | GET | four values; `inShop` is true for "GeForce RTX 4060" and "RTX", false for the others |

---

## Open questions

None. Decided by the owner on 2026-12-26:

1. **Budget brackets** are up to 15, 20, 30 and 50 million, then above, fixed in the code. They split the shop's prices of that day (9 to 70 million) reasonably.
2. **Single searches that found nothing are shown**: the latest 10 with their filters and the day only. They hold no messages and nothing about the visitor.
3. **Only numbers, no AI-written summary.** It would use up the free Gemini quota that visitors share, and could state things the numbers do not show.
4. **"RTX 4070 Ti" is another card than "RTX 4070".** It is a different product with its own price.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-26 | Initial contract, `Approved` | the `test(ai-insights)` commit |
| 2026-12-26 | Different spellings of one GPU count as one value, AI-GET-17 to 19. `Approved` | the `test(chat)` fallback commit |

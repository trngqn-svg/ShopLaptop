# Chat API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-26 |
| **Domain rules used** | [domain-model.md](../domain-model.md#business-rules) rules 6, 7, 10 |

## Summary

A shopping assistant. A visitor describes what they need, and the assistant suggests laptops this shop sells. The language model is Google Gemini on the **free tier**, called by the backend only.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `sendChatMessage` | `POST /api/chat` | Public | Answer the last message of a conversation |
| `recordChatClick` | `PUT /api/chat/answers/{answerId}/products/{productId}/click` | Public | Note that the visitor opened a suggested product |

Out of scope for this version: reading the recorded data (the AI Insights page gets its own contract), linking a suggestion to a later order, saved conversations, questions about orders, ordering or changing the cart through chat, streaming, image or file input, web search.

## Shared behaviour

**Stateless**: the server stores no conversation, only the anonymous facts under [What is recorded](#what-is-recorded). The client keeps it in memory and sends the recent messages each time. Reloading the page starts a new chat.

**Who can use it**: everyone. A valid token only raises the daily limit. A missing or invalid token means guest, never 401.

**Daily limit**: guests get 10 messages per IP address, logged-in users (any role) 30 per account.
- Every message that passes validation counts, also when the answer is a 503.
- The count restarts 24 hours after the first counted message. It is kept in the server's memory, so a restart clears it.
- Both numbers are configuration: `Chat:GuestDailyLimit`, `Chat:UserDailyLimit`.

**What the assistant can do**: one read-only tool, `searchProducts`. It takes the `listProducts` filters and sort ([products.md](products.md#operation-listproducts-get-apiproducts)), with brand and category given by name, and returns at most 10 products.
- It sees active products only, for every caller, Admins included.
- Per product, the model gets: id, name, brand, category, specs, `price`, `finalPrice`, `discountPercent`, whether it is in stock, rating, and the first 300 characters of the description. It never gets the exact stock count, sale dates, review texts, or any user or order data.
- Filters that `listProducts` would refuse give the model an error message, so it can search again. The caller never gets a 400 for them.
- At most 3 calls to Gemini per message. The last one must produce the answer.

**Facts come from the database**: the model returns its text plus the ids of the products it recommends. The server keeps only ids that `searchProducts` returned for this message, then reads those products again. The product cards (`products`) are therefore always real and current. The text is written by the model and can be wrong; the client says so.

**Privacy**: free-tier content is used by Google to improve its products and may be read by human reviewers ([terms](https://aistudio.google.com/docs/terms)). So:
- The server never sends the caller's id, name, email, IP address or token to Gemini.
- Email addresses and Vietnamese phone numbers (`0` or `+84` followed by 9 digits, with or without spaces, dots or dashes) in any message are replaced with `[removed]` before it is sent. This is best effort: names and addresses are not detected.
- Message texts are not written to the logs.

**Configuration**: `Gemini__ApiKey` and `Gemini__Model` in `backend/.env`. The default model is `gemini-3.6-flash`. Without a key the app still starts, and this endpoint returns 503. The key is never logged and never reaches the frontend.

**Client requirements**
- Before the first message, show: "Answers come from AI and can be wrong. Messages are processed by Google and may be read by reviewers, so don't share personal information. For ages 18 and over."
- After that text, show: "We record the filters used and the laptops suggested, never your messages or who you are."
- When the visitor opens a suggested product, or adds it to the cart from its card, call `recordChatClick` in the background. A failure is ignored: it never delays or blocks the visitor. Skip the call when `answerId` is `null`.
- Show `reply` as plain text, never as HTML. Show `products` with the shared product card.

### What is recorded

So the shop can learn what visitors look for, each **answered** message (200) adds one `ChatAnswer`, one `ChatSearch` per search the model ran, and one `ChatSuggestion` per product in the reply.

| Table | Columns |
|-------|---------|
| `ChatAnswers` | `Id` (random UUID), `CreatedAt` (UTC) |
| `ChatSearches` | `Id`, `AnswerId`, `Brands`, `Categories`, `Cpu`, `Gpus`, `RamGb`, `StorageGb`, `MinPrice`, `MaxPrice`, `OnSale`, `HasText`, `ResultCount` |
| `ChatSuggestions` | `AnswerId` + `ProductId` (primary key), `Position` (1 to 5), `ClickedAt` (UTC, null until opened) |

- **Never recorded**: the visitor's messages, the reply, the search words (`q`), and anything about the visitor (account, IP address, role, guest or not). Two answers from one visitor cannot be linked.
- `HasText` only says that the search also had words in `q`, so a reader knows the other filters are not the whole search.
- `Brands`, `Categories`, `Cpu` and `Gpus` are kept as the model wrote them, **also when the shop does not sell them**: a search for a brand we lack is what the shop wants to know. The model could copy a visitor's words there, so each value is trimmed, cut to 50 characters, and passes the same email and phone removal as messages. At most 10 values per list are kept.
- `ResultCount` is how many products matched in total, not only the 10 the model saw. 0 means the shop had nothing.
- A search that `listProducts` refuses (for example `minPrice` above `maxPrice`) is not recorded.
- **Admins are not recorded**, so trying the assistant out does not change the numbers.
- Recording never costs the visitor an answer: if it fails, the error is logged without any filter values, nothing is stored, and the reply is sent with `answerId` = `null`.

## Schemas

```yaml
ChatMessageDto:
  type: object
  required: [role, content]
  properties:
    role:    { type: string, enum: [user, assistant] }
    content: { type: string, minLength: 1, description: "Trimmed. user: at most 500 characters. assistant: at most 4000" }

ChatRequest:
  type: object
  required: [messages]
  properties:
    messages: { type: array, minItems: 1, maxItems: 10, items: { $ref: ChatMessageDto }, description: "Oldest first. The last one must have role user" }

ChatReplyDto:
  type: object
  required: [reply, products, answerId]
  properties:
    reply:    { type: string, minLength: 1, maxLength: 4000, description: "Plain text, in the language of the last message. Longer model text is cut" }
    products: { type: array, maxItems: 5, items: { $ref: ProductSummaryDto }, description: "In recommended order, no duplicates. Empty when nothing is recommended" }
    answerId: { type: [string, "null"], format: uuid, description: "For recordChatClick. null when the answer was not recorded" }
```

`ProductSummaryDto` is the shape in [products.md](products.md#schemas).

---

## Operation: `sendChatMessage` (POST /api/chat)

Answers the last message, using the earlier ones as context. Writes only what is listed under [What is recorded](#what-is-recorded).

**Security:** `Public`

**Request**

```yaml
requestBody:
  required: true
  content:
    application/json:
      schema: { $ref: ChatRequest }
      example:
        messages:
          - { role: user, content: "Laptop chơi game dưới 30 triệu?" }
```

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 200 | answered, also when no product fits or the model refuses | `ChatReplyDto` | |
| 400 | body fails validation | ProblemDetails + `errors.messages` | |
| 429 | the caller's daily limit is used up | ProblemDetails, `title` = "You have reached today's chat limit." | `Retry-After`: seconds until the count restarts |
| 503 | no API key, Gemini's free quota is used up, Gemini fails, or no answer within 30 seconds | ProblemDetails, `title` = "The assistant is unavailable right now." | |

**Business rules**
- Order of checks: validation, then the daily limit, then Gemini. A 400 does not count and does not call Gemini.
- Every message problem is reported under the one key `errors.messages`.
- An empty or safety-blocked answer from Gemini returns 200 with `reply` = "I can't help with that. Ask me about laptops in our shop." and no products.
- Gemini errors are logged on the server without the message text. Their details are never sent to the client.
- The assistant is told to talk only about this shop's laptops, and not to promise discounts, delivery dates or warranty terms. That is an instruction to the model, not a guarantee, so it is not tested.
- `assistant` messages come from the client and could be forged. That is harmless, because the assistant can only read public product data.

**Acceptance criteria**

Tests replace the Gemini client with a scripted fake. They never use the network or a real key.

| ID | Given | When | Then |
|----|-------|------|------|
| CHAT-SEND-01 | the model searches, finds P1 and P2, then recommends P2, P1 | POST one message, no token | 200, `reply` = the model's text, `products` = P2, P1, each matching `ProductSummaryDto` |
| CHAT-SEND-02 | the model answers without searching | POST | 200, `products` = `[]` |
| CHAT-SEND-03 | the model searches with a brand name, a maximum price and `discount_desc` | POST | the tool result given to the model has only matching products, in that order |
| CHAT-SEND-04 | an active and an inactive product, the model searches with no filter | POST as guest, then as Admin | the tool result holds only the active one, both times |
| CHAT-SEND-05 | P1 costs 2000 with an active sale at 900 | the model searches | the tool result has `finalPrice` = 900 and no stock count or sale dates; `products` has P1 with `finalPrice` = 900 |
| CHAT-SEND-06 | the search returned P1 only | the model recommends P1, P1, an unknown id and P2 (which exists) | `products` = P1 only |
| CHAT-SEND-07 | 12 matching products | the model searches, then recommends 6 of them | the tool result has 10 products; `products` has the first 5 recommended |
| CHAT-SEND-08 | a 3-message conversation | POST | the model receives all 3, in order, with their roles |
| CHAT-SEND-09 | a logged-in user | POST "Email an@example.com, call 0912 345 678, budget 30000000" | the model receives "Email [removed], call [removed], budget 30000000", and nothing it receives has the user's id, email or name |
| CHAT-SEND-10 | — | POST, one request each: no messages; 11 messages; blank content; 501 characters from `user`; last message from `assistant`; role `system` | 400 each time, `errors.messages` present, the model is never called |
| CHAT-SEND-11 | guest limit 2 | a guest POSTs an invalid body, then 3 valid ones | 400, 200, 200, then 429 with the title above and `Retry-After` > 0; the model was called for 2 messages |
| CHAT-SEND-12 | guest limit 1, user limit 2 | a guest uses up the limit; users A and B then POST twice each from the same IP | 200 for all four; A's third is 429 |
| CHAT-SEND-13 | — | POST with an invalid token | 200, counted as a guest |
| CHAT-SEND-14 | the model client reports quota used up, then an error, then a timeout | POST each time | 503 each time with the title above and no provider details in the body |
| CHAT-SEND-15 | no API key configured | POST | 503, same `title` |
| CHAT-SEND-16 | the model returns no text | POST | 200 with the fixed reply above, `products` = `[]` |
| CHAT-SEND-17 | the model asks for a search on every call | POST | at most 3 model calls, then the answer or the fixed reply |
| CHAT-SEND-18 | the model returns 5000 characters | POST | 200, `reply` has 4000 characters |
| CHAT-SEND-19 | the model searches with `minPrice` above `maxPrice`, then with no filter, then recommends P1 | POST | 200 with P1; the first tool result has an error and no products |
| CHAT-SEND-20 | a guest; the model searches with brand "ASUS", RAM 16 and a maximum price of 30000000 (12 matches), then recommends P2, P1 | POST | `answerId` is a UUID; one answer with that id and `CreatedAt` ≈ now; one search with those filters, `HasText` = false and `ResultCount` = 12; suggestions P2 at position 1 and P1 at 2, both with `ClickedAt` = null |
| CHAT-SEND-21 | the model searches for brand "Razer", which the shop does not have, then for no brand, then answers | POST | two searches in that order: "Razer" with `ResultCount` = 0, then one with all products |
| CHAT-SEND-22 | a logged-in customer writes "Tôi là Lan, tìm máy học tập"; the model searches with `q` "học tập Lan" and `gpu` "RTX 4060 an@example.com" | POST | the search has `HasText` = true and GPU "RTX 4060 [removed]"; no column of the three tables holds the message, the reply, the search words or the user id |
| CHAT-SEND-23 | the model answers without searching; then returns no text | POST each | `answerId` set both times, each an answer without searches or suggestions |
| CHAT-SEND-24 | the model searches with `minPrice` above `maxPrice`, then with no filter | POST | only the second search is recorded |
| CHAT-SEND-25 | an Admin token | POST | 200 with products, `answerId` = `null`, all three tables empty |
| CHAT-SEND-26 | — | POST an invalid body; POST while the model fails; POST over the daily limit | 400, 503, 429; all three tables empty |
| CHAT-SEND-27 | writing to the chat tables fails | POST | 200 with the reply and products, `answerId` = `null` |
| CHAT-SEND-28 | the model searches with a 60-character GPU name and 12 brands | POST | the GPU is cut to 50 characters and the first 10 brands are kept |

---

## Operation: `recordChatClick` (PUT /api/chat/answers/{answerId}/products/{productId}/click)

Sets `ClickedAt` on one suggestion. No request or response body.

**Security:** `Public`. The random `answerId` is known only to the visitor who got the answer. It gives access to nothing: no operation returns recorded data.

**Request**

```yaml
parameters:
  - { name: answerId,  in: path, required: true, schema: { type: string, format: uuid } }
  - { name: productId, in: path, required: true, schema: { type: integer } }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 204 | recorded, now or earlier | — |
| 404 | no such answer, or that answer did not suggest this product | ProblemDetails |

**Business rules**
- Only the first click counts. Repeating it succeeds and keeps the first time.
- It counts as a click even if the product was hidden meanwhile.
- It does not use up the daily limit. Nobody can add more clicks than the products they were suggested.

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| CHAT-CLICK-01 | an answer that suggested P1 and P2 | PUT for P2 with no token | 204; P2 has `ClickedAt` ≈ now, P1 still null |
| CHAT-CLICK-02 | P2 already clicked | PUT for P2 again | 204, `ClickedAt` unchanged |
| CHAT-CLICK-03 | an answer that suggested only P1; P2 exists | PUT for P2; PUT for P1 with an unknown UUID; PUT with `abc` as `answerId` | 404 each time, no click recorded |
| CHAT-CLICK-04 | an answer that suggested P1, then P1 is hidden | PUT for P1 | 204 |

---

## Open questions

None. Decided on 2026-12-26 for the recording:
- Brand, category, CPU and GPU are kept as the model wrote them, cleaned as described. Keeping only values the shop knows would be stricter on privacy, but would hide the demand for products it lacks, which is the main use of this data.
- Admins are left out. To add data for a demo, chat as a guest or a customer.
- Nothing is deleted automatically, because nothing in it points to a person. Decide again before a real launch.

Decided on 2026-12-25 for this course project demo:
- Limits stay at 10 per guest and 30 per user. All visitors share one free Gemini quota, shown per project in [AI Studio](https://aistudio.google.com/rate-limit), so lower them if it runs out.
- Google's terms forbid the API in a site "directed towards or is likely to be accessed by individuals under the age of 18". The demo shows the 18+ notice. Decide again before a real public launch.
- The terms allow only paid services for users in the EEA, Switzerland and the UK. Requests are not blocked by country.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-25 | Initial contract, `Approved` | the `test(chat)` commit |
| 2026-12-26 | Record searches, suggestions and clicks: `answerId`, `recordChatClick`, CHAT-SEND-20 to 28, CHAT-CLICK-01 to 04. `Approved` | the `test(chat)` commit of that day |

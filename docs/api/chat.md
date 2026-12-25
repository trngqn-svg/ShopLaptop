# Chat API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-25 |
| **Domain rules used** | [domain-model.md](../domain-model.md#business-rules) rules 6, 7, 10 |

## Summary

A shopping assistant. A visitor describes what they need, and the assistant suggests laptops this shop sells. The language model is Google Gemini on the **free tier**, called by the backend only.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `sendChatMessage` | `POST /api/chat` | Public | Answer the last message of a conversation |

Out of scope for this version: saved history, questions about orders, ordering or changing the cart through chat, streaming, image or file input, web search.

## Shared behaviour

**Stateless**: the server stores no conversation. The client keeps it in memory and sends the recent messages each time. Reloading the page starts a new chat.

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
- Show `reply` as plain text, never as HTML. Show `products` with the shared product card.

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
  required: [reply, products]
  properties:
    reply:    { type: string, minLength: 1, maxLength: 4000, description: "Plain text, in the language of the last message. Longer model text is cut" }
    products: { type: array, maxItems: 5, items: { $ref: ProductSummaryDto }, description: "In recommended order, no duplicates. Empty when nothing is recommended" }
```

`ProductSummaryDto` is the shape in [products.md](products.md#schemas).

---

## Operation: `sendChatMessage` (POST /api/chat)

Answers the last message, using the earlier ones as context. Writes nothing to the database.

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

---

## Open questions

None. Decided on 2026-12-25 for this course project demo:
- Limits stay at 10 per guest and 30 per user. All visitors share one free Gemini quota, shown per project in [AI Studio](https://aistudio.google.com/rate-limit), so lower them if it runs out.
- Google's terms forbid the API in a site "directed towards or is likely to be accessed by individuals under the age of 18". The demo shows the 18+ notice. Decide again before a real public launch.
- The terms allow only paid services for users in the EEA, Switzerland and the UK. Requests are not blocked by country.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-25 | Initial contract, `Approved` | the `test(chat)` commit |

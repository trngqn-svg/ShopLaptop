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
- At most 3 answered calls to Gemini per message. The last one must produce the answer. Failed calls come on top, at most 2 ([when Gemini fails](#when-gemini-fails)).

### When Gemini fails

The visitor should still get laptops when Gemini is busy or its free quota is used up. Each step is tried only when the one before failed:

1. **The same model once more**, after 1 second, when the failure is temporary: Gemini answered 500, 502, 503 or 504, or could not be reached. At most once per message.
2. **The second model**, `Gemini__FallbackModel`, after any other failure or when step 1 failed too. It continues the same conversation, keeps the searches already done, and is used for the rest of this message. The next message starts with the main model again.
   - Used-up quota (429) goes here at once: waiting a second does not help. Google counts the free quota per project **and per model**, so the second model has its own ([rate limits](https://aistudio.google.com/docs/rate-limits)). More keys in one project would not add any.
   - A call to the main model that takes longer than 12 seconds counts as failed, so there is time left for this step. It is not repeated.
   - An empty setting skips this step.
3. **A basic answer without AI**, when both models failed, there is no API key, or the 30 seconds are over: a normal product search with what the server recognises in the visitor's last message.
4. **503**, when it recognises nothing. A list of random laptops would not be an answer.

The app never switches to a paid quota by itself. Each step is logged with its reason, without message texts.

**Basic answer**

It reads the last message only, ignoring upper and lower case, and recognises:

| What | How it is written | Filter |
|------|-------------------|--------|
| Brand, category | a name the shop has, as a whole word | brand, category |
| Use | "game" → Gaming; "văn phòng", "mỏng nhẹ", "office" → Ultrabook, when the shop has that category | category |
| Price | a number followed by "triệu", "tr", "m" or "million", or a full amount from 1000000 such as 30.000.000 | maximum price. After "trên", "từ", "over", "above" or "from": minimum price. Two amounts, such as "20-30 triệu": both |
| Memory | a number followed by "GB": 8, 16, 32, 64 are RAM; 256, 512 are storage; "1TB", "2TB" are storage | RAM, storage |
| Graphics card | "RTX" or "GTX" with 4 digits | GPU |

- All filters combine with AND, several values of one kind with OR, as in `listProducts`. "Not" is not understood: "không thích Dell" finds Dell. The client therefore says that no AI was used.
- Up to 5 active products, highest final price first when there is a maximum price, otherwise newest first.
- `isBasic` = true. `reply` is fixed: "Our AI assistant is busy, so here are laptops that match the words in your message.", or without a match "Our AI assistant is busy, and no laptop matches the words in your message. Try a higher budget or fewer details."
- It counts towards the daily limit. It is **not recorded** (`answerId` = `null`): the AI Insights numbers describe what the assistant understood, not a word list.

**Facts come from the database**: the model returns its text plus the ids of the products it recommends. The server keeps only ids that `searchProducts` returned for this message, then reads those products again. The product cards (`products`) are therefore always real and current. The text is written by the model and can be wrong; the client says so.

**Privacy**: free-tier content is used by Google to improve its products and may be read by human reviewers ([terms](https://aistudio.google.com/docs/terms)). So:
- The server never sends the caller's id, name, email, IP address or token to Gemini.
- Email addresses and Vietnamese phone numbers (`0` or `+84` followed by 9 digits, with or without spaces, dots or dashes) in any message are replaced with `[removed]` before it is sent. This is best effort: names and addresses are not detected.
- Message texts are not written to the logs.

**Configuration**: `Gemini__ApiKey`, `Gemini__Model` and `Gemini__FallbackModel` in `backend/.env`. The default model is `gemini-3.6-flash`, the default second model is `gemini-3.5-flash-lite`. Use two different models. Without a key the app still starts, and this endpoint gives basic answers only. The key is never logged and never reaches the frontend.

**Client requirements**
- Before the first message, show: "AI answers can be wrong. Google processes your messages and reviewers may read them, so don't share personal information. For ages 18 and over."
- Below that text, behind "What we record": "We record the filters used and the laptops suggested, never your messages or who you are. This conversation stays in this browser tab until you start a new one, log out or close the tab."
- The conversation may be kept in `sessionStorage`. It is removed on logout, and never shown to another user.
- When the visitor opens a suggested product, or adds it to the cart from its card, call `recordChatClick` in the background. A failure is ignored: it never delays or blocks the visitor. Skip the call when `answerId` is `null`.
- Mark an answer with `isBasic` = true as "Automatic answer, no AI used".
- Show `reply` as text, never as HTML. Simple Markdown (bold, italic, code, lists) is formatted; links and images are not. Show `products` as cards, with only the data of the response.

### What is recorded

So the shop can learn what visitors look for, each message **answered by the assistant** (200, `isBasic` = false) adds one `ChatAnswer`, one `ChatSearch` per search the model ran, and one `ChatSuggestion` per product in the reply.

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
  required: [reply, products, answerId, isBasic]
  properties:
    reply:    { type: string, minLength: 1, maxLength: 4000, description: "Plain text, in the language of the last message. Longer model text is cut" }
    products: { type: array, maxItems: 5, items: { $ref: ProductSummaryDto }, description: "In recommended order, no duplicates. Empty when nothing is recommended" }
    answerId: { type: [string, "null"], format: uuid, description: "For recordChatClick. null when the answer was not recorded" }
    isBasic:  { type: boolean, description: "true = a basic answer without AI" }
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
| 200 | answered, also when no product fits, the model refuses, or by a [basic answer](#when-gemini-fails) | `ChatReplyDto` | |
| 400 | body fails validation | ProblemDetails + `errors.messages` | |
| 429 | the caller's daily limit is used up | ProblemDetails, `title` = "You have reached today's chat limit." | `Retry-After`: seconds until the count restarts |
| 503 | no answer from either model within 30 seconds or no API key, **and** the message has nothing a basic answer recognises | ProblemDetails, `title` = "The assistant is unavailable right now." | |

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
| CHAT-SEND-14 | the model client reports quota used up, then an error, then a timeout | POST a message with nothing to recognise each time | 503 each time with the title above and no provider details in the body |
| CHAT-SEND-15 | no API key configured | POST a message with nothing to recognise | 503, same `title` |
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
| CHAT-SEND-26 | — | POST an invalid body; POST a message with nothing to recognise while the model fails; POST over the daily limit | 400, 503, 429; all three tables empty |
| CHAT-SEND-27 | writing to the chat tables fails | POST | 200 with the reply and products, `answerId` = `null` |
| CHAT-SEND-28 | the model searches with a 60-character GPU name and 12 brands | POST | the GPU is cut to 50 characters and the first 10 brands are kept |

**Acceptance criteria: when Gemini fails**

CHAT-FALL-01 to 06 and 14 run the real Gemini client against canned HTTP responses, with models "main" and "second" and no real waiting. The others use the scripted fake.

| ID | Given | When | Then |
|----|-------|------|------|
| CHAT-FALL-01 | main answers 503, then normally | POST | 200, the AI's text, `isBasic` = false; main was called twice, second never |
| CHAT-FALL-02 | main answers 503 twice; second answers | POST | 200, `isBasic` = false, `answerId` set; second was called once |
| CHAT-FALL-03 | main answers 429; then 404; second answers | POST each | 200 both times; main was called once per message |
| CHAT-FALL-04 | main asks for a search, then answers 429; second answers and recommends P1 from that search | POST, then POST again | 200 with P1; second received the search and its results; one recorded search; the next message calls main first |
| CHAT-FALL-05 | main answers 503, then asks for a search, then 503 | POST | second is called next: only one retry per message |
| CHAT-FALL-06 | main answers 429 and there is no second model; then both answer 429 | POST "laptop Asus" each time | 200 each time, `isBasic` = true |
| CHAT-FALL-07 | the model fails; an Asus gaming laptop at 28 million and one at 35 million, a Dell at 20 million | POST "Laptop ASUS chơi game dưới 30 triệu" | 200, `isBasic` = true, `answerId` = `null`, the first fixed text, `products` = the Asus at 28 million; the three chat tables empty |
| CHAT-FALL-08 | the model fails; laptops at 15, 25 and 35 million | POST "dưới 30 triệu"; "trên 20tr"; "20-30 triệu"; "over 30.000.000"; "30m" | 25, 15; 35, 25; 25; 35; 25, 15, in that order (newest first is 35, 25, 15) |
| CHAT-FALL-09 | the model fails; laptops with 16 GB + 512 GB + RTX 4060, and 32 GB + 1 TB + RTX 4070 | POST "RAM 16GB"; "ssd 1TB"; "rtx4070"; "16GB hoặc 32GB" | the first; the second; the second; both |
| CHAT-FALL-10 | the model fails; 6 active Asus laptops and one hidden | POST "asus" | 5 products, none hidden |
| CHAT-FALL-11 | the model fails | POST "Asus dưới 5 triệu" (no match) | 200, `isBasic` = true, the second fixed text, `products` = `[]` |
| CHAT-FALL-12 | the model fails | POST "Dellicious"; "call 0912 345 678"; a first message "Asus" followed by an answer and "còn gì nữa không?" | 503 each time |
| CHAT-FALL-13 | guest limit 1, the model fails | a guest POSTs "asus" twice | 200, then 429 |
| CHAT-FALL-14 | main does not answer in time; second answers | POST | 200, `isBasic` = false; main was called once |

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

None. Decided on 2026-12-26 for [when Gemini fails](#when-gemini-fails):

1. **A second free model** takes over. It has its own free quota and still understands the visitor. Its limits are in [AI Studio](https://aistudio.google.com/rate-limit); this contract does not know them.
2. **When both are used up, a basic answer without AI**, instead of leaving the visitor with a 503.
3. **Basic answers are left out of AI Insights.** Otherwise a wrong word match would look like demand.

Decided on 2026-12-26 for the recording:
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
| 2026-12-26 | When Gemini fails: retry, second model, basic answer (`isBasic`), CHAT-FALL-01 to 14; CHAT-SEND-14, 15, 26 say which message they send. `Approved` | the `test(chat)` fallback commit |
| 2026-12-26 | Client requirements only: shorter notice, conversation kept in the tab, simple Markdown. The API is unchanged | — |

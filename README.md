# BrewFlow

AI voice ordering for a coffee shop. Portfolio-piece demo.

A customer taps a kiosk-style screen, speaks an order naturally, and a GPT-5 agent
with tool use validates against a real menu, places a ticket on a live barista
queue, and updates a real-time owner dashboard.

## Run the demo

1. Copy `.env.example` to `.env.local` and fill in your OpenAI, Deepgram, and
   Supabase credentials (URL, anon key, service role key, and direct Postgres URL).
2. Apply the schema migrations:
   ```bash
   pnpm install
   pnpm migrate
   ```
3. Seed the menu:
   ```bash
   pnpm seed
   ```
4. Start the custom server (Next.js + WebSocket on the same port):
   ```bash
   pnpm dev
   ```
5. Open three browser windows:
   - http://localhost:3000/order — customer kiosk
   - http://localhost:3000/barista — live ticket queue
   - http://localhost:3000/dashboard — owner stats + payment-fail toggle

   Click **Tap to order** on `/order`, grant mic permission, and start speaking.

## Demo script (≈90 s)

1. *"Two large oat lattes — actually make the second one decaf with an extra
   shot — and a chocolate croissant."*
2. *"Anything gluten-free?"* — agent searches and swaps the croissant.
3. *"My friend's allergic to nuts. Is the oat latte safe?"* — agent cross-checks
   allergens.
4. Flip **Force payment fail** ON in `/dashboard`, then *"That's it."* Agent
   reads back, calls `confirm_order`, payment fails, agent escalates. `/barista`
   lights up red.
5. Flip toggle off, reconfirm — new ticket appears, dashboard tiles tick up.

## Architecture

```
Browser /order  ──WebSocket──▶  Next.js custom server (server.ts)
                                  ├─ Deepgram Nova-3 STT (stream)
                                  ├─ OpenAI GPT-5 (stream + tools)
                                  └─ Deepgram Aura-2 TTS (stream)
                                        │
                                        ▼
                                Supabase Postgres
                                        │
                                        ▼ Realtime
                          ┌─────────────┴─────────────┐
                          ▼                           ▼
                    /barista UI                /dashboard UI
```

Full design and rationale: `docs/plans/2026-05-10-brewflow-design.md`.
Step-by-step implementation log: `docs/plans/2026-05-10-brewflow-implementation.md`.

## Key invariants

- The LLM never invents prices — `add_item` returns authoritative `line_total_cents`.
- The LLM cannot confirm an order without a successful `confirm_order` tool result.
- Two consecutive `add_item` failures on the same item force-call `escalate('low_confidence')`.
- All dashboard numbers are computed from real `orders` + `order_items` rows.

## Stack

Next.js 15 (App Router) · custom `server.ts` with `ws` · OpenAI GPT-5 ·
Deepgram Nova-3 STT + Aura-2 TTS · Supabase Postgres + Realtime · pnpm.

## Tests

```bash
pnpm test
```

## Scope

Portfolio piece, not production. Three screens, one seeded café, no auth, no
real payments, local-only. Non-goals are listed in the design doc.

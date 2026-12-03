# AI picks in the copilot (2 Dec 2026)

Part of WD Live step 4 (repos `empoweredspark/wd-live` and `neiszner.app`).

## What it does

- While a call is going, the live copilot (on wireddiff.ca) suggests **up to 3 pages from Josh's page library** that would help right now, each with a short reason ("they asked what it costs" → Prices).
- Josh's **Stream Deck** gets them (Dial 4's strip and the AI-picks keys); one press opens the page in his Show window for the client.
- **The copilot panel lists them** under "ON YOUR DECK · AI PICKS", with the reason, so Josh knows why they came up. The list is read-only: picking happens on the deck.

## Where

- `lib/Copilot.tsx`: `Live.picks` (from `/api/brief`, already proxied to the site) and the `wd-cp-picks` list after the "ask" line.
- `styles/wd.css`: `.wd-cp-picks` (violet, the AI-picks colour on the deck).

Only Josh sees the copilot. Nothing here is shown to the client.

# Josh's read and the rough quote in the copilot (3 Dec 2026)

Part of WD Live step 5a, "auto-prep" (neiszner.app `site/src/lib/call-prep.ts`, docs/call-now.md section 7).

When a call is booked or scheduled, www.wireddiff.ca prepares it by itself. The copilot now shows two more panels, between the brief and the live previews:

- **YOUR READ:** what Josh is thinking going in: first impression, the vibe, what their logo says, what's broken, what we'd fix, what to bring up.
- **ROUGH QUOTE:** one row per item and the total (one-time, plus monthly for a care plan). It says "Starting at" when a package is a "from" price, and shows the launch-sale end date while the sale is on. Hover a row to see why it's there. Every price comes from Wired Different's own price tables; the AI only picks the items.

While it's being written, the copilot says "Writing your read and a rough quote…". Only Josh sees the copilot. Nothing here goes to the client.

Code: `lib/Copilot.tsx` (`ReadPanel`, `QuotePanel`; `read`, `quote`, `prep_status` from `/api/brief`), `styles/wd.css` (`.wd-cp-read`, `.wd-cp-quote`).

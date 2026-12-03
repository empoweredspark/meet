# The live quote in the copilot (3 Dec 2026)

Part of WD Live step 5b (neiszner.app `/api/call-quote`, docs/call-now.md section 8).

When the client changes the scope ("we don't need a store", "can people book online?"), the live coach suggests a change to the quote. It shows at the top of the ROUGH QUOTE panel, in a blue box: "THEY JUST SAID · CHANGE THE QUOTE?", with what it does to the total and why.

- **Accept** puts it in the quote. The site looks the price up.
- **✕** says no.
- **Undo last change** puts back the quote from before the last thing Josh accepted.

The same changes show on the Stream Deck (Dial 3's strip), so Josh can answer from either. The client only ever sees what he accepted, and only on the Quote scene.

After the call the recap card shows **QUOTE FROM THE CALL**. Save to CRM keeps it in the CRM note; Josh sends the real quote himself.

Code: `lib/Copilot.tsx` (`QuotePanel`), `app/api/quote/route.ts` (host only, passes to www.wireddiff.ca with `CALL_KEY`), `lib/AfterCall.tsx` (recap card), `styles/wd.css` (`.wd-cp-sugg`, `.wd-cp-undo`).

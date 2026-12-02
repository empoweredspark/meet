# After the call

![After the call](../screenshots/after-call-saved.png)

**What:** when Josh hangs up a real call (not a practice call), his end screen shows an **"After the call"** card. www.wireddiff.ca writes the recap: Claude reads the brief, the whole transcript and their booking (neiszner.app `site/src/lib/call-recap.ts`). It takes about 30 seconds, and the card shows "Writing the recap…" until it's ready. Josh checks it, then taps one of the buttons.

The card shows:

- **Summary** and the lists: needs, pain points, budget hints, objections, what Josh promised.
- **Their details:** name, business, email, phone, website, role, address.
  - Each says where it came from: their booking, heard on the call, their site, or the join form.
  - Anything not from the booking form is **outlined in yellow to check**.
  - Correcting an email, phone, website or business name re-checks the match.
- **Match:**
  - "MATCHES #12 CANDLE CO ↗" (links to the lead), or "NEW LEAD".
  - A similar-name match asks "Maybe #12 …? Same business / New lead".
  - A lead marked not interested shows a warning instead.
- **Stage, follow-up date and next step,** pre-filled and editable.
- **Buttons:**
  - **Save to CRM:** becomes "Saved to #12 ↗", then _Save changes_.
  - **Set up their portal:** "Portal ready: open it. **No invite was sent**".
  - **Not a fit**
  - **Dismiss**

**Nothing is emailed, texted or sent to them** from any of this.

The same card sits at the top of HQ Today in the Wired Different app, until it's handled.

**Routes** (host only, by Josh's host cookie; they pass through to wireddiff.ca with `CALL_KEY`):

| Route                                            | Does                                                                        |
| ------------------------------------------------ | --------------------------------------------------------------------------- |
| `POST /api/recap { room }`                       | Asks for the recap.                                                         |
| `GET /api/recap?room=`                           | Reads the recap. The card checks every 4 seconds for up to about 3 minutes. |
| `POST /api/recap/match { contact }`              | Re-checks the match after a correction.                                     |
| `POST /api/recap/action { room, action, edits }` | save / portal / not_fit / dismiss                                           |

**Files:**

- `lib/AfterCall.tsx`
- `app/api/recap/route.ts`, `app/api/recap/action/route.ts`, `app/api/recap/match/route.ts`
- `.wd-after*` styles in `styles/wd.css`
- The end screen in `app/rooms/[roomName]/PageClientImpl.tsx`

Practice calls keep "How did I do?" and never show this card.

**Needs:** neiszner.app PRs "After the call" 1–3 merged and deployed. No new env vars: it uses `CALL_KEY` and `SITE_URL`.

**Checked:**

- `tsc` and `next lint` pass (one warning, which was already there in `usePerfomanceOptimiser.ts`).
- Prettier.
- Screenshots at 1280 and 390 wide, against a stand-in for wireddiff.ca, with no page errors:
  - the card
  - the yellow check fields
  - after Save + Set up their portal

# Wired Different Calls — call.wireddiff.ca

Browser video calls with Josh. No downloads, no accounts: tap the link, say hi.
Fork of LiveKit's open source Meet app, in the Wired Different 2027 look (near-black, hot pink #ff249b, engraved ring, Barlow Condensed headlines, square edges, never orange; docs/changes/rebrand-2027.md). Clients never see LiveKit's name.

## How Josh uses it

1. Go to **call.wireddiff.ca**, type who the call is with (e.g. "Acme Co"), hit **Make my call link**.
2. You get a link like `call.wireddiff.ca/josh-x-acme-co-7k2p` and a password for that call. **COPY BOTH**, text/email it to them. Booked calls are listed there too, each with **COPY INVITE**.
3. **Jump in.** They open the link, type the password and their name, and land in the waiting room. Tap **LET IN**.
4. Show things with the buttons under the call: their site's pages, your work, be right back, the quote. Same buttons on your phone at **call.wireddiff.ca/remote**. See `docs/changes/call-studio.md`.
5. When someone leaves they get a "Thanks for the chat" screen with Rejoin and a link to wireddiff.ca.

Links: `/<room>` (short, branded) and `/rooms/<room>` (original) open the same room.
The link alone gets nobody in: every call has its own password and a waiting room. See `docs/changes/call-lock.md`.

## Copilot (Josh only) and call briefs

When someone joins a call they're asked for their website (and business, optional). The moment they hit Join, www.wireddiff.ca scans the site (Google PageSpeed + a read of the page) and Claude writes Josh a cheat sheet. It also happens for "Call me within the hour" requests from wireddiff.ca/book.

Josh sees it in the **COPILOT** panel on the right of the call (a bottom sheet on phones): their score, a headline, an opener line, **what to fix + exactly what to say**, questions to ask (tap to tick off), the next step to offer, and heads-ups. There's also a box to scan any website on the spot. The other person never sees any of it.

**Turn on host mode once per browser:** sign in at `call.wireddiff.ca/host` with your host password (in Josh's password manager; `HOST_PASS` in Vercel). It lasts a year. The same page signs you out. In host mode the join screen fills in "Josh" and skips the password and website questions.

How it's wired: guest's browser → `/api/brief` here → `www.wireddiff.ca/api/call-brief` (with the shared `CALL_KEY`) → Supabase `call_briefs` (project plzoeklatdmybaaajrds; only functions that check the key can touch it). Code for the scan + Claude prompt: `site/src/lib/call-brief.ts` in empoweredspark/neiszner.app. Write-up: `docs/call-now.md` there.

**Live prompts:** everyone's own browser turns what they say into text (built-in speech recognition: Chrome, Edge, Safari incl. iPhone; Firefox can't) and sends each sentence to `/api/live`. Guests see a "Live notes are on" line on the join screen; no audio or video is recorded. Every ~15-40 s of new talk Claude (Haiku) writes Josh's next move at the top of the copilot: **what to say, what to ask, what they just revealed**, a flag (buying signal / concern / off track / wrap up) and a one-tap preview idea. "What's been said" shows the running transcript.

**Live previews:** in the copilot, type an idea (or tap the live prompt's idea) and hit **MAKE**. In ~20-40 s Claude designs a one-page mock-up homepage for their business with the fixes applied. Tap the thumbnail to see it big, **OPEN TO SHARE** to put it in its own tab (screen share that tab), or **COPY LINK** to paste `call.wireddiff.ca/preview/<id>` in the call chat. Previews are HTML + CSS only: scripts are stripped and `/preview/<id>` is served with a no-scripts Content-Security-Policy.

Code: `lib/useLiveNotes.ts`, `lib/Copilot.tsx`, `app/api/live`, `app/api/preview`, `app/preview/[id]`. The AI side lives on wireddiff.ca (`site/src/lib/call-live.ts`).

## Practice calls (Josh only)

**PRACTICE CALL** (home page, call bar, end screen) puts an AI pretend-client into a fresh room so Josh can rehearse. Pick one of 5 small-business owners and easy, normal or tough, plus optionally a real website. The copilot reacts like a real call. After hanging up, **How did I do?** scores it. The agent lives in `empoweredspark/wd-agent` (LiveKit Cloud); details are in `docs/changes/practice-calls.md`. Code: `lib/Practice.tsx`, `lib/Review.tsx`, `lib/personas.ts`, `app/api/practice`, `app/api/agent-live`, `app/api/review`.

## After the call (Josh only)

After a real call, Josh's end screen shows a recap card that wireddiff.ca writes from the call: details to check (yellow), needs, objections, stage and next step, and whether it matches a CRM lead. **Save to CRM**, **Set up their portal** (never sends an invite), **Not a fit** or **Dismiss**. See `docs/changes/after-the-call.md`.

**Device detection:** each person's browser tells LiveKit whether they're on a phone, tablet or computer, and which way it's turned (participant attributes `device` and `orientation`, kept up to date as they rotate). The call page lays itself out for a phone held upright. No button for the client. See `docs/changes/device-detection.md`. Code: `lib/useDeviceInfo.ts`.

**AI picks:** Josh's copilot lists up to 3 pages from his library that the live copilot thinks would help right now, with why. They're on his Stream Deck too. See `docs/changes/ai-picks.md`. Code: `lib/Copilot.tsx`.

**Scheduled calls:** when Josh schedules a call himself (control centre or the WD app's HQ), his notes show in the copilot under the client's name. See `docs/changes/scheduled-call-notes.md`.

**Josh's read and the rough quote:** once the site has prepared the call, the copilot shows YOUR READ (first impression, what's broken, what to bring up) and ROUGH QUOTE (real prices only; the AI just picks items). See `docs/changes/auto-prep.md`.

**Live quote:** when the client changes the scope, the copilot suggests a quote change with **Accept** / **✕**, plus **Undo last change**. The client only sees what Josh accepted. The final quote shows on the recap card. See `docs/changes/live-quote.md`.

**Copilot pop-out:** `call.wireddiff.ca/copilot/<room>` (or the ⧉ button) shows the copilot in its own window for Josh's right-hand monitor; the copilot in the call window then folds away. The WD Live bridge's `layout` opens it. See `docs/changes/copilot-popout.md`.

**Waiting room:** before Josh is in, the client sees when the call starts, a live countdown, camera and mic checks, and their own website, instead of an empty call. It goes away the moment Josh joins; Josh is recognised by a `wd-host__` identity only the server hands out. See `docs/changes/waiting-room.md`.

## Where things live

| Thing             | Where                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repo              | `empoweredspark/meet` (fork of `livekit-examples/meet`)                                                                                                                                                                                                                                                                                         |
| Hosting           | Vercel project `wd-call` (Wired Different team), domain `call.wireddiff.ca`                                                                                                                                                                                                                                                                     |
| Video             | LiveKit Cloud project "Wired Different" — `wss://wired-different-hewlwxqv.livekit.cloud`                                                                                                                                                                                                                                                        |
| Env vars (Vercel) | `HOST_PASS` (Josh's host password), `CALL_KEY` (shared with wireddiff.ca), `SITE_URL` (default https://www.wireddiff.ca), `AGENT_KEY` (shared with the practice agent), `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` (Sensitive, only in Vercel + Josh's password manager), `NEXT_PUBLIC_SHOW_SETTINGS_MENU=true` (noise filter menu) |
| Brand files       | `public/brand/` (logo, icon, OG image), `styles/wd.css` (all the Wired Different styling), `lib/brand.ts` (room-name helpers), `lib/Wires.tsx` (background)                                                                                                                                                                                     |

Vercel needs **Git LFS on** for this project (the original background images are stored in LFS).

## Costs

LiveKit Cloud free "Build" plan: 5,000 participant-minutes a month (a 15 min 1:1 call uses 30). Recording is not switched on; it needs a storage bucket and the paid plan for real use.

## Not done yet (next)

- "Chat now" button on wireddiff.ca with Josh's availability switch + 15-min heads-up
- Calls inside the Wired Different app (same LiveKit project, token from a Supabase Edge Function)
- Recording + recap emails, branded waiting room with client logo

# Wired Different Calls — call.wireddiff.ca

Browser video calls with Josh. No downloads, no accounts: tap the link, say hi.
Fork of LiveKit's open source Meet app, rebranded in the Wired Different "Patch Bay" look (black, neon pink #ff2e93, Anton block caps, mono labels, wires background, never orange). Clients never see LiveKit's name.

## How Josh uses it
1. Go to **call.wireddiff.ca**, type who the call is with (e.g. "Acme Co"), hit **Make my call link**.
2. You get a link like `call.wireddiff.ca/josh-x-acme-co-7k2p`. Copy it, text/email it to them.
3. **Jump in.** They open the link, check camera/mic, type their name, join.
4. Screen share: the share button in the call bar. Share a single window (not the whole screen) so notifications don't pop up. Shared screens show full-frame with a clean border.
5. When someone leaves they get a "Thanks for the chat" screen with Rejoin and a link to wireddiff.ca.

Links: `/<room>` (short, branded) and `/rooms/<room>` (original) open the same room.
The 4 random characters at the end keep rooms unguessable. Anyone with the link can join, so don't post links publicly.

## Where things live
| Thing | Where |
|---|---|
| Repo | `empoweredspark/meet` (fork of `livekit-examples/meet`) |
| Hosting | Vercel project `wd-call` (Wired Different team), domain `call.wireddiff.ca` |
| Video | LiveKit Cloud project "Wired Different" — `wss://wired-different-hewlwxqv.livekit.cloud` |
| Env vars (Vercel) | `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` (Sensitive, only in Vercel + Josh's password manager), `NEXT_PUBLIC_SHOW_SETTINGS_MENU=true` (noise filter menu) |
| Brand files | `public/brand/` (logo, icon, OG image), `styles/wd.css` (all the Wired Different styling), `lib/brand.ts` (room-name helpers), `lib/Wires.tsx` (background) |

Vercel needs **Git LFS on** for this project (the original background images are stored in LFS).

## Costs
LiveKit Cloud free "Build" plan: 5,000 participant-minutes a month (a 15 min 1:1 call uses 30). Recording is not switched on; it needs a storage bucket and the paid plan for real use.

## Not done yet (next)
- "Chat now" button on wireddiff.ca with Josh's availability switch + 15-min heads-up
- Calls inside the Wired Different app (same LiveKit project, token from a Supabase Edge Function)
- Recording + recap emails, branded waiting room with client logo

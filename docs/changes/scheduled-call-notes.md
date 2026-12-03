# Josh's notes on scheduled calls (3 Dec 2026)

Part of WD Live step 4b, "Schedule a call" (neiszner.app: control centre, `/api/call-schedule`; the WD app's HQ).

When Josh schedules a call himself, he can add notes (what they want, who referred them). The copilot shows them under the client's name, with a pink line on the left, so they're in front of him when the call starts. Only Josh sees the copilot.

Code: `lib/Copilot.tsx` (`booking.notes` from `/api/brief`), `styles/wd.css` (`.wd-cp-notes`).

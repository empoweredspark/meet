# The copilot in its own window (3 Dec 2026)

Part of WD Live step 5c (Josh's desk layout, live-deck.md sections 6 and 7).

Josh's desk has the call on the left monitor and "his brain" on the right: the copilot sits in the right monitor's top-left corner, nearest the webcam. So the copilot can now open on its own:

- **call.wireddiff.ca/copilot/<room>** shows just the copilot, filling the window. Host only: other browsers get "Only Josh sees the copilot".
- The **⧉** button in the copilot's header pops it out from a call.
- The WD Live bridge's **layout** (Claude's `layout` tool, or holding the Waiting key on the Stream Deck) opens it and puts it in place.

While the pop-out is open, the copilot inside the call window folds into its COPILOT tab by itself, so the client's video gets the whole call window. Josh can still open it there. This works because both windows are in the same Chrome profile: the pop-out writes a small heartbeat to `localStorage` every 4 seconds, and the call window checks for it.

Code: `app/copilot/[roomName]/page.tsx`, `lib/Copilot.tsx` (`popped` prop, heartbeat, ⧉ button), `styles/wd.css` (`.wd-cp-pop`).

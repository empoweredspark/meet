# The branded waiting room (3 Dec 2026)

WD Live step 7a (live-deck.md section 4: "Branded waiting room for the client: their own site preview, a countdown, and a camera and mic check").

**The problem it fixes:** if a client joined before Josh, they landed in an empty call with nothing on screen. Everything WD Live shows them (the waiting poster, "I'll be right there") comes through Josh's camera, so it only works once Josh is in.

**What the client sees now:**

- **On the join screen:** when the call is ("Thursday, Dec 4 at 2:30 pm · 30 min", in their own time zone) and a live **STARTS IN 12:04**. The camera and mic check was already there.
- **After joining, until Josh is in:** a WD screen over the call:
  - "JOSH WILL BE **RIGHT** WITH YOU", with their logo if they uploaded one;
  - the countdown (or "IT'S TIME · JOSH IS ON THE WAY" once it's past);
  - **Camera on / Mic on** chips, green when they're working and pink when off;
  - **their own website**: shown live in a frame if their site allows it, otherwise a card with their logo and address that opens it;
  - **See my camera** hides the screen if they'd rather look at themselves.
- **The moment Josh joins,** the screen goes away and they see Josh's picture: the WD Live poster, "be right there", or his camera.

Calls with no fixed time ("call me within the hour", or a link Josh made without a booking) just leave out the countdown.

**How the page knows Josh is in.** Josh now joins with a LiveKit identity that starts `wd-host__`. Only the server gives that out, and only to a browser with his host cookie (`/api/connection-details`). LiveKit signs it into the join token, so nobody can fake it, unlike a name, which anyone can type. A guest who calls themselves "wd-host" gets `guest-wd-host__…`. The WD Live bridge uses the same identity to recognise Josh.

**What the client can read** (`GET /api/waiting?room=…`, public for anyone with the link): their business name, their logo, their website, whether that site can be framed, the start time and length. Never their name, email, phone, notes, or Josh's prep. meet checks their site from its server, at most one redirect and only to a public `https://` address, and remembers the answer for 10 minutes.

Code: `lib/Waiting.tsx`, `lib/waiting-core.ts` (tested in `lib/waiting-core.test.ts`), `app/api/waiting/route.ts`, `app/api/connection-details/route.ts`, `app/rooms/[roomName]/PageClientImpl.tsx`, `styles/wd.css`.

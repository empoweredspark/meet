# No more OBS: the call page is the studio (26 Dec 2026)

**Why:** on Kim's call the page buttons failed because the Chrome window OBS filmed had been closed, and the camera button showed nothing because OBS had no camera picked. Too many programs had to line up. Now it's one tab: the call page does what OBS did.

## What the client sees ("the stage")

| Button               | They see                                                                   |
| -------------------- | -------------------------------------------------------------------------- |
| **ME**               | Josh, full screen                                                          |
| a page / **WEBSITE** | the website, with Josh small in the corner                                 |
| **BE RIGHT BACK**    | a Wired Different holding screen. Press again to go back to where you were |
| **QUOTE**            | the rough quote: only the lines Josh accepted                              |

- **My face:** 0 tucks Josh off the edge, about a quarter is small in the corner, all the way up is full screen. It's one picture that slides and grows, never a cut. **Corner** moves it round.
- **They tap the page:** a pink circle shows on that exact spot for both, with their name, then fades.
- **Pen:** Josh draws on the page. While it's on, he can pick from 7 colours (never orange) and set the thickness, on his buttons or his phone. Each line keeps the colour it was drawn in, and looks the same thickness on every screen. **Clear** wipes it. It also wipes itself when the page changes or scrolls.
- **Send link:** puts the page's address in the chat so they can open it themselves.
- **On a phone held upright** the page goes across the top and Josh sits under it, instead of over it.

## Three sets of buttons, one set of commands

The buttons under the call, the phone (`call.wireddiff.ca/remote`) and the Stream Deck (empoweredspark/wd-live) all send the same commands (`lib/stage-core.ts`, `Cmd`) to Josh's call page. His page holds the one true stage and tells everyone he let in. So any laptop works on its own, and the phone or Stream Deck is a bonus.

The remote joins **invisibly**: hidden, no camera, no mic. Commands carry a key only Josh's side is given, so a client can't fake one.

## The buttons fill themselves

`/api/pages` reads the menu on the client's website (from the booking, or what they type when they join) and makes a button for each main page. Josh's own pages come from the library on www.wireddiff.ca (`/api/call-pages`). Nothing to program per call.

## How a website gets on the stage

1. **Online browser (Hyperbeam), once `HYPERBEAM_API_KEY` is set.** A browser runs online and its picture goes to both people. Josh clicks and scrolls right in his call page. Clients only watch. No extra window, works on any laptop. It stops a minute after everyone leaves, and after 5 hours no matter what. **PHONE VIEW** shows the site at phone size.
2. **Without the key, or if it won't start:** the page opens in one spare window and Josh shares that window (picks it once per call). Scrolling is by hand there.

## Not carried over from OBS

The wire-zip transition files, and the two-pages-side-by-side Tiny Leaf split.

**Talk nudges** ("Pause.", "Let them talk.") now come from the call page itself (`lib/talk-core.ts`), over Josh's own stage. They used to listen through OBS.

Code: `lib/stage-core.ts` (rules, tested), `lib/useStage.ts` (messages), `lib/Stage.tsx`, `lib/Deck.tsx`, `lib/Remote.tsx`, `lib/Cloud.tsx`, `app/api/show`, `app/api/pages`, `app/remote`.

## Text the AI (26 Dec 2026)

A box at the bottom of the copilot. Josh types and nobody on the call sees or hears it: change the quote ("drop the care plan and take 10% off"), ask something, or say what to keep in mind ("don't push the care plan"). Changes he types land right away, with an **Undo** under the answer. It never makes up a price. `lib/CoachChat.tsx`, `app/api/coach`; the thinking happens in neiszner.app (`docs/call-now.md`, "Type to the coach").

## Desk panel (26 Dec 2026)

`call.wireddiff.ca/desk` is the call on Josh's 12.3" touchscreen (repo `touchkiosk`, which opens it by itself when he joins a call). Three parts: his buttons, the client's view, and the AI with the box to text it.

- **The middle is exactly what the client sees**, and his finger is always the pen. A line drawn there goes to his call page (`draw`, checked by `readDraw`, same key as every other button) and from there to the client. Lines he draws on the call page show on the panel too.
- **Clients' taps** reach the panel through his call page, because nobody can see that the panel is in the call.
- **No sound** comes from the panel: it only takes the pictures.
- Same sign-in as the phone remote (`/host`, once). Without it, it goes to the sign-in page.
- `lib/Desk.tsx`, `app/desk`, and the joining part shared with the phone in `lib/useRemote.ts`.

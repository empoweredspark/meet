# Device detection: phone, tablet or computer, and which way it's turned (2 Dec 2026)

Part of WD Live step 3 (Josh's Stream Deck + OBS setup, repo `empoweredspark/wd-live`).

## What it does

- **No button for the client.** When anyone joins a call, their browser works out:
  - what they're on: `phone`, `tablet` or `desktop`;
  - which way the screen is turned: `portrait` or `landscape`.
- It puts both on their LiveKit participant as **attributes** (`device`, `orientation`) and updates them when they turn the phone or resize the window, about half a second after it settles.
- **Josh's WD Live bridge** reads the attributes. A client on an upright phone gets OBS's tall 9:16 picture and poster; everyone else gets the wide 16:9 one. Turning the phone switches it about 5 s later.

## How it decides (`lib/useDeviceInfo.ts`, `detectDevice()`)

| Signal                                                                               | Used for                                                    |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| User agent: iPhone / Android "Mobile" / iPad / Android without "Mobile"              | phone vs tablet                                             |
| `navigator.userAgentData.mobile` (Chrome, Edge)                                      | phone                                                       |
| iPadOS says it's a Mac: a "Mac" with a touchscreen (`maxTouchPoints > 1`) is an iPad | tablet                                                      |
| Shortest screen side: under 500 px (or under 600 px for phones)                      | keeps big phones as phones and small tablets out of "phone" |
| `screen.orientation.type`, falling back to the window's shape                        | portrait or landscape                                       |

Computers always count as `desktop`, including touchscreen laptops. Their `orientation` is the window's shape, but the bridge keeps computers wide.

## Changes

- `lib/useDeviceInfo.ts`: `detectDevice()` and the `useDeviceInfo(room)` hook. It re-sends after reconnecting, and listens to `resize`, `orientationchange` and `screen.orientation` change.
- `app/rooms/[roomName]/PageClientImpl.tsx`: calls `useDeviceInfo(room)`.
- `app/api/connection-details/route.ts`: tokens now include `canUpdateOwnMetadata: true`. LiveKit needs this before a participant can set its own attributes. It also means a guest *could* set any attribute or change their own name, so nothing trusts guest-set attributes for anything that matters:
  - The practice-call check (`lib/useLiveNotes.ts`, `lib/Practice.tsx`) now also needs `p.isAgent`, which LiveKit sets and a browser can't. Before, a guest could have set `wd_practice=1` and stopped Josh's live notes.
  - The WD Live bridge ignores `role` and practice attributes: Josh by name, agents by LiveKit's participant kind.
- `lib/useDeviceInfo.test.ts`: 9 tests with real user agents (iPhone both ways, Pixel, Galaxy Tab, iPad, a real Mac, a Windows touchscreen laptop, a tall desktop window, a phone without `screen.orientation`).

## Tested

- `pnpm test`: 31 tests pass (9 new).
- **Live, end to end:** the app ran locally against LiveKit Cloud, and headless Chrome joined posing as an iPhone (iPhone user agent, 393×852 screen, touch). Josh's real bridge and OBS on the Mac mini responded:
  - upright: `phone/portrait` → OBS "WD Live Vertical" (about 8 s after joining);
  - turned sideways: `phone/landscape` → OBS "WD Live" (about 5 s);
  - turned upright again → vertical again (about 5 s).

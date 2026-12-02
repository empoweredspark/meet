# Practice calls: rehearse with an AI client (3 Dec 2026)

![Practice picker](../screenshots/practice-sheet.png)

## What Josh gets (host mode only)
- **PRACTICE CALL** appears on the home page, in the call bar, and on the end screen. It opens a picker:
  - 5 AI pretend-clients (Dana the salon owner, Mike the contractor, Priya with an Instagram shop, Linda the nervous long-time owner, Kyle the price shopper)
  - difficulty: easy, normal or tough
  - optionally a real website and business name
- **START PRACTICE**:
  - `/api/practice` makes a room `josh-x-practice-<persona>-<4>` and dispatches LiveKit agent `wd-practice-client` (`AgentDispatchClient`) with metadata `{persona, business, website, difficulty}`.
  - It also starts the brief, so the cheat sheet fills in exactly as it does for a real guest.
- In the call:
  - The AI's tile is named "Dana · PRACTICE · AI", and a **PRACTICE · AI** tag sits on top of the stage.
  - The copilot works as usual: brief, LIVE prompts, previews.
- **How did I do?**
  - After hanging up, the end screen loads a scorecard on its own: a score out of 10, what went well, missed openings, objections (with a better line) and 3 things to try next time.
  - The copilot also has the button during any call, once there are 4 or more lines of talk.

![Scorecard](../screenshots/practice-review-phone.png)

## New routes
| Route | Who | What |
|---|---|---|
| `POST /api/practice` | host cookie | Makes the room, dispatches the agent, starts the brief. |
| `POST /api/agent-live` | `x-agent-key: AGENT_KEY` (the agent) | Takes a line `{room, who: host\|guest, name, text}` and forwards it to `www.wireddiff.ca/api/call-live` with `CALL_KEY`. |
| `POST /api/review` | host cookie | Calls `www.wireddiff.ca/api/call-review` (empoweredspark/neiszner.app #174). |

## No doubled lines
The agent transcribes both sides itself. While a participant with attribute `wd_practice=1` is in the room, `useLiveNotes` stops sending Josh's browser lines.

## New env (Vercel, wd-call)
`AGENT_KEY`: a random 32+ character secret, shared with the agent. Make it with `openssl rand -hex 32`. Steps are in `empoweredspark/wd-agent` NEEDS-JOSH.md.

## Checked
- `tsc` and `next lint` pass; the new files have no warnings.
- Screenshots at 1280 and 390 wide with no page errors:
  - the picker
  - the error state when the agent isn't deployed
  - the scorecard (with a stubbed review)
  - the practice room's host pre-join
- **Not run end to end.** That needs the `AGENT_KEY`, the deployed agent (Josh's `lk cloud auth`) and AI Gateway credit on wireddiff.ca, which currently returns 403.

## Agent
Lives in **empoweredspark/wd-agent** (new, private). Its README covers personas, costs and how to change them.

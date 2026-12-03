# Phone guests: the call buttons fit, Leave is always on screen

**What was wrong (found 3 Dec 2026, live-deck section 12a).** On a phone the button bar at the bottom of a call was
wider than the screen, so the red **Leave** button ran off the right edge: 49 px off on an iPhone SE, 14 px on an
iPhone 14, 3 px on a Pixel 7. It came from the six buttons (mic and camera with their menus, share screen, chat,
settings, leave) and their padding.

**What changed.** On screens up to 600 px wide (`styles/wd.css`, end of file):
- **Share screen is hidden.** Phone browsers can't share their screen, so the button did nothing there.
- The other buttons keep their icons and lose some padding and gap.

Wider screens (tablets, laptops) are unchanged.

**Checked** on the live site with Playwright, as a guest on an iPhone SE (320 px), iPhone 14 (390 px) and Pixel 7
(412 px), measuring the bar and where Leave ends:

| Phone | Before: bar / Leave's right edge | After |
|---|---|---|
| iPhone SE, 320 px | 369 / 369 | 320 / 312 |
| iPhone 14, 390 px | 404 / 404 | 390 / 382 |
| Pixel 7, 412 px | 415 / 415 | 412 / 404 |

| Before (iPhone 14) | After (iPhone SE, the narrowest) |
|---|---|
| ![before](img/phone-bar-before.png) | ![after](img/phone-bar-after.png) |

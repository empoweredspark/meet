# Josh's camera at OBS's own size (3 Dec 2026)

**What happened:** on a test call, a client on a phone saw a wide, cropped picture instead of the tall poster.

**What we found** (on Josh's Mac):

1. The phone told the call it was a phone held upright, and the WD Live bridge switched OBS to its tall (1080x1920) canvas. That part worked.
2. **OBS's virtual camera on macOS only sends 1920x1080**, even when the canvas is tall. It fills the wide frame with the top of the tall picture, so most of it is cut off. This is OBS's macOS camera extension, not our code (OBS issue #13559 and several forum reports).
3. On top of that, this app asked Chrome for a 1280x720 camera, and Chrome crops and scales whatever the camera sends to fit ("crop-and-scale").

**What changed here:** for the camera named "OBS Virtual Camera" only, Josh's browser reopens it once it's published, with no size asked for and `resizeMode: 'none'`. The client now gets OBS's picture exactly as OBS sends it (1920x1080, not a downscaled 1280x720), and a tall picture won't be cropped if OBS can ever send one. Real webcams (clients, and Josh on a plain call) keep the 720p setting. `lib/useVirtualCamShape.ts`.

**Also:** the phone-cropping hotfix (`object-fit: contain`, #15) means a wide picture shows in full on a phone, with bars. The bridge stays on the wide canvas for phones for now (wd-live, `WD_VERTICAL`), until there's a way to send a truly tall picture. The options are in wd-live's NEEDS-JOSH.

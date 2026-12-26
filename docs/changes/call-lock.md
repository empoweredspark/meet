# Who can get in (26 Dec 2026)

How a call is locked:

1. **A password for every call.** Six characters, like `K7P-4XM`. **COPY INVITE** copies the link and the password together. It's worked out from the room's name and `CALL_KEY` (`lib/password-core.ts`), so nothing is stored. A new call is a new room, so it's a new password; using an old link again means the same password.
2. **Then they wait.** The right password only gets them to the waiting room. LiveKit itself won't let them see, hear, speak or send anything until Josh taps **LET IN** (call page or phone). He hears a knock. **NO** sends them away.
3. **Reloading is fine.** Someone Josh already let in gets straight back into that call for 6 hours.
4. **Josh signs in at `/host`** with his host password, once per browser. The password isn't in a web address any more, and the cookie is a signed pass, not the password. Changing `HOST_PASS` signs every browser out.
5. **Only Josh can make links, see passwords, or let people in.** Transcript lines are only accepted from Josh and people he let in.
6. **Gone:** the recording routes and LiveKit's `/custom` test page. Nothing used them.
7. **Wrong guesses** get cut off: 10 per call in 10 minutes, per person, per server. The password has about 890 million possibilities and there's still the waiting room behind it.

People signed in to the Wired Different app don't type a password: the app checks who they are and gives them their own pass (`livekit-token` in empoweredspark/wired-different-app).

**The same password is made in empoweredspark/neiszner.app** (`site/src/lib/call-password.ts`) for the emailed invite. Change both together; a test in each repo checks the same example.

## Nobody gets stuck on the join screen (26 Dec 2026)

On the first real test the join button just sat there dull, because the name box was hidden under the camera. Now the name is at the top with the password, the button always works and says what's missing ("Add your name to join"), and pressing it early makes the empty boxes blink and shake with a line saying what to type. Pasting Josh's whole message into the password box keeps just the password (`lib/invite-text.ts`).

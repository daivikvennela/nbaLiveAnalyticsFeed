# Recording the demo

One take, desktop, browser zoom 100%, dark UI, window about 1280x800.

## Before you hit record

- `npm run setup` has downloaded the three clips into `public/clips/`.
- Open `http://localhost:5173/replay`.
- Confirm the page is in **Demo** mode (the toggle in the chat panel). Demo mode needs no network and plays the scripted callouts and chat line, so the take cannot stall.
- Hard refresh once so the reel starts from clip 2.

## The take (about 35 seconds)

1. Optional: 5 seconds on `/live` only if a real game is in progress. Otherwise start on `/replay`.
2. Let `/replay` autoplay the reel. It plays three clips back to back:
   - Clip 2: Hardaway misses a three, Keon Johnson rebounds.
   - Clip 4: Keon Johnson misses a layup, Duren rebounds.
   - Clip 7 (the hero): Williams steals and dunks. YOLOv8n + ByteTrack boxes follow the players and the ball; the rim brackets appear near the dunk.
3. The fusion timeline under the video fills a beat per play. The cited chat answer types itself in as the dunk lands.
4. Hold on the Williams close-up at the end with the dunk chip still up.

## Stills for the README

- Pause clip 7 at about 6.0 seconds for the poster: Williams in the air, ball at the rim, score still 0-0. `docs/poster.jpg` is already this frame.

## Notes

- Do not open `/architecture` inside this take. Record it separately if you want a second clip.
- The scorebug in the footage flips to Nets 2 near clip 7 at 7.5 seconds. That is the real broadcast, leave it.
- If a box ever looks off, edit `fixtures/cv/opening-reel-detections.json` and refresh. The overlay is intentionally curated.

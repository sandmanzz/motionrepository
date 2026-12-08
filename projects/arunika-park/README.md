# Arunika — ride landing page

A landing page concept for an amusement park. The whole page is a single roller coaster ride from the passenger's point of view; scrolling moves the train.
The park name, numbers, opening hours, and email address are placeholders.

Open: `node server.js` at the root, then `http://localhost:4173/projects/arunika-park/`.

## Script (positions in vh, see `BEATS` in `js/ride.js`)
| Act | Scroll | Video | Control | Content |
| --- | --- | --- | --- | --- |
| Gate | locked | poster | Start button | Title, safety bar |
| Climb | 0–300 | `lift.mp4` | scroll, slow | Three lines, chain clicks + small jolts |
| Crest | 300–400 | `ride.mp4` 0–1.9 s | scroll, nearly still | Heartbeat, map of the three worlds (clickable) |
| Ride | 400–640 | `ride.mp4` 1.9–14.6 s | **automatic, about 12.7 s**, scroll locked | Drop → Tide → lava cave → storm & loop (Thunder) → night market |
| Brake | 640–900 | `ride.mp4` 14.6–20.6 s | scroll, slowing to a stop | Night Market sign, pulling into the station |
| Final station | 900–960 | last frame | still | Contact us, Ride again |

## How it works
- `.stage` is fixed and holds two `<video>` elements; `.track` only provides the scroll length.
- Every frame: scroll position → act → video time (smoothed) → `video.currentTime`.
- **No cuts.** From the crest to the station it is a single file (`ride.mp4`), and the last frame of `lift.mp4` = the first frame of `ride.mp4`. Only the mood changes: day → cave → dusk storm → night.
- Automatic ride: passing 400vh while scrolling down plays the video natively and moves the scroll to follow the video. After 14.6 s the train briefly glides on its own, then control returns to scroll. Scrolling up is still scrubbed as usual.
- Sensation (`tick()` in `js/ride.js`): the screen is shaken, zoomed, and its field of view narrowed (`.tunnel`) in proportion to speed. `EVENTS` adds a jolt + sound at specific moments (the drop, the splash, entering the cave, thunder, the flipped horizon).
- The Tide and Thunder signs appear based on video time (`ZONE_T`), not a fixed scroll position.
- The HUD speed follows scroll movement: stop scrolling, the train stops. Above 80 km/h the number turns red.
- Sound is synthesized with WebAudio (`js/sound.js`): chain clicks, heartbeat, whoosh, thunder, wind, brake hiss.
- `prefers-reduced-motion`: no automatic ride, no shaking.

## Assets (Higgsfield)
- GPT Image 2.6 keyframes (16:9): station, crest, night market. The station keyframe is the reference so the train and hands stay consistent.
- Seedance 2.0 Mini 720p clips without audio:
  - `lift` 5 s: start = station, end = crest.
  - `ride-a` 8 s: start = crest → drop → lagoon → cave mouth.
  - `ride-b` 8 s: start = **last frame of `ride-a`**, end = night market keyframe → lava cave → storm → loop → night.
  - `pasar` 5 s: start = night market keyframe → stops at the station.
- `ride.mp4` = `ride-a` + `ride-b` + `pasar` joined with 0.2–0.35 s crossfades at the seams:
  `ffmpeg -i ride-a.mp4 -i ride-b.mp4 -i pasar.mp4 -filter_complex "...xfade=duration=0.2:offset=7.84...xfade=duration=0.35:offset=15.53" -c:v libx264 -crf 26 -g 3 -bf 0 ...`
  (`-g 3` = a keyframe every 3 frames for fast seeking.)
- Original sources: `/_raw/arunika-park/` (including the old zone clips `tirta`, `dongeng`, `guntur`, `drop` that are no longer used).

## Not done yet
- Heavy: about 20 MB of video. Production needs a 540p version for mobile and staged loading per act.
- Portrait mobile crops the 16:9 video to the center; ideally there would be a dedicated 9:16 clip.
- The "Contact us" button is still a placeholder `mailto:`.
- The footage only passes through three worlds. Adding a fourth world means inserting one more continuous clip (start = last frame of the previous clip).

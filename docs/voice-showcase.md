# Nigerian voice showcase

## Surfaces
- Homepage: existing `PicturaSoundShowcase` section; the four presets are independent of `CURATED_VOICE_PERSONAS`.
- `/voice-demo`: intentionally unlinked, `noindex,nofollow`, absent from the explicit sitemap allowlist. Unlisted is not access control: anyone with its URL can open it.
- Both surfaces share the same playback/cache/progress logic and `/api/voice/showcase-preview` allowlisted endpoint.
- Failed synthesis never drops `reference_id`. A provider outage shows an error instead of silently playing a different voice.

## Public voice references
Names on the cards are fictional editorial aliases, not claims about the uploaders' identities.
Fish Audio public-library search results at implementation time:

| Role / alias | Public library title | Reference ID | Likes / uses |
| --- | --- | --- | --- |
| Support / Amara | Joy (Nigerian) | `bd08f3f4161b43258d7e02fcc0234382` | 17 / 2,287 |
| Narrator / Tunde | Nigerian voice over | `502e143036d64df082b70b626058d9ed` | 13 / 2,244 |
| Podcast / Chidi | Nigerian Male Voice | `4287969fde684ef68a6a72a314d773cf` | 27 / 1,324 |
| Agent / Zainab | Nigerian Storyteller | `f248b08382a244a087ab5ee5fda8f6c2` | 45 / 5,480 |

Model pages: `https://fish.audio/m/<reference-id>/`.
Public-library metadata identifies two female and two male voices with Nigerian provenance.
Public availability is not an independent rights or consent audit.

## Homepage section design
Job: make the voices instantly understandable: what they are (four Nigerian English voices, one role each), how to hear them (press play), how to use them (studio or API).

Content order: header (eyebrow, headline, one-line how-to) with the featured-voice indicator → four v1 illustrated cards in one row → script and "use this voice" strip.

- Cards: the featured card opens wide (desktop: flex 3.3 vs 1; phone: 440px vs 84px rows, total height constant so nothing below jumps). Its illustration drops under a title band so the role title never sits on a face; a flat player panel holds play/pause, name, traits, clock and a 48-bar waveform. Collapsed cards are face crops (per-preset `focal`) with a flat name plate and their own play button.
- Featured cycle: every `FEATURE_CYCLE_MS` (7s) the next voice is featured; the indicator bar fills with a CSS animation and advances on `animationend`. It pauses off-screen and while the pointer or focus is on the cards, and stops for good once a visitor picks or plays a voice. While a sample plays, the indicator shows playback progress instead.
- Playback: `/api/voice/showcase-preview?preset=` once per preset (blob URL cache), one sample at a time. The tap that starts playback also creates an `AudioContext` + `AnalyserNode`; the playing card's bars follow the analyser live (rAF, written straight to the DOM), resting bars show peaks decoded from the real clip (`computePeaks`), placeholder outline (`placeholderPeaks`) before the first load. The script highlights word by word from estimated timing (`buildTranscriptTiming`), not provider timestamps.
- Use strip: "Try in studio" (`/voice`), "API docs" (`/api-docs`) and the `POST /api/voice/tts` body with the voice's `referenceId`; Copy puts a full curl on the clipboard.
- Reveal: framer-motion `whileInView`, staggered 80ms per element, inside `MotionConfig reducedMotion="user"`.
- Reduced motion: no auto-cycle, no live analyser animation (progress colouring only), no reveal offsets, no CSS keyframes.
- Flat by rule: no gradients (CSS, SVG or image scrims), no shadows, no blur. Fills are tokens or flat hex; edges are 1px borders. Icons come from `components/pictura/voice-studio-icons.tsx` (shared verbatim with the studio redesign branch).

## /voice-demo design
Purpose: a clean phone-first recording surface for WhatsApp / short-form social, without adding a destination to the public navigation.
Content order: Pictura lockup → Nigerian voice headline → four illustrated, playable roles → current script/progress → discreet website credit. Same flat rules as the homepage section.

Illustrations are generated text-free gouache portraits of contemporary Nigerian professionals: headset support, book narration, podcast mic, phone assistant. One consistent style, quiet upper-left space and a pale lower strip. Each JPEG is 1200×900, around 100–118 KB, served through `next/image` (AVIF/WebP) on the homepage.

## Recording
Open `/voice-demo` on a phone, start screen recording with device/media audio enabled, then tap a sample. Each play control supports pause/resume, only one sample plays at a time, and the selected script stays visible.
Enable Do Not Disturb before recording. Browser autoplay restrictions require a user tap.
This route is not a video exporter and does not post to social platforms.

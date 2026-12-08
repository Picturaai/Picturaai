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

## Design
Purpose: a clean phone-first recording surface for WhatsApp / short-form social, without adding a destination to the public navigation.
Content order: Pictura lockup → Nigerian voice headline → four illustrated, playable roles → current script/progress → discreet website credit.

Direction: retain the site's warm editorial foundation rather than reskin it. Cream `#FAF7F2`, terracotta `#C87941`, soft peach and dark brown derive from the existing voice cards and user brief.
Illustrations are generated text-free gouache portraits of contemporary Nigerian professionals: headset support, book narration, podcast mic, phone assistant. One consistent style, quiet upper-left space and a pale lower strip.
Each JPEG is 1200×900, around 100–118 KB.
Existing Pictura favicon and inherited sans-serif stack are reused.

Alternatives considered: a full-screen single-voice reel (too many taps to compare all four); a compressed homepage clone (too much navigation for recording). Chosen: a self-contained 2×2 sampler in a 9:16 desktop canvas / full-width phone view, with all four roles visible.
References: the existing homepage voice section supplies frosted controls / warm palette; the existing Pictura favicon supplies the exact lockup asset. The deliberate variation is a compact recording composition with names visible on every control.

## Recording
Open `/voice-demo` on a phone, start screen recording with device/media audio enabled, then tap a sample. Each play control supports pause/resume, only one sample plays at a time, and the selected script stays visible.
Enable Do Not Disturb before recording. Browser autoplay restrictions require a user tap.
This route is not a video exporter and does not post to social platforms.

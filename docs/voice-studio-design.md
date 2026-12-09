# Voice studio — desktop and mobile workflow

## Purpose and structure
This is a repeatedly operated app, not a marketing surface. Keep Pictura’s
existing colours, logo and font stacks from `app/globals.css`.

Operating order:
1. Grouped drawer: choose a tool; secondary tools live in a disclosure.
2. TTS: choose a voice → write one script → optionally add/preview tags →
   generate; settings and recent generations live in a bottom sheet.
3. Create voice: choose a recording clone or find an existing library voice.
   Do not imply that a local style preset trains a new model.
4. Audiobooks: search/create a job or open a real template → assign speakers,
   edit paragraphs and insert tag chips → preview/generate.
5. Visuals: explore/reference picker above a persistent composer; frame/model
   controls next to send. No lip-sync control: the existing handler calls
   generic video generation and has no speech-sync input.
6. Billing: show the actual session balance and a real management link.
   Do not invent a credit allowance, reset date or subscription status.

## References and direction
Chosen mood: focused, approachable creative studio.
Considered: dense mixer (too technical on a phone), poster-like creative
catalogue (too much chrome for repeat use), focused copper workbench (chosen).

- Owner’s ten Fish mobile screenshots: borrow grouping, bottom-sheet
  reachability, segmented controls, speaker/avatar alignment and reference
  tray; not its beige, mark, copy or illustrations.
- Pictura’s existing copper brand and components: keep the identity,
  local portraits, original story samples, DM Sans and Space Mono.
- Notion/Cal.com soft-app patterns: fill-based hierarchy and progressive
  disclosure; avoid over-framing every editor in outlined cards.

## Attribute sheet
- Existing primary/background/card/secondary/foreground tokens only.
- 4px rhythm; 16px phone canvas insets, 24px tablet insets.
- Type: 12px metadata, 14px controls, 16/18px script, 24px section title.
- 12px tag surfaces, 24px work surfaces, 28px sheets, full-pill controls.
- Flat fills and 1px token borders separate surfaces. No gradients or shadows, including SVG illustrations.
- Copper signal waveform is the signature state; reduced motion supported.
- Actions ≥44px where practical; focus ring uses the existing primary token.
- Radix dialogs own focus trapping, Escape/outside dismissal, scroll locking
  and return focus; native range inputs keep keyboard adjustment.

## Intentional limits
No new backend or service. No professional-clone method, fabricated refresh
date, or pretend lip sync. The old voice-design form only created a local
persona, so the method picker now leads to the working voice library instead;
generation still uses the existing TTS route. Existing media generation and
voice models are not changed. No edits to PR #62’s protected files.

## Verification
Browser captures use a single synthetic session response (Studio Creator,
creator@example.com, 9,000 credits), not a production login. API generation
requests are separately intercepted for payload assertions, not passed to a
paid provider. See the PR for baseline/head checks and screenshot proof.

## Narrow-screen audit (2026-12-08)

The first mobile pass still squeezed the audiobook sample/title rows and
Home's two-column tool cards. Reproduced against PR #63 head `c635256`.
At 320px, Generate also overlapped the chapter-history control.

- Phones now get single-column Home tool rows; tablet grids remain.
- Audiobook titles and category labels wrap in full, with avatars, actions
  and sample attribution on their own rows where needed. Reduced nested
  phone padding preserves the existing copper surfaces without a new palette.
- The workspace header uses the full story title, not the pre-abbreviated
  `shortTitle`. Chapter controls and the sticky story toolbar wrap.
- Studio/sheet controls are at least 44×44px. Carousel indicators and the
  billing switch retain their small visual marks inside larger actual buttons.
- Avatar selection and story performance cues use the existing focus-trapped,
  viewport-bounded, scrollable sheet. Avatar rows keep their intrinsic height
  so names and descriptions are not clipped. Audio waveforms, file names,
  native players, reference controls and billing headers fit narrow widths.
- Switching from Asset Library to Generation History resets the saved-only
  source filter; otherwise that drawer path incorrectly appeared empty.

### Reproduce

Start the local dev server, then run:

```sh
NODE_PATH=/path/to/playwright/node_modules \
AUDIT_OUT=/tmp/voice-mobile-proof \
node scripts/voice-studio-browser.cjs
```

The script walks actual drawer controls at **320, 360, 390, 430 and 768px**.
It writes `matrix.md` (every screen × width), `audit.json` (measurements),
and screenshots. It fails on document overflow, sub-44px controls,
ellipsis-clipped labels, out-of-viewport dialog bounds and clipped avatar
captions. Existing keyboard/focus, payload/error, authentication-gate and
tag-insertion checks run at all five widths too.

The audit covers every drawer destination, both populated and empty asset
views, Create Voice and its upload form, saved/new audio jobs and story
controls, TTS settings/history/nested picker/guide, procedural sound-effect
and stem results, transcription file selection, media modes/history/
references/frame/model/avatars, both billing scopes, balance explanation,
management/account menus and logout confirmation.

Only synthetic session/file fixtures and existing local procedural audio are
used. All API requests in the mobile matrix are intercepted; there are no
paid synthesis, cloning, transcription, image, video or lip-sync calls.
Production sign-in, checkout, real microphone permissions, provider output
and mobile Safari/Android hardware are not verified by this Chromium audit.


## Desktop reference alignment (2026-12-08)
- Persistent 256px rail at 1024px and above, with Creative workspace switcher,
  Voices / Products / Platform groups; primary Image & Video precedes More.
- 72px desktop top bar and 32px work-canvas insets. TTS uses a generous
  22px script with the existing voice/settings/generation controls.
- Create Voice is one outer work surface with two tall, flat method cards.
  Only supported instant cloning and the existing library are offered.
- Image & Video has a copper-tinted exploration surface and a layered-by-border,
  not effect, composer with references, model, frame and generation controls.
- Billing returns to two light account/balance panels like the reference;
  the copper balance rule is a separator, not an invented allowance meter.
- Existing APIs, authentication and home-page voice illustrations are unchanged.


### Reference proof
`scripts/voice-reference-proof.cjs` captures 16 states at 1440px and 390px,
including both public studio entry paths. It checks computed box/text/drop
effects, CSS image paint and horizontal overflow, plus the desktop rail and
Creative switcher. With Playwright installed separately:

```sh
NODE_PATH=/path/to/playwright/node_modules CHECK_FLAT=1 SHOTS=/path/to/output \
  node scripts/voice-reference-proof.cjs
```

`CHROMIUM_EXECUTABLE_PATH` can select a preinstalled browser. API calls are
intercepted with an explicit 503 response except the synthetic auth/model
responses. Player error-state captures are not proof of provider audio.
`tests/lib/voice-studio-flat.test.ts` guards effect-free source, including
Tailwind ring utilities (which also emit box-shadow).

### Reference match v3: type, chips and screens (2026-12-08)
- **Type scale** (studio surfaces and sheets): 17px reading text at 1.6–1.75
  leading, 18px story blocks, 15px captions, 20px section headings, 22px titles
  and empty states. Remaining Tailwind `text-xs/sm` inside studio surfaces map
  to 14/15px; nothing visible is set below 13px.
- **Performance tags as chips**: `components/pictura/voice-tag-editor.tsx`.
  `TagEditor` is a contentEditable script editor holding only text nodes and
  chip spans; every edit is read back as `textContent`, so the value sent to the
  speech API is exactly the typed string. Enter inserts `\n`, paste is plain
  text, the max length is enforced, and `insertTag` puts a tag at the caret.
  `TagChipText` renders read-only chips. Generation History keeps raw tag text,
  as the reference does. The app-wide `SecurityGuard` now allows selection and
  copy inside editable content (it previously allowed only inputs/textareas).
- **Text to Speech**: drag dots, voice avatar with a copper ring, name, chevron,
  settings circle; bottom row is + (tag sheet), counter, Auto Tag circle and a
  copper Generate pill. Language stays as a desktop-only pill.
- **Story editor**: list | chapter title | settings, link, download. Unboxed
  blocks with a round speaker avatar at the start of each speaker run; text is
  edited in place with chips. "All audiobooks" lives in the chapter list and the
  rail's Audiobooks entry returns to the hub; the chapter preview play button was
  removed (Generate plays the take; the playback bar has stop).
- **Home**: tool cards (2×2 on phones), a highlight carousel with pager dots on
  a clean photo crop (no fade), Projects empty state on a stacked card, and
  unboxed Generation History rows.
- **Generation History**: pill selects sized to their label, date header with
  count, tall cards whose bottom is a flat copper tint band (the reference's
  wash is a gradient) with a dotted copper line; title and source under the card.
- **Create Voice**: method cards with chips, a ring showing how many library
  voices are the user's clones, and **Voice Clone Drafts**: leaving the instant
  clone form with a name or description saves a draft on this device
  (`pictura_voice_clone_drafts`), with Continue and delete. No professional
  clone tier is shown, because Pictura does not offer one.
- **Route loading**: `VoiceRouteLoader`, a centred copper sound mark that
  breathes, used by `app/voice*/loading.tsx` and the session check.

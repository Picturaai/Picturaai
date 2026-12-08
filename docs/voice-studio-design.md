# Voice studio — mobile workflow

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
- Cards separate by fill and a 6% foreground-derived soft shadow.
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

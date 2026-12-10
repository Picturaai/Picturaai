# Pictura Studio promo — v3 studio-refresh review

## Fresh-eye feedback and corrections
- P1 · full film · simplified small mockups read as static slides → replaced by exact studio screenshots (final head a659edf), full-canvas camera moves and separately animated UI elements.
- P1 · state seams · empty work-area shells → full copper cover wipes at tool and nested state changes.
- P1 · portrait · unused lower half → full-canvas UI and a phone frame ~85% of output height with clear title space.
- P1 · full film · no sound accents → generated clicks/whooshes mixed with the repo music bed.
- P0 · snapshot review · old waveform/counter rendered above subsequent nested states → isolated subshot stacking contexts.
- P0 · Create Voice · original cards duplicated extracted animated cards → flat matte behind the foreground native card extracts.
- P0 · image composer · prompt and thumbnails overprinted original controls → bordered flat backing panel.
- P0 · billing · animated balance competed with native balance → flat lifted balance panel.
- P1 · portrait intro · Narration approached the left edge → reduced travel.
- P1 · first frame · wordmark entrance could leave an empty thumbnail → wordmark visible from frame zero.
- P0 · decoded portrait Create Voice · moving screenshot exposed original method cards above the matte → keep the native background framed while the extracted foreground cards animate.
- P0 · decoded billing · copper underline crossed the label → move label fully below the line, finish counter before the exit wipe.
- P1 · tag read time · last portrait tag exited early → earlier arrivals and exit on the cover wipe.
- P0 · independent v2 review · portrait reveal tag overlapped navigation → removed the tag from that shot.
- P0 · independent v2 review · portrait title crossed phone border → title above the phone with clear space.
- P0 · independent v2 review · composer cards cut native reference chip/placeholder → reserve a masked landing stage, preserving native header/sidebar, with separated reference and prompt/thumbnail panels.
- P1 · independent v2 review · portrait outro sat too high → vertically centered wordmark/headline/domain group.
- P1 · independent v2 review · desktop device reveal was too small → enlarged desktop canvas from 1220 to 1660px, focused on editor content.
- P1 · independent v2 review · verify copper-only frame duration → cover exits in 0.38s; outro identity begins at +0.25s.
- P0 · final icon feedback · stock studio icons and inline More list → every UI asset replaced with a659edf captures; native method cards re-extracted; More flyout opens in a dedicated desktop detail beat.
- P0 · final poster review · a future click ripple initialized on the intro → disabled immediate rendering on future ripple tweens.
- P0 · final title review · desktop intro period touched the Narration card → desktop-only headline 126px; measured every frame across 0–4s at 30fps, minimum clear gap **102.25px** against the 64px requirement. That title-only revision did not change mobile; the later studio refresh below re-captures and renders both cuts.

## Review method
All ten supplied reference screenshots viewed before designing. Reviewed full-resolution v2 snapshots and targeted contact sheets for TTS, Create Voice, Image & Video, Story, Billing and device reveal. Both HyperFrames checks passed, including explicit `keepsMoving` maximum 1.2 seconds.

Final encode review and measured facts are recorded in `verification.json` and the hand-back. Audio is measured, not heard.

## Deliberate choices / limitations
- Native sidebar/toolbar/body text is authentic UI context. Large tags, method cards, illustration, counter and CTA carry the story.
- Camera crops intentionally focus on a portion of the real studio; they are not text-overflow defects.
- The original still is deliberately repeated across image reference and thumbnail preview; no generated footage is claimed.
- The balance is illustrative; no billing state or account credit balance was changed.
- No live authenticated generation or voice inference was run. Music is not a synthesized voice preview.
- Existing PicturaWordmark treatment is used because the repo's named JPG logos are unrelated artwork and the SVG icon violates the no-gradient rule.
- App test/type/lint baseline failures remain untouched.

The coordinator independently reviewed v2 and supplied the final corrections above. The refreshed renders/contact sheets are returned to the coordinator for fresh-eye review before Maki sees them.

## Studio refresh
- Re-captured every screen on the rendering worker from final flat cleanup head a407313: inline mono chips, boxless avatar story, 17px mobile type, native method chips/ring and drafts, new Home tool cards/highlights, tall History, route-loader waveform.
- Zero computed shadows/gradients/drop effects and no page horizontal overflow across all captured app states at both viewport widths. The team-avatar initial intentionally remains 12px; the UI's reading type is larger.
- New Create Voice native title would peek above the old masking stage → adjusted stage and kept background at y=0.
- Larger portrait paragraphs entered former foreground tag positions → reserved explicit flat tag/playback stages. Moved story tag above its waveform, and removed the now-irrelevant desktop Home reveal tag.
- Final decoded desktop story pass: lifted tag competed with the new unboxed speaker copy → reserved a separate bordered performance panel above the waveform; tag drifts inside it, not across native words. Re-rendered both cuts and re-ran checks.
- Retained desktop ≥64px title/card clearance correction and all previous composer, mobile title/outro and scale fixes.

## Final delivery and retained warnings

- Desktop: **44.010s**, 1920×1080, H.264 / yuv420p / BT.709 SDR + AAC; exact size/hash in verification.json.
- Portrait: **30.016s**, 1080×1920, same codecs/color; exact size/hash in verification.json.
- Eight source-contract tests cover the final source package, including a composition-hash-bound clearance proof and refreshed UI details. Both HyperFrames checks include the 1.2s motion gate.
- Every final decoded 5fps strip inspected: nine desktop and six portrait, plus per-second sheets and the poster.
- Audio measured, not heard; final beat/onset counts, loudness, true peak and clipping measurements in verification.json.
- Short breaths in the existing music sample are retained: desktop 17.385–17.79s and 35.09–35.58s; portrait 17.3–17.59s. These are original sample seams, not missing tracks.
- Warnings retained intentionally: repeated image media discovery (reference/preview reuse), clipped decorative waveform bars/art cards, masks and camera crops outside their containers, a 27px secondary desktop “Image reference” label, seekable explicit baseline `fromTo` wipes/ripples, and a brief portrait sigh drift/exit handoff. Primary text, final CTA and the native foreground method cards were visually checked for cutoff.
- Creative calls: exact warm flat studio, original illustrated assets, source wordmark treatment, lifted UI components and cleared landing stages rather than a dark cinematic reskin.
- Weakest shot: the image composer is deliberately simplified behind the lifted artwork to keep native chips/placeholders from competing with the animation. A future cut could animate those native controls individually rather than use a flat stage mask.

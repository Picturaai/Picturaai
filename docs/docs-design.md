# Documentation reader

## Purpose and structure
An operated reference surface for developers, not an API marketing landing page.
Both public entry points share one reader: /docs opens the introduction;
/api-docs (the main site navigation destination) opens the quickstart.

Order: search/grouped navigation → page title → anchored sections → language
examples and schemas → adjacent-page navigation. The phone replaces the rail
with the existing Radix Sheet, and exposes the TOC in a native disclosure.

## Direction and references
Mood: calm, precise, approachable.
Considered: marketing catalogue (rejected: makes examples hard to find),
dense three-pane API console (rejected: overwhelms phones), focused copper
reference reader (chosen).

- Pictura voice studio direction (PR #63, read-only): existing copper tokens,
  fill-based surfaces, DM Sans, Space Mono, progressive disclosure.
- Stripe's API reference pattern: stable grouped rail, endpoint methods next
  to names, explicit authentication, copyable examples.
- MDN's reference reading pattern: readable measure, local TOC, native anchor
  destinations, semantic headings, predictable previous/next navigation.
- Deliberate deviation: no live request console or key input inside docs;
  link to the existing playground rather than encourage accidental paid calls.

## Attribute sheet
Existing globals.css colors and PicturaLogo, unchanged. 4px spacing rhythm.
Desktop: 256px navigation / fluid reading column / 216px TOC.
Main measure max 880px with 48px inset; phone 20px inset.
Type: 12px metadata/code, 13px navigation, 15/16px prose, 20px H2,
36px H1 (32px phone). Rounded fills without card strokes; square divider rules.
Code's inverse surface is derived from existing foreground/background tokens.
Language tabs and sheets reuse existing Radix primitives. Focus rings use primary.

## Source accuracy
Endpoint schemas come directly from docs/api-reference/openapi.json, served by
/api/docs/openapi. All nine POST operations checked against their actual handlers.
Corrected voice session authentication, video accepted/returned fields, batch
width/height/style alias and upload constraints. No API handler behavior changed.
The new reader intentionally drops old unsourced version switches, MCP actions,
local-only feedback, invented changelog, fake metrics and decorative illustrations.
Pricing stays owned by /pricing and /models, rather than duplicated fixed rates.
The existing DM Sans and Space Mono families are self-hosted with their OFL
licenses for reliable rendering without runtime font-service requests.

## Limits
Examples are templates, never live responses. The docs make no paid requests.
No production login or provider generation exercised during this redesign.

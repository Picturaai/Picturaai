# Developer dashboard

## Purpose and information order
Repeat-use app surface: inspect account balance and monthly volume → inspect
recorded API activity → manage keys → make the next request. On phones,
balance and the two key stats lead; on desktop, activity is the wide working
column and onboarding / code are the narrower reference column.

## References and direction
Mood: calm, credible, ready to build.
Considered a dense operations console (too much on a phone), a model catalogue
(obscures account tasks), and a copper workbench (chosen).

- Existing Pictura voice-studio direction in PR #63: warm neutral grounds,
  copper actions, fill-separated surfaces, progressive disclosure.
- Stripe's developer-console pattern: useful account summaries and key actions
  before reference material, exact rather than decorative telemetry.
- Linear's app hierarchy: compact navigation, quiet metadata, explicit focus.

Deliberate deviation: a dark balance surface anchors the prepaid account state;
there is no marketing illustration, invented status badge or ornamental curve.

## Attribute sheet
Use existing `app/globals.css` tokens only: DM Sans / Space Mono stacks;
background → card → secondary for surface levels; primary for copper signal.
4px spacing rhythm, 16px phone canvas / 32px desktop canvas.
12px metadata, 14px working copy, 16px section title, 24/32px primary numbers.
24px work surfaces, 12px internal controls, pill main actions.
Surfaces separate by fill and a 5%-foreground soft shadow, not outlined cards.
44px principal targets, primary focus outline.

## Data contracts and intentional limits
Dashboard totals are calendar-month counts from `/api/developers/dashboard`
(`api_usage`). Activity uses `/api/developers/analytics` (`usage_analytics`):
overview, daily_usage and recent_requests. These are distinct existing sources,
not synthetic subdivisions of monthly totals, so they may not reconcile.
Recent requests are explicitly labelled across all dates, matching that API.
No invented cache hit rate, category split, release timeline or model claims.
Only key name is accepted by the create route: do not expose pretend permission,
ownership, expiry or job selectors. Existing keys remain masked.
Browser-only workspace labels and budget reminders are labelled as local; they
do not isolate account data or enforce spend limits.

Billing/profile/logout paths are preserved. No payment was initiated. Alerts,
playground, analytics, gallery and compare implementations are out of scope.
Visual proof intercepts session, dashboard and analytics responses with
synthetic fixtures because the live database is unavailable. No paid API calls.

# Lip sync — portrait + speech

## Enable only after confirming pricing

This feature is **off by default**. Add `LIP_SYNC_FAL_KEY` on the server to
opt in. It is a fal API key; an existing `FAL_KEY` can be reused as the value,
but `FAL_KEY` alone does not enable lip sync. The capability endpoint reports
only a boolean, clip limits and credit cost, never the key.

**Owner confirmation required:** the initial price is a placeholder, matching
the existing `picturagen-v2.5` numeric credit rate (currently 10 per clip).
It is not a claim about fal's price or a sustainable margin. Confirm the
cost/margin and duration limit before adding the key.

The app also needs its existing `DATABASE_URL`, developer authentication,
`developers.credits_balance`, `api_usage`, `credit_transactions` and
`user_sessions` tables. `lip_sync_jobs` and its one-active-job index are created
using the same lazy, idempotent migration pattern as the existing rate limiter.
No deployment environment or database was modified by this change.

## Provider choice and verified HTTP contract

Existing providers in the codebase:
- Video: Alibaba/DashScope (`ALIBABA_API_KEY`, `DASHSCOPE_API_KEY`,
  `ALIBABA_DASHSCOPE_API_KEY`), currently using the international endpoint.
- Images/utilities: fal (`FAL_KEY`), Replicate (`REPLICATE_API_TOKEN`,
  plus an older `REPLICATE_API_KEY` path), and other image-only providers.
- Speech: Fish Audio (`FISH_AUDIO_API_KEY`).

Chosen: **fal Kling AI Avatar v2 Standard**. fal is already integrated and its
supported avatar endpoint takes precisely a portrait plus existing speech.
Alibaba `wan2.2-s2v` also supports this, but its current documentation requires
a China (Beijing) key/endpoint, unlike the existing international video setup.
InfiniTalk was not selected because fal currently marks it unsupported.

Checked 2026-12-08:
- [Kling avatar API + input/output schema](https://fal.ai/models/fal-ai/kling-video/ai-avatar/v2/standard/api)
- [Kling HTTP reference](https://fal.ai/docs/model-api-reference/video-generation-api/kling-video-ai-avatar-v2)
- [Queue lifecycle and HTTP URLs](https://fal.ai/docs/documentation/model-apis/inference/queue)
- [Status contract](https://fal.ai/docs/api-reference/inference-api/queue/status)
- [Alibaba speech-to-video regional requirements](https://www.alibabacloud.com/help/en/model-studio/wan-s2v-api)

Submit `POST https://queue.fal.run/fal-ai/kling-video/ai-avatar/v2/standard`,
with `Authorization: Key <key>` and JSON:

```json
{
  "image_url": "data:image/png;base64,...",
  "audio_url": "data:audio/wav;base64,...",
  "enable_safety_checker": true
}
```

The response contains `request_id`. Status and result URLs use **owner/app**
(`fal-ai/kling-video`), not the full endpoint path:
- `GET https://queue.fal.run/fal-ai/kling-video/requests/{id}/status`
- `GET https://queue.fal.run/fal-ai/kling-video/requests/{id}`

Status is `IN_QUEUE`, `IN_PROGRESS` or `COMPLETED`. A failed/cancelled request
can also be `COMPLETED`: the result endpoint is authoritative and may return
HTTP 422. Success has `{ "video": { "url": "https://…fal.media/….mp4" } }`
and may include duration. Neither a fixed resolution nor a completion
percentage is invented.

## User flow and design

This is an operated app surface. Mood and hierarchy inherit #63's focused
copper workbench, DM Sans, existing colour tokens, fills and 4px rhythm.
No palette, logo, global CSS or existing studio redesign changes.

Content structure:
1. Image & Video shows **Lip sync** only after the server confirms setup.
2. Dedicated work surface: portrait → speech → rights consent → generation.
3. Speech can be uploaded or selected from actual TTS/clone history in the
   current workspace. No starter/sample entries without real audio are offered.
4. Queue/processing states lead to the existing player and download modal.
5. A saved job recovers when the user returns or reloads. A transient status
   outage is retryable and is not called a failed generation.

Inputs: one JPG/PNG/WebP portrait plus a 1–30 second MP3/WAV speech clip,
under 4 MB combined. This application limit stays under Vercel's request
body limit after multipart framing. The server bounds the body while reading,
checks image signatures, parses actual audio metadata, checks duration and
requires rights/third-party-processing consent. Uploaded URLs are not accepted,
avoiding server-side URL-fetch/SSRF paths. Files are sent as data URIs to fal
and are not saved in the app's public storage or job table.

Portrait input is supported. Dubbing an existing video is intentionally not
offered. Publicly hosted talking-video results are provider URLs (as with
other provider-hosted outputs); download promptly. No app-side video copy or
retention guarantee is made.

## Durable jobs, credits and retries

- Authenticated developer session/bearer token required.
- Existing video daily-limit helper (2/day), keyed by authenticated account
  for lip sync, plus short submission/poll rate limits.
- One active job per account enforced by a database partial unique index.
- Client UUID is an idempotency key. A duplicate never submits or charges again.
- One SQL statement reserves the job and debits `developers.credits_balance`
  only if sufficient. Constraint conflicts roll back the debit.
- Completion records existing `api_usage`/`credit_transactions` reporting
  best-effort, without deducting again.
- A confirmed provider rejection/failure refunds the reserved credits exactly
  once in the same statement as the terminal status transition.
- A network/5xx submission failure is ambiguous: it may already have started
  a paid render. Mark it `unknown`, retain the reservation and prevent a second
  submission. The UI asks for support with the job ID, rather than silently
  retrying or falsely claiming a refund.
- A transient poll outage, 401 after key rotation, or 429 never refunds an
  otherwise-running provider job. Client polling stops after 15 minutes;
  **Check saved status** resumes recovery without a new render.

### Operator reconciliation (rare ambiguous/crashed submissions)

If a job remains `submitting` after a function interruption, or `unknown`
after an uncertain network response, use the job ID and creation time to
check fal's request history. Do not delete the row and blindly retry.

If a provider request is found, save its request ID and set status to `queued`
so ordinary polling can recover it. If confirmed not accepted, invoke the
same atomic failed-transition/refund operation (`failLipSyncJob`) once.
Never refund an unverified paid request or put a key in a support message.
There is no webhook/automatic orphan reconciler in this increment.

## Verification and limits

No live fal/Fish call, paid API request, secret addition or production database
write was made. Provider HTTP is mocked. New route tests exercise real
multipart parsing and real WAV metadata, not client-reported duration.
Credit tests run the actual SQL in embedded PostgreSQL (PGlite), including
atomic insufficient-balance protection, duplicate IDs, concurrent active-job
conflicts, ownership isolation, once-only usage and refunds.

The browser harness exercises real app controls at 390px/1280px with a
synthetic session and intercepted provider results, including uploaded and
generated speech, queued/success/failure states, download, recovery, consent
and the unconfigured gate. Its local fixture video is not a provider sample
or proof of output quality.

Unchecked until the owner enables a key: live account access/model permission,
provider quality/timing, actual debit price, real customer authentication and
production database permissions/schema. Baseline repository test/type/lint
failures are recorded in the PR rather than fixed outside this scope.

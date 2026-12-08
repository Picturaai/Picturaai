export type MintlifyTabId = 'guides' | 'api-reference' | 'sdks-models' | 'changelog'

export type DocCodeLang = 'curl' | 'typescript' | 'python' | 'go' | 'nextjs'

export interface DocCodeExample {
  lang: DocCodeLang
  label: string
  code: string
}

export interface DocParamRow {
  name: string
  type: string
  required?: boolean
  defaultVal?: string
  enumValues?: string[]
  description: string
}

export interface DocCardItem {
  title: string
  description: string
  badge?: string
  targetSlug?: string
  href?: string
  icon: 'image' | 'video' | 'mic' | 'code' | 'key' | 'lock' | 'layers' | 'terminal'
}

export interface DocStepItem {
  title: string
  description: string
  code?: string
  lang?: string
}

export interface DocAccordionItem {
  title: string
  body: string
}

export interface DocChangelogEntry {
  version: string
  date: string
  tag: string
  headline: string
  highlights: string[]
}

export interface DocPlaygroundField {
  name: string
  label: string
  type: 'text' | 'textarea' | 'select' | 'number'
  required?: boolean
  defaultValue: string
  options?: string[]
  placeholder?: string
  description: string
}

export interface DocResponseExample {
  status: number
  label: string
  body: string
}

export interface DocEndpointPlayground {
  method: 'GET' | 'POST'
  path: string
  contentType: 'application/json' | 'multipart/form-data'
  requiresAuth: boolean
  isBinaryAudio?: boolean
  fields: DocPlaygroundField[]
  responseExamples: DocResponseExample[]
}

export interface DocSectionBlock {
  id: string
  heading: string
  paragraphs?: string[]
  callout?: {
    kind: 'tip' | 'warning' | 'info'
    title: string
    body: string
  }
  cards?: DocCardItem[]
  steps?: DocStepItem[]
  accordions?: DocAccordionItem[]
  bullets?: string[]
  codeExamples?: DocCodeExample[]
  params?: DocParamRow[]
  table?: {
    headers: string[]
    rows: string[][]
  }
  changelogEntries?: DocChangelogEntry[]
  responseJson?: string
}

export interface MintlifyDocPage {
  slug: string
  mdxPath: string
  tab: MintlifyTabId
  group: string
  title: string
  description: string
  badge?: string
  method?: 'GET' | 'POST'
  endpoint?: string
  playground?: DocEndpointPlayground
  sections: DocSectionBlock[]
}

export const DOC_TABS: { id: MintlifyTabId; label: string }[] = [
  { id: 'guides', label: 'Guides' },
  { id: 'api-reference', label: 'API Reference' },
  { id: 'sdks-models', label: 'SDKs & Models' },
  { id: 'changelog', label: 'Changelog' },
]

export const MINTLIFY_DOC_PAGES: MintlifyDocPage[] = [
  {
    slug: 'index',
    mdxPath: 'docs/index.mdx',
    tab: 'guides',
    group: 'Get Started',
    title: 'Introduction',
    badge: 'v2.5',
    description:
      "Build production visual, video, audio, and human-verification workflows with Pictura's unified REST platform.",
    sections: [
      {
        id: 'overview',
        heading: 'Platform Overview',
        paragraphs: [
          'Pictura unifies photorealistic image generation, PicturaGen v2.5 animated & cinematic HD video rendering, Pictura Voice S3 Pro real-time speech synthesis, instant voice cloning, speech-to-text transcription, and automated PicturaCAPTCHA behind clean HTTPS endpoints.',
          'Every model runs under Pictura-managed routing with deterministic response envelopes, zero third-party SDK lock-in, and prepaid credit metering.',
        ],
        callout: {
          kind: 'tip',
          title: 'Starter Credits Included',
          body: 'New developer accounts automatically receive $15 (₦23,250 NGN equivalent, auto-localized to your country) in free starter credits — covering 23,250 images on pi-1.0 (₦1/img), 7,750 images on pi-1.5-turbo (₦3/img), or 4,650 audio generations (₦5/audio).',
        },
        cards: [
          {
            title: 'Quickstart in 2 Minutes',
            description: 'Configure your Bearer key and send your first image generation call from Next.js, TypeScript, Python, or Go.',
            badge: 'Start here',
            targetSlug: 'quickstart',
            icon: 'terminal',
          },
          {
            title: 'Pictura Image Models',
            description: 'Compare pi-1.5-turbo, pi-2.0-pro, pi-atelier, and pi-1.0 for latency, typography precision, and visual style.',
            badge: '4 models',
            targetSlug: 'models',
            icon: 'image',
          },
          {
            title: 'PicturaGen v2.5 Video',
            description: 'Render smooth 1280×720 24fps animated and cinematic clips from a single natural-language prompt.',
            badge: 'New',
            targetSlug: 'video-api',
            icon: 'video',
          },
          {
            title: 'Pictura Voice S3 Pro',
            description: 'Stream lifelike speech with inline emotion tags, 15-second voice cloning, and timestamped transcription.',
            badge: 'Audio',
            targetSlug: 'voice-api',
            icon: 'mic',
          },
        ],
      },
      {
        id: 'base-url',
        heading: 'Base URL & Core Surfaces',
        paragraphs: [
          'All production API routes are served over HTTPS at https://picturaai.sbs with strict JSON payloads and binary audio/video streaming.',
        ],
        table: {
          headers: ['Surface', 'Route', 'Model Family', 'Purpose'],
          rows: [
            ['Image Generation', 'POST /api/v1/generate', 'pi-1.5-turbo · pi-2.0-pro · pi-atelier', 'High-resolution text-to-image synthesis'],
            ['Batch Jobs', 'POST /api/v1/batch', 'pi-1.5-turbo · pi-2.0-pro', 'Asynchronous multi-prompt pipelines'],
            ['Video Synthesis', 'POST /api/generate/video', 'picturagen-v2.5', '1280×720 HD animated & cinematic video'],
            ['Voice Synthesis', 'POST /api/voice/tts', 's3-pro · s2.1-pro · s1', 'Real-time expressive speech & cloning'],
            ['Machine Index', 'GET /llms.txt', 'OpenAPI 3.1', 'Structured index for coding agents & MCP'],
          ],
        },
      },
      {
        id: 'architecture-faq',
        heading: 'Architecture & Reliability',
        accordions: [
          {
            title: 'How does automatic failover protect my uptime?',
            body: 'Requests routed to pi-1.5-turbo, pi-2.0-pro, and pi-atelier automatically fail over across isolated Pictura compute pools if a single render node degrades. Failed calls never deduct credits.',
          },
          {
            title: 'Can I load Pictura docs directly into AI coding tools?',
            body: 'Yes. Use the Contextual Actions dropdown at the top of any page to copy clean Markdown, fetch /llms.txt, copy the MCP server endpoint, or download the full OpenAPI 3.1 specification.',
          },
          {
            title: 'Are generated images and videos watermark-free on API plans?',
            body: 'All authenticated REST API image outputs from /api/v1/generate and /api/v1/batch are delivered clean and watermark-free over CDN URLs.',
          },
        ],
      },
    ],
  },
  {
    slug: 'quickstart',
    mdxPath: 'docs/quickstart.mdx',
    tab: 'guides',
    group: 'Get Started',
    title: 'Quickstart',
    description: 'Configure your server key and ship your first Pictura image or video request in under two minutes.',
    sections: [
      {
        id: 'steps',
        heading: 'Integration Checklist',
        steps: [
          {
            title: 'Generate a Pictura API key',
            description:
              'Sign in to your Developer Dashboard, create a key prefixed with pic_, and copy it once. Keys are hashed server-side and never displayed again.',
          },
          {
            title: 'Store the key in server environment variables',
            description:
              'Add PICTURA_API_KEY to .env.local or your deployment secret manager. Never expose keys in browser bundles or NEXT_PUBLIC_ variables.',
            code: `PICTURA_API_KEY=pic_live_xxxxxxxxxxxxxxxx`,
            lang: '.env.local',
          },
          {
            title: 'Send your first POST /api/v1/generate call',
            description:
              'Call Pictura from a Next.js Route Handler, Express server, or Python worker using standard fetch or requests — no mandatory SDK needed.',
          },
        ],
      },
      {
        id: 'first-request',
        heading: 'Ready-to-Run Examples',
        paragraphs: [
          'Choose your preferred stack below. Every response returns a CDN URL, pixel dimensions, and updated credit balance.',
        ],
        codeExamples: [
          {
            lang: 'typescript',
            label: 'TypeScript',
            code: `const res = await fetch("https://picturaai.sbs/api/v1/generate", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "pi-1.5-turbo",
    prompt: "Warm travertine courtyard pavilion at golden hour, editorial photography",
    size: "1024x1024",
    style: "photorealistic",
  }),
});

if (!res.ok) throw new Error(\`Pictura API error: \${res.status}\`);
const data = await res.json();
console.log(data.url);`,
          },
          {
            lang: 'nextjs',
            label: 'Next.js Route',
            code: `import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { prompt, model = "pi-1.5-turbo" } = await req.json();

  const upstream = await fetch("https://picturaai.sbs/api/v1/generate", {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, prompt, size: "1024x1024" }),
  });

  return NextResponse.json(await upstream.json(), { status: upstream.status });
}`,
          },
          {
            lang: 'python',
            label: 'Python',
            code: `import os
import requests

response = requests.post(
    "https://picturaai.sbs/api/v1/generate",
    headers={
        "Authorization": f"Bearer {os.environ['PICTURA_API_KEY']}",
        "Content-Type": "application/json",
    },
    json={
        "model": "pi-1.5-turbo",
        "prompt": "Warm travertine courtyard pavilion at golden hour, editorial photography",
        "size": "1024x1024",
    },
    timeout=60,
)
response.raise_for_status()
print(response.json()["url"])`,
          },
          {
            lang: 'go',
            label: 'Go',
            code: `package main

import (
  "bytes"
  "fmt"
  "io"
  "net/http"
  "os"
)

func main() {
  payload := []byte(\`{"model":"pi-1.5-turbo","prompt":"Warm travertine courtyard pavilion at golden hour","size":"1024x1024"}\`)
  req, _ := http.NewRequest("POST", "https://picturaai.sbs/api/v1/generate", bytes.NewBuffer(payload))
  req.Header.Set("Authorization", "Bearer "+os.Getenv("PICTURA_API_KEY"))
  req.Header.Set("Content-Type", "application/json")

  res, err := http.DefaultClient.Do(req)
  if err != nil {
    panic(err)
  }
  defer res.Body.Close()
  body, _ := io.ReadAll(res.Body)
  fmt.Println(string(body))
}`,
          },
          {
            lang: 'curl',
            label: 'cURL',
            code: `curl -X POST "https://picturaai.sbs/api/v1/generate" \\
  -H "Authorization: Bearer $PICTURA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "pi-1.5-turbo",
    "prompt": "Warm travertine courtyard pavilion at golden hour, editorial photography",
    "size": "1024x1024"
  }'`,
          },
        ],
      },
    ],
  },
  {
    slug: 'authentication',
    mdxPath: 'docs/authentication.mdx',
    tab: 'guides',
    group: 'Get Started',
    title: 'Authentication',
    description: 'Authenticate server-to-server requests with Bearer API keys, key rotation, and scoped access.',
    sections: [
      {
        id: 'bearer-header',
        heading: 'Bearer Token Header',
        paragraphs: [
          'Pass your Pictura API key in the Authorization header on every authenticated request. Keys begin with pic_ and can be rotated instantly in your Developer Dashboard with zero downtime.',
        ],
        codeExamples: [
          {
            lang: 'curl',
            label: 'HTTP Header',
            code: `Authorization: Bearer pic_live_your_secret_key`,
          },
        ],
        callout: {
          kind: 'warning',
          title: 'Never Ship Secret Keys to Browsers',
          body: 'Keep PICTURA_API_KEY strictly on your backend or serverless route handlers. Browser-side requests must never embed secret Bearer keys.',
        },
      },
      {
        id: 'endpoint-access',
        heading: 'Access Matrix',
        table: {
          headers: ['Endpoint', 'Auth Requirement', 'Rate Limit', 'Billing'],
          rows: [
            ['GET /api/v1/models', 'Public (none)', '120 req/min', 'Free (auto-localized)'],
            ['POST /api/v1/generate', 'Bearer pic_... required', '60 req/min', 'pi-1.0: ₦1 · pi-1.5: ₦3'],
            ['POST /api/v1/batch', 'Bearer pic_... required', '20 jobs/min', 'Per-model rate × count'],
            ['POST /api/generate/video', 'Session or Bearer key', '15 req/min', '₦10 / HD clip'],
            ['POST /api/voice/*', 'Authenticated session / server key', '60 req/min', '₦5 / audio'],
          ],
        },
      },
    ],
  },
  {
    slug: 'models',
    mdxPath: 'docs/models.mdx',
    tab: 'guides',
    group: 'Platform Capabilities',
    title: 'Models Guide',
    badge: 'Pictura Family',
    description: 'Complete model catalog covering Pictura image, video, audio, and expressive voice engines.',
    sections: [
      {
        id: 'image-models',
        heading: 'Production Image Models',
        paragraphs: [
          'Select the Pictura model identifier tailored to your latency budget, typography precision, and visual art direction.',
        ],
        table: {
          headers: ['Model ID', 'Display Name', 'Best For', 'Resolution', 'Latency', 'Cost'],
          rows: [
            ['pi-1.0', 'Pictura pi-1.0', 'Foundational balanced framing & high-volume workflows', '256–1024 px', '4–6s', '₦1 ($0.0006)'],
            ['pi-1.5-turbo', 'Pictura pi-1.5 Turbo', 'Flagship photorealism, studio products & 2x faster inference', '256–2048 px', '2–5s', '₦3 ($0.0019)'],
            ['pi-2.0-pro', 'Pictura pi-2.0 Pro', 'Precision in-image typography, packaging & posters', '256–2048 px', '4–7s', '₦4 ($0.0026)'],
            ['pi-atelier', 'Pictura Atelier', 'Painterly editorial illustration, gouache & concept art', '256–2048 px', '4–8s', '₦3 ($0.0019)'],
          ],
        },
      },
      {
        id: 'video-audio-models',
        heading: 'Video, Voice & Audio Engines',
        table: {
          headers: ['Model ID', 'Modality', 'Specifications', 'Route'],
          rows: [
            ['picturagen-v2.5', 'Text-to-Video', '1280×720 HD · 24fps · 5–15s animated & cinematic motion', 'POST /api/generate/video'],
            ['s3-pro', 'Text-to-Speech', 'Flagship expressive speech with inline emotion cues', 'POST /api/voice/tts'],
            ['s2.1-pro', 'Text-to-Speech', 'Low-latency conversational streaming', 'POST /api/voice/tts'],
            ['transcribe-2-pro', 'Speech-to-Text', 'Word & segment timestamps across 30+ languages', 'POST /api/voice/stt'],
            ['picturasound-v1', 'Music & Audio (Beta)', '44.1 kHz stereo tracks with BPM control (60–180)', 'POST /api/v1/audio/generate'],
          ],
        },
      },
      {
        id: 'model-selection-tips',
        heading: 'Choosing the Right Model',
        accordions: [
          {
            title: 'When should I pick pi-2.0-pro over pi-1.5-turbo?',
            body: 'Choose pi-2.0-pro whenever your prompt includes brand lettering, storefront signs, book covers, UI mockups, or exact layout hierarchy. Use pi-1.5-turbo for fast editorial photography and product renders.',
          },
          {
            title: 'What distinguishes pi-atelier?',
            body: 'pi-atelier is tuned for hand-painted architectural gouache, botanical illustration, storybook art, and expressive gallery palettes without photographic grain.',
          },
        ],
      },
    ],
  },
  {
    slug: 'video-api',
    mdxPath: 'docs/video-api.mdx',
    tab: 'guides',
    group: 'Platform Capabilities',
    title: 'PicturaGen Video API',
    badge: 'v2.5',
    description: 'Synthesize smooth 1280×720 animated and cinematic HD video clips directly from text prompts.',
    sections: [
      {
        id: 'video-overview',
        heading: 'Animated & Cinematic Video Synthesis',
        paragraphs: [
          'PicturaGen v2.5 generates 1280×720 HD video at 24fps with coherent lighting, smooth camera tracking, and stylized animation support — including 2D hand-painted worlds, automotive twilight shots, and architectural flythroughs.',
        ],
        bullets: [
          'Native 16:9 (1280×720), 9:16 vertical reel, and 1:1 square formats.',
          'Camera motion directives: slow dolly-in, orbital drone pan, low tracking shot, or handheld parallax.',
          'Consistent seed support so creative teams can iterate on framing and pacing.',
        ],
      },
      {
        id: 'video-workflow',
        heading: 'Rendering Your First Clip',
        steps: [
          {
            title: 'Compose a motion-first prompt',
            description:
              'Describe the subject, lighting mood, art direction (e.g., hand-painted 2D animation or cinema lens), and camera movement in 1–3 concise sentences.',
          },
          {
            title: 'POST to /api/generate/video',
            description:
              'Send your prompt, desired duration (5–15 seconds), and aspectRatio. PicturaGen returns a streamable MP4 URL and poster frame.',
            code: `curl -X POST "https://picturaai.sbs/api/generate/video" \\
  -H "Content-Type: application/json" \\
  -d '{
    "prompt": "Hand-painted 2D animated floating island city at golden hour, brass airship gliding slowly past waterfalls, studio anime lighting",
    "duration": 6,
    "aspectRatio": "16:9",
    "style": "animated"
  }'`,
            lang: 'bash',
          },
        ],
      },
    ],
  },
  {
    slug: 'voice-api',
    mdxPath: 'docs/voice-api.mdx',
    tab: 'guides',
    group: 'Platform Capabilities',
    title: 'Voice API',
    badge: 'S3 Pro',
    description: 'Synthesize expressive speech, clone voices from 15-second clips, and transcribe audio in real time.',
    sections: [
      {
        id: 'voice-overview',
        heading: 'Pictura Voice S3 Pro Architecture',
        paragraphs: [
          'Pictura Voice provides studio-grade neural speech synthesis, instant zero-shot cloning, and timestamped transcription through unified REST endpoints. Choose s3-pro for flagship emotional range, s2.1-pro for rapid conversational agents, or s1 for lightweight synthesis.',
        ],
        bullets: [
          'POST /api/voice/tts — Streams MP3, WAV, or Opus audio with inline emotion tags.',
          'POST /api/voice/clone — Trains a private voice referenceId from a 15–30s clip.',
          'POST /api/voice/stt — Transcribes audio up to 15 MB with timestamps via transcribe-2-pro.',
        ],
      },
      {
        id: 'emotion-tags',
        heading: 'Inline Emotion & Delivery Tags',
        paragraphs: [
          'Place expressive cues inline anywhere in your script: (happy), (calm), (excited), (empathetic), (whisper), (dramatic), (sigh), and (laughing).',
        ],
        codeExamples: [
          {
            lang: 'typescript',
            label: 'TypeScript',
            code: `const res = await fetch("https://picturaai.sbs/api/voice/tts", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    text: "Welcome to Pictura Voice. (excited) Every pause lands naturally — (whisper) even in a quiet whisper.",
    model: "s3-pro",
    format: "mp3",
    speed: 1.0,
  }),
});
const audioBuffer = await res.arrayBuffer();`,
          },
          {
            lang: 'curl',
            label: 'cURL',
            code: `curl -X POST "https://picturaai.sbs/api/voice/tts" \\
  -H "Content-Type: application/json" \\
  -d '{
    "text": "Five seconds is easy. (calm) Five minutes is the real test.",
    "model": "s3-pro",
    "format": "mp3",
    "speed": 1.0
  }' --output narration.mp3`,
          },
          {
            lang: 'python',
            label: 'Python',
            code: `import requests

res = requests.post(
    "https://picturaai.sbs/api/voice/tts",
    json={
        "text": "Five seconds is easy. (calm) Five minutes is the real test.",
        "model": "s3-pro",
        "format": "mp3",
        "speed": 1.0,
    },
    timeout=45,
)
open("narration.mp3", "wb").write(res.content)`,
          },
        ],
      },
    ],
  },
  {
    slug: 'captcha',
    mdxPath: 'docs/captcha.mdx',
    tab: 'guides',
    group: 'Platform Capabilities',
    title: 'PicturaCAPTCHA',
    description: 'Drop-in privacy-first bot protection with automatic silent verification and one-time replay tokens.',
    sections: [
      {
        id: 'captcha-flow',
        heading: 'Two-Step Automatic Verification',
        paragraphs: [
          'PicturaCAPTCHA verifies human sessions automatically without disruptive crosswalk puzzles and binds a single-use cryptographic token verified on your backend.',
        ],
        steps: [
          {
            title: 'Mount the SmartCaptcha component',
            description: 'Drop <SmartCaptcha /> inside any signup, login, or checkout form to automatically mint a verified token.',
            code: `<SmartCaptcha onVerify={(token) => setCaptchaToken(token)} />`,
            lang: 'tsx',
          },
          {
            title: 'Verify and consume once on your server',
            description: 'Validate the submitted captchaToken server-side before creating accounts or consuming paid API credits.',
            code: `const check = await verifyAndConsumeCaptchaToken(body.captchaToken)
if (!check.valid) return NextResponse.json({ error: 'Verification failed' }, { status: 400 })`,
            lang: 'ts',
          },
        ],
      },
    ],
  },
  {
    slug: 'api-reference/introduction',
    mdxPath: 'docs/api-reference/introduction.mdx',
    tab: 'api-reference',
    group: 'Overview',
    title: 'API Introduction',
    description: 'Base URL, authentication headers, rate limits, and credit multipliers for Pictura REST v1 & v2.5.',
    sections: [
      {
        id: 'conventions',
        heading: 'Request Conventions',
        paragraphs: [
          'All JSON endpoints accept application/json payloads encoded in UTF-8 and return deterministic JSON objects containing success: true on 2xx responses.',
          'Every API Reference endpoint page includes an interactive Try It console on the right — edit parameters, paste your key, generate live SDK snippets, and send real requests directly from the docs.',
        ],
      },
      {
        id: 'credit-rates',
        heading: 'Endpoint Credit Rates',
        table: {
          headers: ['Endpoint', 'Operation', 'Multiplier', 'USD', 'NGN'],
          rows: [
            ['POST /api/v1/generate (pi-1.0)', 'Foundational image generation', '1.0×', '$0.0006', '₦1'],
            ['POST /api/v1/generate (pi-1.5-turbo)', 'Flagship photorealism & studio', '3.0×', '$0.0019', '₦3'],
            ['POST /api/v1/generate (pi-2.0-pro)', 'Precision typography & layout', '4.0×', '$0.0026', '₦4'],
            ['POST /api/v1/batch', 'Batch image job', 'Per model × count', '$0.0006–$0.0026 / img', '₦1–₦4 / img'],
            ['POST /api/generate/video', 'PicturaGen v2.5 HD Video', '10.0×', '$0.0065', '₦10'],
            ['POST /api/v1/audio/generate', 'Pictura Audio & Voice', '5.0×', '$0.0032', '₦5'],
            ['POST /api/v1/upscale', '2×–4× upscale', '1.0×', '$0.0006', '₦1'],
            ['POST /api/v1/remove-background', 'Transparent PNG cutout', '1.0×', '$0.0006', '₦1'],
            ['POST /api/v1/enhance-prompt', 'Prompt expansion', '0.5×', '$0.0003', '₦0.50'],
          ],
        },
      },
    ],
  },
  {
    slug: 'api-reference/errors',
    mdxPath: 'docs/api-reference/errors.mdx',
    tab: 'api-reference',
    group: 'Overview',
    title: 'Errors & Status Codes',
    description: 'Standardized error envelopes, machine-readable codes, and retry guidance.',
    sections: [
      {
        id: 'error-envelope',
        heading: 'Standard Error Envelope',
        paragraphs: [
          'Every non-2xx response returns success: false, a human-readable error message, and a stable machine code.',
        ],
        responseJson: JSON.stringify(
          {
            success: false,
            error: 'Insufficient credits',
            code: 'insufficient_credits',
            required: 0.3,
            available: 0,
            currency: 'USD',
          },
          null,
          2
        ),
      },
      {
        id: 'status-table',
        heading: 'HTTP Status Reference',
        table: {
          headers: ['Status', 'Code', 'Resolution'],
          rows: [
            ['400', 'missing_prompt / invalid_dimensions', 'Ensure prompt is 1–2,000 chars and dimensions are 256–2048 px.'],
            ['401', 'unauthorized / invalid_key', 'Send Authorization: Bearer pic_... with an active key.'],
            ['402', 'insufficient_credits', 'Top up prepaid credits inside /developers/dashboard.'],
            ['429', 'rate_limited', 'Back off for retryAfterSec seconds before retrying.'],
            ['502', 'render_unavailable', 'Retry with exponential backoff; failed calls never deduct credits.'],
          ],
        },
      },
    ],
  },
  {
    slug: 'api-reference/endpoint/generate',
    mdxPath: 'docs/api-reference/endpoint/generate.mdx',
    tab: 'api-reference',
    group: 'Image & Video',
    title: 'Generate Image',
    method: 'POST',
    endpoint: '/api/v1/generate',
    description:
      'Generate a high-resolution image from a natural-language prompt across pi-1.5-turbo, pi-2.0-pro, pi-atelier, and pi-1.0.',
    playground: {
      method: 'POST',
      path: '/api/v1/generate',
      contentType: 'application/json',
      requiresAuth: true,
      fields: [
        {
          name: 'prompt',
          label: 'prompt',
          type: 'textarea',
          required: true,
          defaultValue: 'Warm travertine courtyard pavilion at golden hour, architectural editorial photography',
          placeholder: 'Describe the scene, lighting, and lens...',
          description: 'Natural-language description (1–2,000 chars).',
        },
        {
          name: 'model',
          label: 'model',
          type: 'select',
          defaultValue: 'pi-1.5-turbo',
          options: ['pi-1.5-turbo', 'pi-2.0-pro', 'pi-atelier', 'pi-1.0'],
          description: 'Pictura image model identifier.',
        },
        {
          name: 'size',
          label: 'size',
          type: 'select',
          defaultValue: '1024x1024',
          options: ['1024x1024', '1280x720', '720x1280', '1536x1024'],
          description: 'Output WIDTHxHEIGHT between 256 and 2048 px.',
        },
        {
          name: 'style',
          label: 'style',
          type: 'select',
          defaultValue: 'photorealistic',
          options: ['photorealistic', 'editorial', 'minimalist', 'gouache', 'none'],
          description: 'Optional art-direction preset.',
        },
      ],
      responseExamples: [
        {
          status: 200,
          label: '200 OK',
          body: JSON.stringify(
            {
              success: true,
              id: 'img_1733529100_a4f2c9',
              url: 'https://cdn.picturaai.sbs/pictura/api-v1/img_a4f2c9.png',
              model: 'pi-1.5-turbo',
              width: 1024,
              height: 1024,
              credits_used: 0.3,
              credits_remaining: 14.7,
            },
            null,
            2
          ),
        },
        {
          status: 401,
          label: '401 Unauthorized',
          body: JSON.stringify(
            {
              success: false,
              error: 'Missing or invalid Bearer API key',
              code: 'unauthorized',
            },
            null,
            2
          ),
        },
        {
          status: 429,
          label: '429 Rate Limit',
          body: JSON.stringify(
            {
              success: false,
              error: 'Rate limit exceeded. Retry shortly.',
              code: 'rate_limited',
              retryAfterSec: 12,
            },
            null,
            2
          ),
        },
      ],
    },
    sections: [
      {
        id: 'body-params',
        heading: 'Body Parameters',
        params: [
          { name: 'prompt', type: 'string', required: true, description: 'Natural-language description (1–2,000 chars).' },
          {
            name: 'model',
            type: 'string',
            defaultVal: '"pi-1.5-turbo"',
            enumValues: ['pi-1.5-turbo', 'pi-2.0-pro', 'pi-atelier', 'pi-1.0'],
            description: 'Pictura image model identifier.',
          },
          { name: 'size', type: 'string', defaultVal: '"1024x1024"', description: 'Shorthand WIDTHxHEIGHT between 256 and 2048 px.' },
          { name: 'style', type: 'string', defaultVal: '"none"', description: 'Optional style preset (photorealistic, editorial, minimalist, gouache).' },
          { name: 'negative_prompt', type: 'string', description: 'Visual artifacts or elements to exclude from the render.' },
        ],
      },
      {
        id: 'response-fields',
        heading: 'Response Fields',
        params: [
          { name: 'success', type: 'boolean', description: 'True when generation completed successfully.' },
          { name: 'id', type: 'string', description: 'Unique generation identifier for tracing and storage.' },
          { name: 'url', type: 'string (uri)', description: 'Direct HTTPS CDN URL for the generated image.' },
          { name: 'model', type: 'string', description: 'Confirmed Pictura model ID that served the request.' },
          { name: 'credits_used', type: 'number', description: 'Credits deducted in your account currency.' },
          { name: 'credits_remaining', type: 'number', description: 'Remaining prepaid balance after this call.' },
        ],
      },
    ],
  },
  {
    slug: 'api-reference/endpoint/batch',
    mdxPath: 'docs/api-reference/endpoint/batch.mdx',
    tab: 'api-reference',
    group: 'Image & Video',
    title: 'Create Batch Job',
    method: 'POST',
    endpoint: '/api/v1/batch',
    description: 'Queue multiple image prompts in one asynchronous batch job and poll completion status.',
    playground: {
      method: 'POST',
      path: '/api/v1/batch',
      contentType: 'application/json',
      requiresAuth: true,
      fields: [
        {
          name: 'prompts',
          label: 'prompts (comma-separated)',
          type: 'textarea',
          required: true,
          defaultValue: 'Minimalist ceramic teapot on travertine, Sculptural brass floor lamp in sunlit loft',
          description: 'Array of prompts (Free: 10, Pro: 20, Enterprise: 50 max).',
        },
        {
          name: 'model',
          label: 'model',
          type: 'select',
          defaultValue: 'pi-1.5-turbo',
          options: ['pi-1.5-turbo', 'pi-2.0-pro', 'pi-atelier', 'pi-1.0'],
          description: 'Pictura image model applied to every prompt in the batch.',
        },
        {
          name: 'size',
          label: 'size',
          type: 'select',
          defaultValue: '1024x1024',
          options: ['1024x1024', '1280x720', '720x1280'],
          description: 'Target output dimensions.',
        },
      ],
      responseExamples: [
        {
          status: 200,
          label: '200 OK',
          body: JSON.stringify(
            {
              success: true,
              jobId: '412',
              status: 'pending',
              total_images: 2,
              status_url: '/api/v1/batch/412',
            },
            null,
            2
          ),
        },
        {
          status: 401,
          label: '401 Unauthorized',
          body: JSON.stringify({ success: false, error: 'Invalid API key', code: 'unauthorized' }, null, 2),
        },
      ],
    },
    sections: [
      {
        id: 'batch-params',
        heading: 'Body Parameters',
        params: [
          { name: 'prompts', type: 'string[]', required: true, description: 'Array of prompts (Free: 10, Pro: 20, Enterprise: 50 max).' },
          {
            name: 'model',
            type: 'string',
            defaultVal: '"pi-1.5-turbo"',
            enumValues: ['pi-1.5-turbo', 'pi-2.0-pro', 'pi-atelier', 'pi-1.0'],
            description: 'Pictura model ID applied to every prompt.',
          },
          { name: 'size', type: 'string', defaultVal: '"1024x1024"', description: 'Target output dimensions.' },
        ],
      },
    ],
  },
  {
    slug: 'api-reference/endpoint/video-generate',
    mdxPath: 'docs/api-reference/endpoint/video-generate.mdx',
    tab: 'api-reference',
    group: 'Image & Video',
    title: 'Generate HD Video',
    badge: 'v2.5',
    method: 'POST',
    endpoint: '/api/generate/video',
    description: 'Synthesize smooth 1280×720 24fps animated or cinematic video clips using PicturaGen v2.5.',
    playground: {
      method: 'POST',
      path: '/api/generate/video',
      contentType: 'application/json',
      requiresAuth: false,
      fields: [
        {
          name: 'prompt',
          label: 'prompt',
          type: 'textarea',
          required: true,
          defaultValue: 'Hand-painted 2D animated floating island city at golden hour, brass airship gliding slowly past cascading waterfalls',
          description: 'Scene description, art style, and camera motion cues.',
        },
        {
          name: 'style',
          label: 'style',
          type: 'select',
          defaultValue: 'animated',
          options: ['animated', 'cinematic', 'editorial', 'aerial'],
          description: 'Motion & aesthetic treatment preset.',
        },
        {
          name: 'duration',
          label: 'duration (sec)',
          type: 'number',
          defaultValue: '6',
          description: 'Target clip length between 5 and 15 seconds.',
        },
        {
          name: 'aspectRatio',
          label: 'aspectRatio',
          type: 'select',
          defaultValue: '16:9',
          options: ['16:9', '9:16', '1:1'],
          description: 'Video frame ratio.',
        },
      ],
      responseExamples: [
        {
          status: 200,
          label: '200 OK',
          body: JSON.stringify(
            {
              success: true,
              id: 'vid_1733531200_9c4e',
              model: 'picturagen-v2.5',
              url: 'https://picturaai.sbs/videos/picturagen-animated.mp4',
              posterUrl: 'https://picturaai.sbs/videos/picturagen-animated-poster.jpg',
              resolution: '1280x720',
              fps: 24,
              duration: 6,
            },
            null,
            2
          ),
        },
        {
          status: 429,
          label: '429 Rate Limit',
          body: JSON.stringify({ success: false, error: 'Daily studio video quota reached', code: 'rate_limited' }, null, 2),
        },
      ],
    },
    sections: [
      {
        id: 'video-params',
        heading: 'Body Parameters',
        params: [
          { name: 'prompt', type: 'string', required: true, description: 'Scene and camera-motion description.' },
          { name: 'model', type: 'string', defaultVal: '"picturagen-v2.5"', description: 'PicturaGen video engine identifier.' },
          {
            name: 'style',
            type: 'string',
            defaultVal: '"animated"',
            enumValues: ['animated', 'cinematic', 'editorial', 'aerial'],
            description: 'Visual motion preset.',
          },
          { name: 'duration', type: 'number', defaultVal: '6', description: 'Clip duration in seconds (5–15).' },
          { name: 'aspectRatio', type: 'string', defaultVal: '"16:9"', enumValues: ['16:9', '9:16', '1:1'], description: 'Output frame aspect ratio.' },
        ],
      },
    ],
  },
  {
    slug: 'api-reference/endpoint/voice-tts',
    mdxPath: 'docs/api-reference/endpoint/voice-tts.mdx',
    tab: 'api-reference',
    group: 'Voice',
    title: 'Text to Speech',
    method: 'POST',
    endpoint: '/api/voice/tts',
    description: 'Stream expressive neural speech with Pictura Voice S3 Pro, S2.1 Pro, or S1.',
    playground: {
      method: 'POST',
      path: '/api/voice/tts',
      contentType: 'application/json',
      requiresAuth: false,
      isBinaryAudio: true,
      fields: [
        {
          name: 'text',
          label: 'text',
          type: 'textarea',
          required: true,
          defaultValue: 'Welcome to Pictura Voice. (excited) Every pause and breath lands naturally.',
          description: 'Script up to 4,000 characters with optional inline emotion tags.',
        },
        {
          name: 'model',
          label: 'model',
          type: 'select',
          defaultValue: 's3-pro',
          options: ['s3-pro', 's2.1-pro', 's1'],
          description: 'Pictura Voice synthesis model.',
        },
        {
          name: 'format',
          label: 'format',
          type: 'select',
          defaultValue: 'mp3',
          options: ['mp3', 'wav', 'opus'],
          description: 'Audio container format.',
        },
        {
          name: 'speed',
          label: 'speed',
          type: 'number',
          defaultValue: '1.0',
          description: 'Speaking speed multiplier (0.5–2.0).',
        },
      ],
      responseExamples: [
        {
          status: 200,
          label: '200 Audio Stream',
          body: `HTTP/1.1 200 OK\nContent-Type: audio/mpeg\nX-Pictura-Voice-Model: s3-pro\n\n<binary mp3 audio stream>`,
        },
        {
          status: 401,
          label: '401 Sign-In Required',
          body: JSON.stringify({ error: 'Please sign in to generate speech.', code: 'auth_required' }, null, 2),
        },
      ],
    },
    sections: [
      {
        id: 'tts-params',
        heading: 'Body Parameters',
        params: [
          { name: 'text', type: 'string', required: true, description: 'Script up to 4,000 characters; supports inline cues like (happy), (whisper), (excited).' },
          { name: 'referenceId', type: 'string', description: 'Optional studio voice ID or private cloned voice reference.' },
          { name: 'model', type: 'string', defaultVal: '"s3-pro"', enumValues: ['s3-pro', 's2.1-pro', 's1'], description: 'Pictura Voice engine version.' },
          { name: 'format', type: 'string', defaultVal: '"mp3"', enumValues: ['mp3', 'wav', 'opus'], description: 'Returned binary audio container.' },
          { name: 'speed', type: 'number', defaultVal: '1.0', description: 'Speaking speed multiplier between 0.5 and 2.0.' },
        ],
      },
    ],
  },
  {
    slug: 'api-reference/endpoint/voice-clone',
    mdxPath: 'docs/api-reference/endpoint/voice-clone.mdx',
    tab: 'api-reference',
    group: 'Voice',
    title: 'Instant Voice Cloning',
    method: 'POST',
    endpoint: '/api/voice/clone',
    description: 'Create a reusable private voice referenceId from a 15–30 second vocal recording.',
    playground: {
      method: 'POST',
      path: '/api/voice/clone',
      contentType: 'multipart/form-data',
      requiresAuth: false,
      fields: [
        {
          name: 'title',
          label: 'title',
          type: 'text',
          required: true,
          defaultValue: 'Studio Narrator',
          description: 'Display name for your cloned voice (2–64 chars).',
        },
        {
          name: 'description',
          label: 'description',
          type: 'text',
          defaultValue: 'Warm conversational documentary voice',
          description: 'Optional notes describing vocal timbre.',
        },
      ],
      responseExamples: [
        {
          status: 200,
          label: '200 OK',
          body: JSON.stringify(
            {
              success: true,
              referenceId: 'voice_ref_8842a9c1',
              title: 'Studio Narrator',
              state: 'trained',
              provider: 'pictura-voice',
            },
            null,
            2
          ),
        },
      ],
    },
    sections: [
      {
        id: 'clone-params',
        heading: 'Multipart Form Fields',
        params: [
          { name: 'title', type: 'string', required: true, description: 'Display name for your cloned voice (2–64 chars).' },
          { name: 'voice', type: 'File (audio)', required: true, description: 'Audio recording up to 15 MB (MP3, WAV, WebM, OGG, M4A, FLAC).' },
          { name: 'description', type: 'string', description: 'Optional notes describing vocal tone.' },
        ],
      },
    ],
  },
  {
    slug: 'api-reference/endpoint/voice-stt',
    mdxPath: 'docs/api-reference/endpoint/voice-stt.mdx',
    tab: 'api-reference',
    group: 'Voice',
    title: 'Speech to Text',
    method: 'POST',
    endpoint: '/api/voice/stt',
    description: 'Transcribe uploaded audio or live microphone recordings with Pictura Transcribe 2 Pro.',
    playground: {
      method: 'POST',
      path: '/api/voice/stt',
      contentType: 'multipart/form-data',
      requiresAuth: false,
      fields: [
        {
          name: 'language',
          label: 'language',
          type: 'select',
          defaultValue: 'auto',
          options: ['auto', 'en', 'es', 'fr', 'de', 'ja', 'zh'],
          description: 'Optional ISO language code or automatic detection.',
        },
      ],
      responseExamples: [
        {
          status: 200,
          label: '200 OK',
          body: JSON.stringify(
            {
              text: 'Welcome to Pictura Voice.',
              duration: 2.4,
              segments: [{ text: 'Welcome to Pictura Voice.', start: 0, end: 2.4 }],
              provider: 'pictura-voice',
              model: 'transcribe-2-pro',
            },
            null,
            2
          ),
        },
      ],
    },
    sections: [
      {
        id: 'stt-params',
        heading: 'Multipart Form Fields',
        params: [
          { name: 'audio', type: 'File (audio)', required: true, description: 'Audio file up to 15 MB (MP3, WAV, WebM, OGG, M4A, FLAC).' },
          { name: 'language', type: 'string', defaultVal: '"auto"', description: 'Optional ISO language code or auto-detect.' },
        ],
      },
    ],
  },
  {
    slug: 'sdks',
    mdxPath: 'docs/sdks.mdx',
    tab: 'sdks-models',
    group: 'Client Libraries',
    title: 'SDKs & Tooling',
    badge: 'OpenAPI 3.1',
    description: 'Zero-dependency TypeScript, Python, and Go client helpers plus MCP & OpenAPI 3.1 codegen.',
    sections: [
      {
        id: 'typed-clients',
        heading: 'Lightweight Typed Clients',
        paragraphs: [
          'Pictura exposes clean REST endpoints designed to work directly with native fetch, Python requests/httpx, Go net/http, or any OpenAPI 3.1 typed generator.',
        ],
        codeExamples: [
          {
            lang: 'typescript',
            label: 'TypeScript Client',
            code: `export class PicturaClient {
  constructor(private apiKey: string, private baseUrl = "https://picturaai.sbs") {}

  async generateImage(input: {
    prompt: string;
    model?: "pi-1.5-turbo" | "pi-2.0-pro" | "pi-atelier" | "pi-1.0";
    size?: string;
    style?: string;
  }) {
    const res = await fetch(\`\${this.baseUrl}/api/v1/generate\`, {
      method: "POST",
      headers: {
        Authorization: \`Bearer \${this.apiKey}\`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: "pi-1.5-turbo", size: "1024x1024", ...input }),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }
}`,
          },
          {
            lang: 'python',
            label: 'Python Client',
            code: `import requests

class PicturaClient:
    def __init__(self, api_key: str, base_url: str = "https://picturaai.sbs"):
        self.base_url = base_url.rstrip("/")
        self.session = requests.Session()
        self.session.headers.update({"Authorization": f"Bearer {api_key}"})

    def generate_image(self, prompt: str, model: str = "pi-1.5-turbo", size: str = "1024x1024"):
        res = self.session.post(
            f"{self.base_url}/api/v1/generate",
            json={"prompt": prompt, "model": model, "size": size},
            timeout=60,
        )
        res.raise_for_status()
        return res.json()`,
          },
          {
            lang: 'curl',
            label: 'OpenAPI Codegen',
            code: `npx openapi-typescript https://picturaai.sbs/api/docs/openapi -o src/pictura-api.d.ts`,
          },
        ],
      },
      {
        id: 'agent-tooling',
        heading: 'AI Agent & IDE Integration',
        cards: [
          {
            title: 'Machine-Readable /llms.txt',
            description: 'Point Cursor, Claude Code, or Windsurf at /llms.txt for instant context on every Pictura model and route.',
            badge: 'Live',
            href: '/llms.txt',
            icon: 'code',
          },
          {
            title: 'OpenAPI 3.1 Specification',
            description: 'Download the live JSON schema to scaffold strict SDK types in TypeScript, Python, Swift, or Go.',
            badge: 'v2.5.0',
            href: '/api/docs/openapi',
            icon: 'layers',
          },
        ],
      },
    ],
  },
  {
    slug: 'changelog',
    mdxPath: 'docs/changelog.mdx',
    tab: 'changelog',
    group: 'Releases',
    title: 'Changelog',
    badge: '2026',
    description: 'Platform releases, new Pictura model launches, and API improvements.',
    sections: [
      {
        id: 'release-history',
        heading: 'Release Timeline',
        changelogEntries: [
          {
            version: 'v2.5.0',
            date: 'December 2026',
            tag: 'Latest',
            headline: 'PicturaGen v2.5 Video, pi-2.0 Pro & Interactive API Docs',
            highlights: [
              'Launched PicturaGen v2.5 animated & cinematic 1280×720 HD video synthesis at POST /api/generate/video.',
              'Introduced Pictura pi-2.0 Pro (pi-2.0-pro) for crisp typography & packaging and Pictura Atelier (pi-atelier) for editorial painterly art.',
              'Added interactive Try-It API playgrounds, /llms.txt machine indexing, and OpenAPI 3.1 download right inside /docs.',
            ],
          },
          {
            version: 'v2.4.0',
            date: 'November 2026',
            tag: 'Voice',
            headline: 'Pictura Voice S3 Pro & Instant Cloning',
            highlights: [
              'Shipped real-time Pictura Voice S3 Pro speech synthesis with inline emotion and delivery tags.',
              'Launched 15-second zero-shot voice cloning at POST /api/voice/clone and Pictura Transcribe 2 Pro at POST /api/voice/stt.',
              'Added unified account sign-in modals and responsive audio studio workspaces.',
            ],
          },
          {
            version: 'v2.0.0',
            date: 'September 2026',
            tag: 'Core API',
            headline: 'Pictura pi-1.5 Turbo & Batch Pipelines',
            highlights: [
              'Released pi-1.5-turbo as the flagship 3–5 second photorealistic image engine.',
              'Added asynchronous batch rendering at POST /api/v1/batch with per-tier concurrency limits.',
              'Introduced PicturaCAPTCHA automatic replay-protected human verification.',
            ],
          },
        ],
      },
    ],
  },
]

export function buildEndpointSnippets(
  playground: DocEndpointPlayground,
  values: Record<string, string>,
  apiKey: string
): Record<'curl' | 'typescript' | 'python' | 'go', string> {
  const fullUrl = `https://picturaai.sbs${playground.path}`
  const token = apiKey.trim() || '$PICTURA_API_KEY'

  const payloadObj: Record<string, unknown> = {}
  for (const field of playground.fields) {
    const raw = (values[field.name] ?? field.defaultValue).trim()
    if (!raw) continue
    if (field.name === 'prompts') {
      payloadObj[field.name] = raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    } else if (field.type === 'number') {
      const n = Number(raw)
      payloadObj[field.name] = Number.isFinite(n) ? n : raw
    } else {
      payloadObj[field.name] = raw
    }
  }

  if (playground.contentType === 'multipart/form-data') {
    const formFlags = Object.entries(payloadObj)
      .map(([k, v]) => `  -F "${k}=${String(v).replace(/"/g, '\\"')}"`)
      .join(' \\\n')
    const fileField = playground.path.includes('clone') ? 'voice=@sample.mp3' : 'audio=@recording.mp3'
    const curl = `curl -X ${playground.method} "${fullUrl}" \\\n  -F "${fileField}"${formFlags ? ` \\\n${formFlags}` : ''}`
    const typescript = `const form = new FormData();\nform.append("${playground.path.includes('clone') ? 'voice' : 'audio'}", audioFile);\n${Object.entries(payloadObj)
      .map(([k, v]) => `form.append(${JSON.stringify(k)}, ${JSON.stringify(String(v))});`)
      .join('\n')}\n\nconst res = await fetch("${fullUrl}", {\n  method: "${playground.method}",\n  body: form,\n});\nconst data = await res.json();`
    const python = `import requests\n\nwith open("sample.mp3", "rb") as f:\n    res = requests.post(\n        "${fullUrl}",\n        files={"${playground.path.includes('clone') ? 'voice' : 'audio'}": f},\n        data=${JSON.stringify(payloadObj, null, 2)},\n    )\nprint(res.json())`
    const go = `// Send multipart/form-data POST to ${fullUrl}\n// Include audio file field "${playground.path.includes('clone') ? 'voice' : 'audio'}" alongside form fields.`
    return { curl, typescript, python, go }
  }

  const jsonCompact = JSON.stringify(payloadObj, null, 2)
  const authHeaderCurl = playground.requiresAuth ? `  -H "Authorization: Bearer ${token}" \\\n` : ''
  const authHeaderJs = playground.requiresAuth
    ? `    Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\`,\n`
    : ''
  const authHeaderPy = playground.requiresAuth
    ? `        "Authorization": f"Bearer {os.environ['PICTURA_API_KEY']}",\n`
    : ''
  const authHeaderGo = playground.requiresAuth
    ? `  req.Header.Set("Authorization", "Bearer "+os.Getenv("PICTURA_API_KEY"))\n`
    : ''

  const curl = `curl -X ${playground.method} "${fullUrl}" \\\n${authHeaderCurl}  -H "Content-Type: application/json" \\\n  -d '${jsonCompact}'${playground.isBinaryAudio ? ' \\\n  --output output.mp3' : ''}`

  const typescript = `const res = await fetch("${fullUrl}", {\n  method: "${playground.method}",\n  headers: {\n${authHeaderJs}    "Content-Type": "application/json",\n  },\n  body: JSON.stringify(${jsonCompact}),\n});\n\n${
    playground.isBinaryAudio
      ? 'const audioBlob = await res.blob();'
      : 'const data = await res.json();\nconsole.log(data);'
  }`

  const python = `import ${playground.requiresAuth ? 'os, ' : ''}requests\n\nres = requests.post(\n    "${fullUrl}",\n    headers={\n${authHeaderPy}        "Content-Type": "application/json",\n    },\n    json=${jsonCompact},\n)\n${
    playground.isBinaryAudio ? 'open("output.mp3", "wb").write(res.content)' : 'print(res.json())'
  }`

  const go = `payload := []byte(\`${JSON.stringify(payloadObj)}\`)\nreq, _ := http.NewRequest("${playground.method}", "${fullUrl}", bytes.NewBuffer(payload))\n${authHeaderGo}req.Header.Set("Content-Type", "application/json")\nres, _ := http.DefaultClient.Do(req)\ndefer res.Body.Close()`

  return { curl, typescript, python, go }
}

export function filterMintlifyPages(query: string): MintlifyDocPage[] {
  const q = query.trim().toLowerCase()
  if (!q) return MINTLIFY_DOC_PAGES
  return MINTLIFY_DOC_PAGES.filter(
    (page) =>
      page.title.toLowerCase().includes(q) ||
      page.description.toLowerCase().includes(q) ||
      page.group.toLowerCase().includes(q) ||
      (page.endpoint && page.endpoint.toLowerCase().includes(q)) ||
      page.sections.some(
        (sec) =>
          sec.heading.toLowerCase().includes(q) ||
          sec.paragraphs?.some((p) => p.toLowerCase().includes(q))
      )
  )
}

export function getAdjacentPages(slug: string): {
  prev: MintlifyDocPage | null
  next: MintlifyDocPage | null
} {
  const idx = MINTLIFY_DOC_PAGES.findIndex((p) => p.slug === slug)
  if (idx === -1) return { prev: null, next: null }
  return {
    prev: idx > 0 ? MINTLIFY_DOC_PAGES[idx - 1] : null,
    next: idx < MINTLIFY_DOC_PAGES.length - 1 ? MINTLIFY_DOC_PAGES[idx + 1] : null,
  }
}

export function serializeDocPageToMarkdown(page: MintlifyDocPage): string {
  const lines: string[] = [`# ${page.title}`, '', page.description, '']
  if (page.method && page.endpoint) {
    lines.push(`\`${page.method} https://picturaai.sbs${page.endpoint}\``, '')
  }
  for (const sec of page.sections) {
    lines.push(`## ${sec.heading}`, '')
    if (sec.paragraphs) {
      for (const p of sec.paragraphs) lines.push(p, '')
    }
    if (sec.bullets) {
      for (const b of sec.bullets) lines.push(`- ${b}`)
      lines.push('')
    }
    if (sec.steps) {
      sec.steps.forEach((step, idx) => {
        lines.push(`${idx + 1}. **${step.title}** — ${step.description}`)
      })
      lines.push('')
    }
    if (sec.params) {
      for (const param of sec.params) {
        lines.push(
          `- \`${param.name}\` (${param.type}${param.required ? ', required' : ''}): ${param.description}`
        )
      }
      lines.push('')
    }
    if (sec.codeExamples && sec.codeExamples[0]) {
      lines.push('```', sec.codeExamples[0].code, '```', '')
    }
  }
  return lines.join('\n').trim()
}

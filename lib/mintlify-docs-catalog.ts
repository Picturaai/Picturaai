export type MintlifyTabId = 'guides' | 'api-reference'

export interface DocCodeExample {
  lang: 'curl' | 'nextjs' | 'typescript' | 'python'
  label: string
  code: string
}

export interface DocParamRow {
  name: string
  type: string
  required?: boolean
  defaultVal?: string
  description: string
}

export interface DocSectionBlock {
  id: string
  heading: string
  paragraphs?: string[]
  callout?: {
    kind: 'tip' | 'warning'
    title: string
    body: string
  }
  bullets?: string[]
  codeExamples?: DocCodeExample[]
  params?: DocParamRow[]
  table?: {
    headers: string[]
    rows: string[][]
  }
  responseJson?: string
}

export interface MintlifyDocPage {
  slug: string
  mdxPath: string
  tab: MintlifyTabId
  group: string
  title: string
  description: string
  method?: 'GET' | 'POST'
  endpoint?: string
  sections: DocSectionBlock[]
}

export const MINTLIFY_DOC_PAGES: MintlifyDocPage[] = [
  {
    slug: 'index',
    mdxPath: 'docs/index.mdx',
    tab: 'guides',
    group: 'Get Started',
    title: 'Introduction',
    description:
      "Build with Pictura's image generation, expressive Fish Audio voice synthesis, and privacy-first CAPTCHA APIs.",
    sections: [
      {
        id: 'overview',
        heading: 'Platform Overview',
        paragraphs: [
          'Pictura unifies high-resolution image generation, Fish Audio S3 Pro real-time speech synthesis, instant voice cloning, speech-to-text transcription, and automated CAPTCHA protection behind clean REST endpoints.',
          'Your repository now includes a complete Mintlify Premium workspace under /docs (docs.json, OpenAPI 3.1.0 spec, and MDX pages) ready to connect straight to your Mintlify dashboard.',
        ],
        callout: {
          kind: 'tip',
          title: 'Starter Credits Included',
          body: 'New developer accounts automatically receive $2 (₦1,000) in free starter credits — enough for 200 image generations at 1024×1024.',
        },
      },
      {
        id: 'base-url',
        heading: 'Base URL & Mintlify Deployment',
        paragraphs: [
          'All REST v1 image and utility endpoints are served over HTTPS at https://picturaai.sbs. To deploy these docs on Mintlify Premium, point your Mintlify GitHub integration at the /docs folder (configured with theme: almond, contextual AI/MCP actions, and interactive OpenAPI playground).',
        ],
        table: {
          headers: ['Surface', 'Route / File', 'Purpose'],
          rows: [
            ['Mintlify Config', 'docs/docs.json', 'Theme, tabs, warm terracotta palette, contextual AI menu'],
            ['OpenAPI 3.1 Spec', 'docs/api-reference/openapi.json', 'Interactive Mintlify API playground & downloadable spec'],
            ['REST Image API', 'POST /api/v1/generate', 'Image generation across 4 production models'],
            ['Voice API', 'POST /api/voice/tts', 'Fish Audio S3 Pro synthesis, cloning, and ASR'],
          ],
        },
      },
    ],
  },
  {
    slug: 'quickstart',
    mdxPath: 'docs/quickstart.mdx',
    tab: 'guides',
    group: 'Get Started',
    title: 'Quickstart',
    description: 'Make your first Pictura API request in under two minutes.',
    sections: [
      {
        id: 'env-setup',
        heading: '1. Configure Environment Keys',
        paragraphs: [
          'Create an API key from your Developer Dashboard and keep both your Pictura and Fish Audio keys strictly in server-side environment variables (.env.local).',
        ],
        codeExamples: [
          {
            lang: 'curl',
            label: '.env.local',
            code: `PICTURA_API_KEY=pic_live_xxxxxxxxxxxxxxxx\nFISH_AUDIO_API_KEY=your_fish_audio_api_key`,
          },
        ],
      },
      {
        id: 'first-request',
        heading: '2. Generate Your First Image',
        paragraphs: [
          'Send a POST request to /api/v1/generate with your Bearer key. No external SDK is required.',
        ],
        codeExamples: [
          {
            lang: 'nextjs',
            label: 'Next.js',
            code: `import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { prompt } = await req.json();

  const res = await fetch("https://picturaai.sbs/api/v1/generate", {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "pi-1.5-turbo",
      prompt,
      size: "1024x1024",
      style: "photorealistic",
    }),
  });

  return NextResponse.json(await res.json(), { status: res.status });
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
    "prompt": "Warm travertine courtyard pavilion at golden hour, architectural photography",
    "size": "1024x1024"
  }'`,
          },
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
    prompt: "Warm travertine courtyard pavilion at golden hour",
    size: "1024x1024",
  }),
});
const data = await res.json();
console.log(data.url);`,
          },
          {
            lang: 'python',
            label: 'Python',
            code: `import os, requests

res = requests.post(
    "https://picturaai.sbs/api/v1/generate",
    headers={
        "Authorization": f"Bearer {os.environ['PICTURA_API_KEY']}",
        "Content-Type": "application/json",
    },
    json={
        "model": "pi-1.5-turbo",
        "prompt": "Warm travertine courtyard pavilion at golden hour",
        "size": "1024x1024",
    },
)
print(res.json()["url"])`,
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
    description: 'Authenticate requests securely with Pictura Bearer API keys and server-side Fish Audio credentials.',
    sections: [
      {
        id: 'bearer-header',
        heading: 'Bearer Token Header',
        paragraphs: [
          'Include your API key in the Authorization HTTP header on every protected route. Keys begin with pic_ and are hashed on the server.',
        ],
        codeExamples: [
          {
            lang: 'curl',
            label: 'HTTP Header',
            code: `Authorization: Bearer pic_your_api_key`,
          },
        ],
        callout: {
          kind: 'warning',
          title: 'Keep Keys Server-Side',
          body: 'Never prefix private keys with NEXT_PUBLIC_ or send them from browser code. Always proxy generation calls through your backend or Next.js Route Handlers.',
        },
      },
      {
        id: 'endpoint-access',
        heading: 'Public vs. Authenticated Routes',
        table: {
          headers: ['Endpoint', 'Auth Requirement', 'Billing'],
          rows: [
            ['GET /api/v1/models', 'Public (no key needed)', 'Free'],
            ['POST /api/v1/generate', 'Bearer pic_... required', '$0.01 / image'],
            ['POST /api/v1/batch', 'Bearer pic_... required', '$0.01 / completed image'],
            ['POST /api/voice/*', 'Server FISH_AUDIO_API_KEY', 'Fish Audio account usage'],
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
    description: 'Detailed specifications for every Pictura image and audio generation model.',
    sections: [
      {
        id: 'image-models',
        heading: 'Production Image Models',
        paragraphs: [
          'Pick the model identifier that matches your latency, typography accuracy, and artistic direction requirements.',
        ],
        table: {
          headers: ['Model ID', 'Strengths', 'Dimensions', 'Latency', 'Cost'],
          rows: [
            ['pi-1.5-turbo', 'Flagship photorealism, editorial scenes, fast failover', '256–2048 px', '3–5s', '$0.01'],
            ['pi-1.0', 'Predictable framing & legacy prompt stability', '256–2048 px', '5–8s', '$0.01'],
            ['qwen-image-2.0-pro', 'Crisp in-image typography, packaging, signage', '256–2048 px', '4–7s', '$0.01'],
            ['alibaba', 'Painterly editorial illustrations & gouache palettes', '256–2048 px', '4–8s', '$0.01'],
          ],
        },
      },
      {
        id: 'audio-model',
        heading: 'PicturaSound v1 (Audio Beta)',
        paragraphs: [
          'Use POST /api/v1/audio/generate with model "picturasound-v1" and an optional bpm (60–180) to produce 44.1 kHz stereo music and vocals ($0.02 / track).',
        ],
      },
    ],
  },
  {
    slug: 'voice-api',
    mdxPath: 'docs/voice-api.mdx',
    tab: 'guides',
    group: 'Platform Capabilities',
    title: 'Voice API (Fish Audio)',
    description: 'Synthesize expressive speech, clone custom voices in 15 seconds, and transcribe audio using Fish Audio S3 Pro.',
    sections: [
      {
        id: 'fish-overview',
        heading: 'Fish Audio Integration',
        paragraphs: [
          'Pictura Voice proxies directly to https://api.fish.audio using your server-side FISH_AUDIO_API_KEY. Model selection (s3-pro, s2.1-pro, s1, transcribe-2-pro) is passed via the Fish Audio model HTTP header.',
        ],
        bullets: [
          'POST /api/voice/tts — Streams MP3, WAV, or Opus speech with inline emotion tags.',
          'POST /api/voice/clone — Creates a private Fish Audio referenceId from a 15–30s clip.',
          'POST /api/voice/stt — Transcribes audio up to 15 MB with timestamps via Transcribe 2 Pro.',
        ],
      },
      {
        id: 'emotion-tags',
        heading: 'Inline Emotion & Delivery Tags',
        paragraphs: [
          'Embed natural cues directly inside your text string: (happy), (calm), (excited), (empathetic), (whisper), (dramatic), (sigh), and (laughing).',
        ],
        codeExamples: [
          {
            lang: 'curl',
            label: 'cURL',
            code: `curl -X POST "https://picturaai.sbs/api/voice/tts" \\
  -H "Content-Type: application/json" \\
  -d '{
    "text": "Welcome to Pictura Voice. (excited) Every subtle pause comes through naturally — (whisper) even in a quiet whisper.",
    "model": "s3-pro",
    "format": "mp3",
    "speed": 1.0
  }' --output voice.mp3`,
          },
          {
            lang: 'typescript',
            label: 'TypeScript',
            code: `const res = await fetch("/api/voice/tts", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    text: "Five seconds is easy. (calm) Five minutes is the real test.",
    model: "s3-pro",
    format: "mp3",
  }),
});
const audioBlob = await res.blob();`,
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
    description: 'Drop-in privacy-first bot protection with automatic verification and replay protection.',
    sections: [
      {
        id: 'captcha-flow',
        heading: 'Two-Step Verification',
        paragraphs: [
          'PicturaCAPTCHA runs automatically without intrusive image grids and binds a one-time token validated and consumed on your server.',
        ],
        bullets: [
          '1. Render <SmartCaptcha onVerify={(token) => setCaptchaToken(token)} /> in your form.',
          '2. Submit captchaToken in your POST body and verify it once via verifyAndConsumeCaptchaToken(captchaToken).',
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
    description: 'Conventions, rate limits, and credit multipliers for Pictura REST v1.',
    sections: [
      {
        id: 'credit-rates',
        heading: 'Endpoint Credit Rates',
        table: {
          headers: ['Endpoint', 'Operation', 'Multiplier', 'USD', 'NGN'],
          rows: [
            ['POST /api/v1/generate', 'Image generation', '1.0×', '$0.01', '₦5.00'],
            ['POST /api/v1/batch', 'Batch image job', '1.0× / image', '$0.01', '₦5.00'],
            ['POST /api/v1/audio/generate', 'PicturaSound v1 (Beta)', '2.0×', '$0.02', '₦10.00'],
            ['POST /api/v1/upscale', '2×–4× upscale', '0.5×', '$0.005', '₦2.50'],
            ['POST /api/v1/remove-background', 'Transparent PNG cutout', '0.5×', '$0.005', '₦2.50'],
            ['POST /api/v1/enhance-prompt', 'Prompt expansion', '0.1×', '$0.001', '₦0.50'],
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
    description: 'Standardized JSON error payloads and resolution steps.',
    sections: [
      {
        id: 'error-envelope',
        heading: 'Error Envelope',
        paragraphs: ['All non-2xx responses return success: false, a human-readable error message, and a stable code string.'],
        responseJson: JSON.stringify(
          {
            success: false,
            error: 'Insufficient credits',
            code: 'insufficient_credits',
            required: 0.01,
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
            ['400', 'missing_prompt / invalid_dimensions', 'Ensure prompt is 1–2,000 chars and width/height are 256–2048 px.'],
            ['401', 'unauthorized / invalid_key', 'Send Authorization: Bearer pic_... with an active key.'],
            ['402', 'insufficient_credits', 'Top up prepaid credits in /developers/dashboard.'],
            ['429', 'rate_limited', 'Back off for retryAfterSec seconds before retrying.'],
            ['502', 'provider_failed', 'Retry with exponential backoff; failed calls do not deduct credits.'],
          ],
        },
      },
    ],
  },
  {
    slug: 'api-reference/endpoint/generate',
    mdxPath: 'docs/api-reference/endpoint/generate.mdx',
    tab: 'api-reference',
    group: 'Image & Batch',
    title: 'Generate Image',
    method: 'POST',
    endpoint: '/api/v1/generate',
    description: 'Generate a high-resolution image from a natural-language prompt.',
    sections: [
      {
        id: 'body-params',
        heading: 'Body Parameters',
        params: [
          { name: 'prompt', type: 'string', required: true, description: 'Natural-language description (1–2,000 chars).' },
          { name: 'model', type: 'string', defaultVal: '"pi-1.5-turbo"', description: 'One of pi-1.5-turbo, pi-1.0, qwen-image-2.0-pro, or alibaba.' },
          { name: 'size', type: 'string', defaultVal: '"1024x1024"', description: 'Shorthand WIDTHxHEIGHT between 256 and 2048 px.' },
          { name: 'style', type: 'string', defaultVal: '"none"', description: 'Optional style preset (photorealistic, minimalist, watercolor, etc.).' },
          { name: 'negative_prompt', type: 'string', description: 'Elements to exclude from the rendered image.' },
        ],
      },
      {
        id: 'example',
        heading: 'Request & Response',
        codeExamples: [
          {
            lang: 'curl',
            label: 'cURL',
            code: `curl -X POST "https://picturaai.sbs/api/v1/generate" \\
  -H "Authorization: Bearer pic_your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"pi-1.5-turbo","prompt":"Ceramic pour-over carafe on warm oak table","size":"1024x1024"}'`,
          },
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
    prompt: "Ceramic pour-over carafe on warm oak table",
    size: "1024x1024",
  }),
});`,
          },
        ],
        responseJson: JSON.stringify(
          {
            success: true,
            id: 'img_1733529100_a4f2c9',
            url: 'https://cdn.picturaai.sbs/pictura/api-v1/img_a4f2c9.png',
            model: 'pi-1.5-turbo',
            width: 1024,
            height: 1024,
            credits_used: 0.01,
            credits_remaining: 1.99,
          },
          null,
          2
        ),
      },
    ],
  },
  {
    slug: 'api-reference/endpoint/batch',
    mdxPath: 'docs/api-reference/endpoint/batch.mdx',
    tab: 'api-reference',
    group: 'Image & Batch',
    title: 'Create Batch Job',
    method: 'POST',
    endpoint: '/api/v1/batch',
    description: 'Queue multiple image prompts in one asynchronous batch job.',
    sections: [
      {
        id: 'batch-params',
        heading: 'Body Parameters',
        params: [
          { name: 'prompts', type: 'string[]', required: true, description: 'Array of prompts (Free: 10, Pro: 20, Enterprise: 50 max).' },
          { name: 'model', type: 'string', defaultVal: '"pi-1.5-turbo"', description: 'Image model ID applied to every prompt.' },
          { name: 'size', type: 'string', defaultVal: '"1024x1024"', description: 'Target output dimensions.' },
        ],
        responseJson: JSON.stringify(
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
    ],
  },
  {
    slug: 'api-reference/endpoint/voice-tts',
    mdxPath: 'docs/api-reference/endpoint/voice-tts.mdx',
    tab: 'api-reference',
    group: 'Voice (Fish Audio)',
    title: 'Text to Speech',
    method: 'POST',
    endpoint: '/api/voice/tts',
    description: 'Synthesize expressive speech via Fish Audio S3 Pro, S2.1 Pro, or S1.',
    sections: [
      {
        id: 'tts-params',
        heading: 'Body Parameters',
        params: [
          { name: 'text', type: 'string', required: true, description: 'Script up to 4,000 characters; supports inline tags like (happy), (whisper), (excited).' },
          { name: 'referenceId', type: 'string', description: 'Optional Fish Audio voice model ID or custom cloned voice ID.' },
          { name: 'model', type: 'string', defaultVal: '"s3-pro"', description: 'Fish Audio model header: s3-pro, s2.1-pro, or s1.' },
          { name: 'format', type: 'string', defaultVal: '"mp3"', description: 'Output audio container: mp3, wav, or opus.' },
          { name: 'speed', type: 'number', defaultVal: '1.0', description: 'Speaking speed multiplier between 0.5 and 2.0.' },
        ],
      },
    ],
  },
  {
    slug: 'api-reference/endpoint/voice-clone',
    mdxPath: 'docs/api-reference/endpoint/voice-clone.mdx',
    tab: 'api-reference',
    group: 'Voice (Fish Audio)',
    title: 'Instant Voice Cloning',
    method: 'POST',
    endpoint: '/api/voice/clone',
    description: 'Create a private reusable Fish Audio voice reference from a 15–30s audio sample.',
    sections: [
      {
        id: 'clone-params',
        heading: 'Multipart Form Fields',
        params: [
          { name: 'title', type: 'string', required: true, description: 'Display name for your cloned voice (2–64 chars).' },
          { name: 'voice', type: 'File (audio)', required: true, description: 'Audio recording up to 15 MB (MP3, WAV, WebM, OGG, M4A, FLAC).' },
          { name: 'description', type: 'string', description: 'Optional notes describing the vocal style.' },
        ],
        responseJson: JSON.stringify(
          {
            success: true,
            referenceId: 'fish_ref_8842a9c1',
            title: 'Studio Narrator',
            state: 'trained',
            provider: 'fish-audio',
          },
          null,
          2
        ),
      },
    ],
  },
  {
    slug: 'api-reference/endpoint/voice-stt',
    mdxPath: 'docs/api-reference/endpoint/voice-stt.mdx',
    tab: 'api-reference',
    group: 'Voice (Fish Audio)',
    title: 'Speech to Text',
    method: 'POST',
    endpoint: '/api/voice/stt',
    description: 'Transcribe uploaded audio or mic recordings with Fish Audio Transcribe 2 Pro.',
    sections: [
      {
        id: 'stt-params',
        heading: 'Multipart Form Fields',
        params: [
          { name: 'audio', type: 'File (audio)', required: true, description: 'Audio file up to 15 MB (MP3, WAV, WebM, OGG, M4A, FLAC).' },
          { name: 'language', type: 'string', defaultVal: '"auto"', description: 'Optional ISO language code or auto-detect.' },
        ],
        responseJson: JSON.stringify(
          {
            text: 'Welcome to Pictura Voice.',
            duration: 2.4,
            segments: [{ text: 'Welcome to Pictura Voice.', start: 0, end: 2.4 }],
            provider: 'fish-audio',
            model: 'transcribe-2-pro',
          },
          null,
          2
        ),
      },
    ],
  },
]

export function filterMintlifyPages(query: string): MintlifyDocPage[] {
  const q = query.trim().toLowerCase()
  if (!q) return MINTLIFY_DOC_PAGES
  return MINTLIFY_DOC_PAGES.filter(
    (page) =>
      page.title.toLowerCase().includes(q) ||
      page.description.toLowerCase().includes(q) ||
      page.group.toLowerCase().includes(q) ||
      (page.endpoint && page.endpoint.toLowerCase().includes(q)) ||
      page.sections.some((sec) => sec.heading.toLowerCase().includes(q))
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
  const lines: string[] = [
    `# ${page.title}`,
    '',
    page.description,
    '',
  ]
  if (page.method && page.endpoint) {
    lines.push(`\`${page.method} ${page.endpoint}\``, '')
  }
  for (const sec of page.sections) {
    lines.push(`## ${sec.heading}`, '')
    if (sec.paragraphs) {
      for (const p of sec.paragraphs) {
        lines.push(p, '')
      }
    }
    if (sec.bullets) {
      for (const b of sec.bullets) {
        lines.push(`- ${b}`)
      }
      lines.push('')
    }
    if (sec.codeExamples && sec.codeExamples[0]) {
      lines.push('```', sec.codeExamples[0].code, '```', '')
    }
  }
  return lines.join('\n').trim()
}

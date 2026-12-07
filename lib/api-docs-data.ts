import {
  API_V1_LOCAL_PRICES,
  API_V1_MODELS,
  API_V1_STYLE_PROMPTS,
  COST_PER_IMAGE_USD,
} from './api-v1-utils'

export type DocsCodeLang = 'nextjs' | 'typescript' | 'python' | 'curl'

export interface ModelDocSpec {
  id: string
  name: string
  modality: 'Image' | 'Audio'
  stage: 'Recommended' | 'Stable' | 'Beta'
  endpoint: string
  tagline: string
  overview: string
  bestFor: string[]
  outputSpec: string
  defaultOutput: string
  latency: string
  creditMultiplier: number
  usdCost: string
  ngnCost: string
  supportsStyle: boolean
  supportsNegativePrompt: boolean
  supportsDimensions: boolean
  samplePrompt: string
  sampleBpm?: number
  parameters: {
    name: string
    type: string
    required: boolean
    defaultVal: string
    desc: string
  }[]
  sampleResponse: Record<string, unknown>
}

export const MODEL_DOCS: readonly ModelDocSpec[] = [
  {
    id: 'pi-1.5-turbo',
    name: 'Pictura 1.5 Turbo',
    modality: 'Image',
    stage: 'Recommended',
    endpoint: '/api/v1/generate',
    tagline: 'Flagship fast text-to-image model with high compositional fidelity.',
    overview:
      'Default model for POST /api/v1/generate. Built for production apps that need crisp detail, accurate lighting, and dependable uptime with automatic multi-provider failover.',
    bestFor: [
      'Photorealistic product & editorial photography',
      'Complex multi-subject scenes & natural lighting',
      'Fast interactive apps & batch marketing pipelines',
    ],
    outputSpec: '256×256 to 2048×2048 px (PNG / JPG)',
    defaultOutput: '1024×1024',
    latency: '~3–5s',
    creditMultiplier: 3,
    usdCost: '$0.30 / image',
    ngnCost: '₦465 / image',
    supportsStyle: true,
    supportsNegativePrompt: true,
    supportsDimensions: true,
    samplePrompt:
      'Warm travertine courtyard pavilion at golden hour, architectural photography, soft natural shadows',
    parameters: [
      {
        name: 'prompt',
        type: 'string',
        required: true,
        defaultVal: '—',
        desc: 'Natural-language description of the scene, subject, lighting, and framing (max 2,000 chars).',
      },
      {
        name: 'model',
        type: 'string',
        required: false,
        defaultVal: '"pi-1.5-turbo"',
        desc: 'Model identifier. Omit or pass "pi-1.5-turbo" for the flagship image engine.',
      },
      {
        name: 'size',
        type: 'string',
        required: false,
        defaultVal: '"1024x1024"',
        desc: 'Shorthand "WIDTHxHEIGHT" string (e.g. "1344x768"). Overridden if width/height are passed.',
      },
      {
        name: 'width / height',
        type: 'number',
        required: false,
        defaultVal: '1024 / 1024',
        desc: 'Explicit output pixels between 256 and 2048. Rounded to nearest integer.',
      },
      {
        name: 'style',
        type: 'string',
        required: false,
        defaultVal: '"none"',
        desc: 'Optional style preset key (e.g. "photorealistic", "minimalist", "anime"). Alias: style_preset.',
      },
      {
        name: 'negative_prompt',
        type: 'string',
        required: false,
        defaultVal: '—',
        desc: 'Elements to exclude from the output (e.g. "blurry text, watermark, extra limbs").',
      },
    ],
    sampleResponse: {
      success: true,
      id: 'img_1733529100_a4f2c9',
      url: 'https://cdn.picturaai.sbs/pictura/api-v1/img_a4f2c9.png',
      model: 'pi-1.5-turbo',
      size: '1024x1024',
      width: 1024,
      height: 1024,
      credits_used: 0.3,
      credits_remaining: 14.7,
      currency: 'USD',
      generation_time_ms: 3420,
    },
  },
  {
    id: 'pi-1.0',
    name: 'Pictura 1.0',
    modality: 'Image',
    stage: 'Stable',
    endpoint: '/api/v1/generate',
    tagline: 'Foundational image model tuned for predictable, balanced compositions.',
    overview:
      'Pictura 1.0 keeps legacy workflows consistent across repeated runs. Ideal when migrating existing prompt libraries that rely on balanced framing and soft tonal rendering.',
    bestFor: [
      'Consistent catalog & editorial thumbnails',
      'Legacy prompt compatibility',
      'General-purpose illustrations & concept drafts',
    ],
    outputSpec: '256×256 to 2048×2048 px (PNG / JPG)',
    defaultOutput: '1024×1024',
    latency: '~5–8s',
    creditMultiplier: 1,
    usdCost: '$0.10 / image',
    ngnCost: '₦155 / image',
    supportsStyle: true,
    supportsNegativePrompt: true,
    supportsDimensions: true,
    samplePrompt:
      'Minimalist ceramic coffee pour-over on warm oak table, soft morning window light',
    parameters: [
      {
        name: 'prompt',
        type: 'string',
        required: true,
        defaultVal: '—',
        desc: 'Text prompt describing the image (up to 2,000 characters).',
      },
      {
        name: 'model',
        type: 'string',
        required: true,
        defaultVal: '"pi-1.0"',
        desc: 'Pass "pi-1.0" explicitly to target the foundational generation pipeline.',
      },
      {
        name: 'size',
        type: 'string',
        required: false,
        defaultVal: '"1024x1024"',
        desc: 'Target dimensions in "WIDTHxHEIGHT" format between 256 and 2048 px.',
      },
      {
        name: 'style',
        type: 'string',
        required: false,
        defaultVal: '"none"',
        desc: 'Style preset name or custom style string.',
      },
      {
        name: 'negative_prompt',
        type: 'string',
        required: false,
        defaultVal: '—',
        desc: 'Optional comma-separated artifacts or concepts to avoid.',
      },
    ],
    sampleResponse: {
      success: true,
      id: 'img_1733529150_k8b1d2',
      url: 'https://cdn.picturaai.sbs/pictura/api-v1/img_k8b1d2.png',
      model: 'pi-1.0',
      size: '1024x1024',
      width: 1024,
      height: 1024,
      credits_used: 0.1,
      credits_remaining: 14.9,
      currency: 'USD',
      generation_time_ms: 5640,
    },
  },
  {
    id: 'pi-2.0-pro',
    name: 'Pictura pi-2.0 Pro',
    modality: 'Image',
    stage: 'Stable',
    endpoint: '/api/v1/generate',
    tagline: 'High-fidelity photorealism and crisp in-image typography rendering.',
    overview:
      'Pictura’s high-precision visual reasoning pipeline with automatic multi-region failover. Choose this model when your prompt contains signage, packaging labels, posters, or fine architectural textures.',
    bestFor: [
      'Posters, packaging & readable text inside images',
      'Studio commercial & architectural photorealism',
      'Dense, detailed layout prompts',
    ],
    outputSpec: '256×256 to 2048×2048 px (PNG / JPG)',
    defaultOutput: '1024×1024',
    latency: '~4–7s',
    creditMultiplier: 4,
    usdCost: '$0.40 / image',
    ngnCost: '₦620 / image',
    supportsStyle: true,
    supportsNegativePrompt: true,
    supportsDimensions: true,
    samplePrompt:
      'Artisan linen tote bag with clean printed serif typography reading PICTURA STUDIO on travertine stone',
    parameters: [
      {
        name: 'prompt',
        type: 'string',
        required: true,
        defaultVal: '—',
        desc: 'Detailed prompt; enclose desired in-image text in quotation marks for best accuracy.',
      },
      {
        name: 'model',
        type: 'string',
        required: true,
        defaultVal: '"pi-2.0-pro"',
        desc: 'Explicitly selects the Pictura pi-2.0 Pro precision pipeline.',
      },
      {
        name: 'size',
        type: 'string',
        required: false,
        defaultVal: '"1024x1024"',
        desc: 'Dimensions in "WIDTHxHEIGHT" (256–2048 px). Supports square, landscape, and portrait.',
      },
      {
        name: 'style',
        type: 'string',
        required: false,
        defaultVal: '"none"',
        desc: 'Optional style preset applied cleanly before generation.',
      },
      {
        name: 'negative_prompt',
        type: 'string',
        required: false,
        defaultVal: '—',
        desc: 'Concepts to suppress during generation.',
      },
    ],
    sampleResponse: {
      success: true,
      id: 'img_1733529200_p2p9f0',
      url: 'https://cdn.picturaai.sbs/pictura/api-v1/img_p2p9f0.png',
      model: 'pi-2.0-pro',
      size: '1024x1024',
      width: 1024,
      height: 1024,
      credits_used: 0.4,
      credits_remaining: 14.6,
      currency: 'USD',
      generation_time_ms: 4890,
    },
  },
  {
    id: 'pi-atelier',
    name: 'Pictura Atelier',
    modality: 'Image',
    stage: 'Stable',
    endpoint: '/api/v1/generate',
    tagline: 'Expressive artistic and editorial illustration engine built for rich palettes.',
    overview:
      'Optimized for stylized artwork, rich painterly palettes, book covers, and narrative editorial scenes with seamless multi-region Pictura failover.',
    bestFor: [
      'Editorial illustrations & painterly scenes',
      'Character concept art & stylized landscapes',
      'Warm color-graded campaign artwork',
    ],
    outputSpec: '256×256 to 2048×2048 px (PNG / JPG)',
    defaultOutput: '1024×1024',
    latency: '~4–8s',
    creditMultiplier: 3,
    usdCost: '$0.30 / image',
    ngnCost: '₦465 / image',
    supportsStyle: true,
    supportsNegativePrompt: true,
    supportsDimensions: true,
    samplePrompt:
      'Editorial gouache illustration of coastal fishing boats at dusk, warm ochre sky, fine paper grain',
    parameters: [
      {
        name: 'prompt',
        type: 'string',
        required: true,
        defaultVal: '—',
        desc: 'Artistic prompt describing medium, subject, mood, and palette (max 2,000 chars).',
      },
      {
        name: 'model',
        type: 'string',
        required: true,
        defaultVal: '"pi-atelier"',
        desc: 'Routes directly to the Pictura Atelier artistic pipeline.',
      },
      {
        name: 'width / height',
        type: 'number',
        required: false,
        defaultVal: '1024 / 1024',
        desc: 'Output pixels between 256 and 2048.',
      },
      {
        name: 'style',
        type: 'string',
        required: false,
        defaultVal: '"none"',
        desc: 'Combine with "oil-painting", "watercolor", or "sketch" for amplified medium control.',
      },
    ],
    sampleResponse: {
      success: true,
      id: 'img_1733529255_pa7e3',
      url: 'https://cdn.picturaai.sbs/pictura/api-v1/img_pa7e3.png',
      model: 'pi-atelier',
      size: '1024x1024',
      width: 1024,
      height: 1024,
      credits_used: 0.3,
      credits_remaining: 14.7,
      currency: 'USD',
      generation_time_ms: 5120,
    },
  },
  {
    id: 'picturasound-v1',
    name: 'PicturaSound v1',
    modality: 'Audio',
    stage: 'Beta',
    endpoint: '/api/v1/audio/generate',
    tagline: 'Text-to-audio music & vocal synthesis producing 44.1 kHz stereo tracks.',
    overview:
      'Public Beta generative audio model for full musical arrangements, vocal hooks, Afrobeats, Amapiano, Highlife, indie pop, and studio instrumentals controlled directly from natural prompts and target BPM.',
    bestFor: [
      'Full stereo songs with expressive vocals & percussion',
      'Afrobeats, Amapiano, Highlife, Soul & Pop grooves',
      'Podcast beds, commercial loops & interactive game soundtracks',
    ],
    outputSpec: '44.1 kHz Stereo (MP3 / WAV)',
    defaultOutput: '44.1 kHz Stereo',
    latency: '~6–12s',
    creditMultiplier: 2,
    usdCost: '$0.20 / track',
    ngnCost: '₦310 / track',
    supportsStyle: false,
    supportsNegativePrompt: false,
    supportsDimensions: false,
    samplePrompt:
      'Sunlit Afrobeats groove with talking drums, warm Rhodes electric piano, and smooth melodic hook',
    sampleBpm: 108,
    parameters: [
      {
        name: 'prompt',
        type: 'string',
        required: true,
        defaultVal: '—',
        desc: 'Describe genre, instrumentation, vocal delivery, energy, and acoustic space.',
      },
      {
        name: 'model',
        type: 'string',
        required: false,
        defaultVal: '"picturasound-v1"',
        desc: 'Audio model ID. Currently defaults to "picturasound-v1" (Public Beta).',
      },
      {
        name: 'bpm',
        type: 'number',
        required: false,
        defaultVal: '110',
        desc: 'Target tempo in beats per minute between 60 and 180.',
      },
    ],
    sampleResponse: {
      success: true,
      id: 'aud_1733529310_s9m4k1',
      url: 'https://cdn.picturaai.sbs/pictura/audio/aud_s9m4k1.mp3',
      model: 'picturasound-v1',
      sampleRate: 44100,
      bpm: 108,
      creditsUsed: 0.2,
    },
  },
] as const

export interface AspectRatioPreset {
  id: string
  label: string
  ratio: string
  width: number
  height: number
}

export const ASPECT_RATIO_PRESETS: readonly AspectRatioPreset[] = [
  { id: 'square', label: 'Square', ratio: '1:1', width: 1024, height: 1024 },
  { id: 'landscape', label: 'Widescreen', ratio: '16:9', width: 1344, height: 768 },
  { id: 'portrait', label: 'Vertical', ratio: '9:16', width: 768, height: 1344 },
  { id: 'editorial', label: 'Editorial', ratio: '4:3', width: 1152, height: 896 },
  { id: 'poster', label: 'Poster', ratio: '3:4', width: 896, height: 1152 },
] as const

export const PLAYGROUND_SAMPLE_PROMPTS: readonly { label: string; prompt: string; style: string }[] = [
  {
    label: 'Architecture',
    prompt:
      'Minimalist limestone courtyard pavilion at golden hour, long architectural shadows, serene reflection pool',
    style: 'photorealistic',
  },
  {
    label: 'Product Shot',
    prompt:
      'Matte terracotta ceramic espresso cup on brushed walnut counter, soft directional window light, studio macro',
    style: 'minimalist',
  },
  {
    label: 'Editorial Art',
    prompt:
      'Sunlit botanical conservatory filled with palms and brass planters, warm painterly brushwork, editorial illustration',
    style: 'watercolor',
  },
  {
    label: 'Typography',
    prompt:
      'Heavyweight cotton tote bag displaying clean serif print reading PICTURA STUDIO on warm travertine ledge',
    style: 'photorealistic',
  },
] as const

export interface ApiEndpointDoc {
  method: 'GET' | 'POST'
  path: string
  title: string
  category: 'Generation' | 'Audio (Beta)' | 'Utilities' | 'Discovery'
  creditNote: string
  authRequired: boolean
  desc: string
  params: {
    name: string
    type: string
    required: boolean
    desc: string
  }[]
  sampleBody?: Record<string, unknown>
  response: Record<string, unknown>
}

export const API_ENDPOINTS: readonly ApiEndpointDoc[] = [
  {
    method: 'POST',
    path: '/api/v1/generate',
    title: 'Generate Image',
    category: 'Generation',
    creditNote: 'pi-1.0: $0.10 (₦155) · pi-1.5-turbo: $0.30 (₦465)',
    authRequired: true,
    desc: 'Generate a single image from a text prompt using any Pictura image model (pi-1.5-turbo, pi-2.0-pro, pi-atelier, or pi-1.0). Returns both top-level fields (url, credits_used) and a nested data object for broad SDK compatibility.',
    params: [
      {
        name: 'prompt',
        type: 'string',
        required: true,
        desc: 'Text description of the image (1–2,000 characters).',
      },
      {
        name: 'model',
        type: 'string',
        required: false,
        desc: 'Model ID: "pi-1.5-turbo" (default), "pi-2.0-pro", "pi-atelier", or "pi-1.0".',
      },
      {
        name: 'size',
        type: 'string',
        required: false,
        desc: 'Shorthand "WIDTHxHEIGHT" string such as "1024x1024" or "1344x768".',
      },
      {
        name: 'width',
        type: 'number',
        required: false,
        desc: 'Explicit image width in pixels (256–2048). Default: 1024.',
      },
      {
        name: 'height',
        type: 'number',
        required: false,
        desc: 'Explicit image height in pixels (256–2048). Default: 1024.',
      },
      {
        name: 'style',
        type: 'string',
        required: false,
        desc: 'Optional style preset key (photorealistic, minimalist, anime, watercolor, etc.). Alias: style_preset.',
      },
      {
        name: 'negative_prompt',
        type: 'string',
        required: false,
        desc: 'Elements to avoid in the generated image.',
      },
    ],
    sampleBody: {
      model: 'pi-1.5-turbo',
      prompt: 'Warm travertine courtyard pavilion at golden hour, architectural photography',
      size: '1024x1024',
      style: 'photorealistic',
    },
    response: {
      success: true,
      id: 'img_1733529100_a4f2c9',
      url: 'https://cdn.picturaai.sbs/pictura/api-v1/img_a4f2c9.png',
      model: 'pi-1.5-turbo',
      size: '1024x1024',
      width: 1024,
      height: 1024,
      credits_used: 0.3,
      credits_remaining: 14.7,
      currency: 'USD',
      generation_time_ms: 3420,
    },
  },
  {
    method: 'POST',
    path: '/api/v1/audio/generate',
    title: 'Generate Audio (Beta)',
    category: 'Audio (Beta)',
    creditNote: '2× base ($0.20 / ₦310)',
    authRequired: true,
    desc: 'Compose 44.1 kHz stereo vocals, Afrobeats, Amapiano, Highlife, and studio instrumentals using PicturaSound v1 (Public Beta).',
    params: [
      {
        name: 'prompt',
        type: 'string',
        required: true,
        desc: 'Musical style, instruments, arrangement, and vocal mood.',
      },
      {
        name: 'model',
        type: 'string',
        required: false,
        desc: 'Audio model ID. Default: "picturasound-v1".',
      },
      {
        name: 'bpm',
        type: 'number',
        required: false,
        desc: 'Target tempo in beats per minute (60–180).',
      },
    ],
    sampleBody: {
      model: 'picturasound-v1',
      prompt: 'Sunlit Afrobeats groove with talking drums and warm electric piano',
      bpm: 108,
    },
    response: {
      success: true,
      id: 'aud_1733529310_s9m4k1',
      url: 'https://cdn.picturaai.sbs/pictura/audio/aud_s9m4k1.mp3',
      model: 'picturasound-v1',
      sampleRate: 44100,
      bpm: 108,
      creditsUsed: 0.2,
    },
  },
  {
    method: 'POST',
    path: '/api/v1/batch',
    title: 'Create Batch Job',
    category: 'Generation',
    creditNote: 'Per-model rate × completed images',
    authRequired: true,
    desc: 'Submit multiple prompts for asynchronous generation. Maximum prompts per request depends on your tier: Free (10), Pro (20), Enterprise (50). Only successfully completed images are charged.',
    params: [
      {
        name: 'prompts',
        type: 'string[]',
        required: true,
        desc: 'Non-empty array of prompts (each 1–2,000 characters).',
      },
      {
        name: 'model',
        type: 'string',
        required: false,
        desc: 'Image model ID applied to every prompt in the batch. Default: "pi-1.5-turbo".',
      },
      {
        name: 'style',
        type: 'string',
        required: false,
        desc: 'Optional style preset applied to all prompts. Alias: style_preset.',
      },
      {
        name: 'size',
        type: 'string',
        required: false,
        desc: '"WIDTHxHEIGHT" dimensions (256–2048 px) for all images.',
      },
      {
        name: 'width / height',
        type: 'number',
        required: false,
        desc: 'Explicit width and height in pixels (256–2048). Default: 1024.',
      },
    ],
    sampleBody: {
      model: 'pi-1.5-turbo',
      prompts: [
        'Ceramic pour-over carafe on travertine countertop',
        'Linen notebook and brass pen in morning sunlight',
      ],
      size: '1024x1024',
    },
    response: {
      success: true,
      batch_id: 412,
      jobId: '412',
      status: 'pending',
      total_images: 2,
      estimated_time_seconds: 10,
      status_url: '/api/v1/batch/412',
    },
  },
  {
    method: 'GET',
    path: '/api/v1/batch/{id}',
    title: 'Get Batch Status',
    category: 'Generation',
    creditNote: 'Free (0 credits)',
    authRequired: true,
    desc: 'Poll progress, completed image URLs, and per-item errors for a submitted batch job. Status transitions from pending → processing → completed (or failed).',
    params: [
      {
        name: 'id',
        type: 'path string',
        required: true,
        desc: 'The jobId / batch_id returned by POST /api/v1/batch.',
      },
    ],
    response: {
      success: true,
      jobId: '412',
      status: 'completed',
      total_images: 2,
      completed_images: 2,
      failed_images: 0,
      model: 'pi-1.5-turbo',
      credits_used: 0.6,
      images: [
        { prompt: 'Ceramic pour-over carafe...', url: 'https://cdn.picturaai.sbs/pictura/batch/1.png' },
        { prompt: 'Linen notebook and brass pen...', url: 'https://cdn.picturaai.sbs/pictura/batch/2.png' },
      ],
    },
  },
  {
    method: 'POST',
    path: '/api/v1/enhance-prompt',
    title: 'Enhance Prompt',
    category: 'Utilities',
    creditNote: '0.1× base ($0.01 / ₦16)',
    authRequired: true,
    desc: 'Expand a brief idea into a rich, production-ready art-direction prompt plus three lighting/framing variations.',
    params: [
      {
        name: 'prompt',
        type: 'string',
        required: true,
        desc: 'Original short prompt to expand (max 2,000 chars).',
      },
      {
        name: 'style',
        type: 'string',
        required: false,
        desc: 'Optional target style to weave naturally into the expanded prompt.',
      },
    ],
    sampleBody: {
      prompt: 'espresso machine on wood table',
      style: 'photorealistic',
    },
    response: {
      success: true,
      original_prompt: 'espresso machine on wood table',
      enhanced_prompt:
        'Brushed stainless espresso machine resting on a warm walnut table, soft directional morning window light, crisp reflections, editorial photography',
      suggestions: ['...'],
      credits_used: 0.01,
    },
  },
  {
    method: 'POST',
    path: '/api/v1/remove-background',
    title: 'Remove Background',
    category: 'Utilities',
    creditNote: '0.5× base ($0.05 / ₦78)',
    authRequired: true,
    desc: 'Isolate the foreground subject and return a transparent PNG from a public HTTPS image URL or base64 data URI (max 20 MB). Private/local IPs are blocked for security.',
    params: [
      {
        name: 'image_url',
        type: 'string',
        required: true,
        desc: 'Public http(s) image URL or base64 data:image/(png|jpeg|webp) URI. Alias: image.',
      },
    ],
    sampleBody: {
      image_url: 'https://example.com/product-photo.jpg',
    },
    response: {
      success: true,
      url: 'https://cdn.picturaai.sbs/pictura/bg-removed/item.png',
      credits_used: 0.05,
      generation_time_ms: 2180,
    },
  },
  {
    method: 'POST',
    path: '/api/v1/upscale',
    title: 'Upscale Image',
    category: 'Utilities',
    creditNote: '0.5× base ($0.05 / ₦78)',
    authRequired: true,
    desc: 'Enhance image sharpness and resolution by 2x, 3x, or 4x using super-resolution with automatic multi-provider failover.',
    params: [
      {
        name: 'image_url',
        type: 'string',
        required: true,
        desc: 'Public http(s) image URL or base64 data URI. Alias: image.',
      },
      {
        name: 'scale',
        type: 'number',
        required: false,
        desc: 'Integer upscale multiplier: 2, 3, or 4. Default: 2.',
      },
    ],
    sampleBody: {
      image_url: 'https://example.com/product-photo.jpg',
      scale: 2,
    },
    response: {
      success: true,
      url: 'https://cdn.picturaai.sbs/pictura/upscaled/item-2x.png',
      scale: 2,
      credits_used: 0.05,
      generation_time_ms: 3910,
    },
  },
  {
    method: 'GET',
    path: '/api/v1/models',
    title: 'List Models',
    category: 'Discovery',
    creditNote: 'Free (no auth required)',
    authRequired: false,
    desc: 'Fetch the live catalog of Pictura image & audio models, dimension bounds, capabilities, and localized per-image pricing.',
    params: [],
    response: {
      success: true,
      models: [
        {
          id: 'pi-1.5-turbo',
          name: 'Pictura 1.5 Turbo',
          creditCost: 3,
          priceUsd: 0.3,
          defaultSize: '1024x1024',
          minDimension: 256,
          maxDimension: 2048,
          recommended: true,
        },
        {
          id: 'pi-1.0',
          name: 'Pictura 1.0',
          creditCost: 1,
          priceUsd: 0.1,
          defaultSize: '1024x1024',
          minDimension: 256,
          maxDimension: 2048,
          recommended: false,
        },
      ],
      pricing: {
        starter_credits_usd: 15,
        per_image_usd: COST_PER_IMAGE_USD,
        local_prices: { USD: API_V1_LOCAL_PRICES.USD, NGN: API_V1_LOCAL_PRICES.NGN, GBP: API_V1_LOCAL_PRICES.GBP },
      },
    },
  },
] as const

export interface ApiErrorDoc {
  status: number
  code: string
  meaning: string
  fix: string
}

export const API_ERROR_CODES: readonly ApiErrorDoc[] = [
  {
    status: 400,
    code: 'missing_prompt / prompt_too_long',
    meaning: 'The prompt field is empty, not a string, or exceeds 2,000 characters.',
    fix: 'Trim and validate user input before sending the request.',
  },
  {
    status: 400,
    code: 'invalid_dimensions',
    meaning: 'size is malformed or width/height falls outside 256–2048 px.',
    fix: 'Use "WIDTHxHEIGHT" (e.g. "1024x1024") or integers between 256 and 2048.',
  },
  {
    status: 400,
    code: 'invalid_image_url / invalid_scale',
    meaning: 'Source image URL is private/invalid or upscale scale is not 2, 3, or 4.',
    fix: 'Pass a public HTTPS URL or base64 data URI (<= 20 MB) and scale in {2, 3, 4}.',
  },
  {
    status: 401,
    code: 'unauthorized / invalid_key',
    meaning: 'Missing Authorization header, wrong format, or revoked API key.',
    fix: 'Send "Authorization: Bearer pic_..." using an active key from your dashboard.',
  },
  {
    status: 402,
    code: 'insufficient_credits',
    meaning: 'Your account credit balance is lower than the request cost.',
    fix: 'Top up prepaid credits in /developers/dashboard; response includes required & available amounts.',
  },
  {
    status: 404,
    code: 'not_found',
    meaning: 'Batch job ID does not exist or belongs to a different account.',
    fix: 'Confirm the jobId returned by POST /api/v1/batch and match the API key owner.',
  },
  {
    status: 502,
    code: 'generation_failed / provider_failed',
    meaning: 'Upstream model providers temporarily failed to complete the job.',
    fix: 'Retry with exponential backoff (e.g. 1s, 2s, 4s); failed runs do not deduct credits.',
  },
  {
    status: 503,
    code: 'no_providers_configured',
    meaning: 'Target provider credentials are unavailable on this deployment.',
    fix: 'Verify server environment keys or check status before retrying.',
  },
] as const

export const STYLE_PRESET_DOCS = Object.entries(API_V1_STYLE_PROMPTS).map(([key, expansion]) => ({
  key,
  label: key
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' '),
  expansion,
}))

export const ENDPOINT_CREDIT_MULTIPLIERS = [
  { endpoint: 'POST /api/v1/generate (pi-1.0)', task: 'Foundational image generation', multiplier: '1.0×', usd: '$0.10', ngn: '₦155' },
  { endpoint: 'POST /api/v1/generate (pi-1.5-turbo)', task: 'Flagship fast photorealism', multiplier: '3.0×', usd: '$0.30', ngn: '₦465' },
  { endpoint: 'POST /api/v1/generate (pi-2.0-pro)', task: 'Precision typography & studio packaging', multiplier: '4.0×', usd: '$0.40', ngn: '₦620' },
  { endpoint: 'POST /api/v1/batch', task: 'Batch image generation', multiplier: 'Per model × count', usd: '$0.10–$0.40 / img', ngn: '₦155–₦620 / img' },
  { endpoint: 'POST /api/v1/audio/generate', task: 'PicturaSound v1 music & vocals (Beta)', multiplier: '2.0×', usd: '$0.20', ngn: '₦310' },
  { endpoint: 'POST /api/v1/upscale', task: '2x–4x super-resolution upscale', multiplier: '0.5×', usd: '$0.05', ngn: '₦78' },
  { endpoint: 'POST /api/v1/remove-background', task: 'Transparent PNG cutout', multiplier: '0.5×', usd: '$0.05', ngn: '₦78' },
  { endpoint: 'POST /api/v1/enhance-prompt', task: 'Prompt expansion + 3 variations', multiplier: '0.1×', usd: '$0.01', ngn: '₦16' },
  { endpoint: 'GET /api/v1/models · GET /api/v1/batch/{id}', task: 'Catalog & status polling', multiplier: '0×', usd: 'Free', ngn: 'Free' },
] as const

function escapeDoubleQuotes(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ')
}

export function buildModelSnippet(modelId: string, lang: DocsCodeLang): string {
  const spec = MODEL_DOCS.find((m) => m.id === modelId) ?? MODEL_DOCS[0]
  const isAudio = spec.modality === 'Audio'
  const url = `https://picturaai.sbs${spec.endpoint}`
  const bodyObj: Record<string, unknown> = isAudio
    ? {
        model: spec.id,
        prompt: spec.samplePrompt,
        bpm: spec.sampleBpm ?? 108,
      }
    : {
        model: spec.id,
        prompt: spec.samplePrompt,
        size: '1024x1024',
      }

  return formatRequestSnippet({
    method: 'POST',
    url,
    body: bodyObj,
    lang,
    authRequired: true,
    responseField: 'url',
  })
}

export interface PlaygroundSnippetOptions {
  apiKey?: string
  prompt: string
  model: string
  width: number
  height: number
  style?: string
  negativePrompt?: string
  bpm?: number
  lang: DocsCodeLang
}

export function buildPlaygroundSnippet(options: PlaygroundSnippetOptions): string {
  const isAudio = options.model === 'picturasound-v1'
  const cleanPrompt =
    options.prompt.trim() ||
    (isAudio
      ? 'Sunlit Afrobeats groove with talking drums and warm electric piano'
      : 'Warm travertine courtyard pavilion at golden hour, architectural photography')

  const body: Record<string, unknown> = isAudio
    ? {
        model: options.model,
        prompt: cleanPrompt,
        bpm: options.bpm ?? 108,
      }
    : {
        model: options.model,
        prompt: cleanPrompt,
        width: options.width,
        height: options.height,
        ...(options.style && options.style !== 'none' ? { style: options.style } : {}),
        ...(options.negativePrompt?.trim()
          ? { negative_prompt: options.negativePrompt.trim() }
          : {}),
      }

  const keyToken = options.apiKey?.trim() ? 'YOUR_PICTURA_API_KEY' : 'pic_your_api_key'

  return formatRequestSnippet({
    method: 'POST',
    url: isAudio ? 'https://picturaai.sbs/api/v1/audio/generate' : 'https://picturaai.sbs/api/v1/generate',
    body,
    lang: options.lang,
    authRequired: true,
    keyPlaceholder: keyToken,
    responseField: 'url',
  })
}

export function buildEndpointSnippet(endpoint: ApiEndpointDoc, lang: DocsCodeLang): string {
  const url = `https://picturaai.sbs${endpoint.path.replace('{id}', '412')}`
  return formatRequestSnippet({
    method: endpoint.method,
    url,
    body: endpoint.sampleBody,
    lang,
    authRequired: endpoint.authRequired,
    responseField: endpoint.path.includes('models')
      ? 'models'
      : endpoint.path.includes('enhance-prompt')
        ? 'enhanced_prompt'
        : endpoint.path.includes('batch')
          ? 'status'
          : 'url',
  })
}

function formatRequestSnippet({
  method,
  url,
  body,
  lang,
  authRequired,
  keyPlaceholder = 'pic_your_api_key',
  responseField = 'url',
}: {
  method: 'GET' | 'POST'
  url: string
  body?: Record<string, unknown>
  lang: DocsCodeLang
  authRequired: boolean
  keyPlaceholder?: string
  responseField?: string
}): string {
  const jsonPretty = body ? JSON.stringify(body, null, 2) : ''

  if (lang === 'curl') {
    if (method === 'GET') {
      return authRequired
        ? `curl "${url}" \\\n  -H "Authorization: Bearer ${keyPlaceholder}"`
        : `curl "${url}"`
    }
    const singleEscaped = jsonPretty.replace(/'/g, "'\\''")
    return `curl -X POST "${url}" \\\n  -H "Authorization: Bearer ${keyPlaceholder}" \\\n  -H "Content-Type: application/json" \\\n  -d '${singleEscaped}'`
  }

  if (lang === 'python') {
    const lines = ['import os', 'import requests', '']
    if (method === 'GET') {
      if (authRequired) {
        lines.push(
          `response = requests.get(`,
          `    "${url}",`,
          `    headers={"Authorization": f"Bearer {os.environ['PICTURA_API_KEY']}"},`,
          `)`
        )
      } else {
        lines.push(`response = requests.get("${url}")`)
      }
    } else {
      const pyJson = jsonPretty
        .split('\n')
        .map((line, idx) => (idx === 0 ? line : `    ${line}`))
        .join('\n')
      lines.push(
        `response = requests.post(`,
        `    "${url}",`,
        `    headers={`,
        `        "Authorization": f"Bearer {os.environ['PICTURA_API_KEY']}",`,
        `        "Content-Type": "application/json",`,
        `    },`,
        `    json=${pyJson},`,
        `)`
      )
    }
    lines.push('', `data = response.json()`, `print(data["${escapeDoubleQuotes(responseField)}"])`)
    return lines.join('\n')
  }

  if (lang === 'nextjs') {
    if (method === 'GET') {
      return `import { NextResponse } from "next/server";

export async function GET() {
  const res = await fetch("${url}"${
        authRequired
          ? `, {
    headers: { Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\` },
  }`
          : ''
      });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}`
    }
    const indentedBody = jsonPretty
      .split('\n')
      .map((line, idx) => (idx === 0 ? line : `    ${line}`))
      .join('\n')
    return `import { NextResponse } from "next/server";

export async function POST() {
  const res = await fetch("${url}", {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(${indentedBody}),
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}`
  }

  // TypeScript
  if (method === 'GET') {
    return `const response = await fetch("${url}"${
      authRequired
        ? `, {
  headers: {
    Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\`,
  },
}`
        : ''
    });

const data = await response.json();
console.log(data.${responseField});`
  }

  const indentedTs = jsonPretty
    .split('\n')
    .map((line, idx) => (idx === 0 ? line : `  ${line}`))
    .join('\n')
  return `const response = await fetch("${url}", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(${indentedTs}),
});

const data = await response.json();
console.log(data.${responseField});`
}

export function getRegisteredApiModelIds(): string[] {
  return API_V1_MODELS.map((m) => m.id)
}

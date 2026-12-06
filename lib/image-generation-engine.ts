const PROVIDER_TIMEOUT_MS = 35_000

export class ImageEngineError extends Error {
  code: 'no_providers_configured' | 'generation_failed'
  status: number

  constructor(
    message: string,
    code: 'no_providers_configured' | 'generation_failed',
    status: number
  ) {
    super(message)
    this.name = 'ImageEngineError'
    this.code = code
    this.status = status
  }
}

type ProviderFn = (prompt: string, width: number, height: number) => Promise<string>

function hasEnv(...keys: string[]): boolean {
  return keys.some((key) => Boolean(process.env[key]?.trim()))
}

function getStabilityAspectRatio(width: number, height: number): string {
  const ratio = width / height
  if (Math.abs(ratio - 1) < 0.08) return '1:1'
  if (ratio >= 1.65) return '16:9'
  if (ratio >= 1.4) return '3:2'
  if (ratio > 1.08) return '4:3'
  if (ratio <= 0.62) return '9:16'
  if (ratio <= 0.72) return '2:3'
  return '3:4'
}

async function pollDashScopeTask(
  baseUrl: string,
  apiKey: string,
  taskId: string
): Promise<string> {
  for (let i = 0; i < 30; i++) {
    await new Promise((resolve) => setTimeout(resolve, 1800))
    const response = await fetch(`${baseUrl}/api/v1/tasks/${taskId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) continue
    const data = await response.json()
    const output = data.output || {}
    const url =
      output.results?.[0]?.url ||
      output.images?.[0]?.url ||
      output.image_url ||
      output.url
    if (url) return url
    if (output.task_status === 'FAILED' || output.task_status === 'CANCELED') {
      throw new Error(output.message || 'DashScope generation failed')
    }
  }
  throw new Error('DashScope generation timed out')
}

async function generateWithAlibaba(prompt: string, width: number, height: number): Promise<string> {
  const apiKey =
    process.env.ALIBABA_API_KEY ||
    process.env.DASHSCOPE_API_KEY ||
    process.env.ALIBABA_DASHSCOPE_API_KEY
  if (!apiKey) throw new Error('Alibaba/DashScope not configured')

  const baseUrls = [
    'https://dashscope-intl.aliyuncs.com',
    'https://dashscope.aliyuncs.com',
  ]
  const candidateModels = [
    process.env.ALIBABA_IMAGE_MODEL,
    'wan2.2-t2i-plus',
    'wan2.2-t2i',
    'wanx2.1-t2i-turbo',
  ].filter((m): m is string => Boolean(m))

  const sizeStr = `${width}*${height}`
  let lastError = 'Alibaba DashScope generation failed'

  for (const baseUrl of baseUrls) {
    for (const model of candidateModels) {
      try {
        const response = await fetch(
          `${baseUrl}/api/v1/services/aigc/text2image/image-synthesis`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
              'X-DashScope-Async': 'enable',
            },
            body: JSON.stringify({
              model,
              input: { prompt: prompt.trim() },
              parameters: { size: sizeStr, n: 1 },
            }),
            signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
          }
        )

        if (!response.ok) {
          const text = await response.text().catch(() => '')
          lastError = `DashScope ${model} (${response.status}): ${text.slice(0, 160)}`
          continue
        }

        const data = await response.json()
        const taskId = data.output?.task_id
        if (taskId) {
          return await pollDashScopeTask(baseUrl, apiKey, taskId)
        }
        const directUrl =
          data.output?.results?.[0]?.url ||
          data.output?.images?.[0]?.url ||
          data.output?.image_url ||
          data.output?.url
        if (directUrl) return directUrl
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err)
      }
    }
  }

  throw new Error(lastError)
}

async function generateWithStability(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.STABILITY_API_KEY
  if (!apiKey) throw new Error('Stability not configured')

  const formData = new FormData()
  formData.append('prompt', prompt.trim())
  formData.append('output_format', 'png')
  formData.append('aspect_ratio', getStabilityAspectRatio(width, height))
  formData.append('model', 'sd3-large')

  const response = await fetch('https://api.stability.ai/v2beta/stable-image/generate/sd3', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'image/*',
    },
    body: formData,
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (response.ok) {
    const buffer = await response.arrayBuffer()
    return `data:image/png;base64,${Buffer.from(buffer).toString('base64')}`
  }

  throw new Error(`Stability generation failed (${response.status})`)
}

async function generateWithOpenAI(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OpenAI not configured')

  const size = width === height ? '1024x1024' : width > height ? '1792x1024' : '1024x1792'
  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model: 'dall-e-3', prompt: prompt.trim(), n: 1, size }),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`OpenAI generation failed (${response.status})`)
  const data = await response.json()
  if (data.data?.[0]?.url) return data.data[0].url
  throw new Error('No image returned from OpenAI')
}

async function generateWithFal(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.FAL_KEY
  if (!apiKey) throw new Error('Fal not configured')

  const response = await fetch('https://fal.run/fal-ai/flux/schnell', {
    method: 'POST',
    headers: {
      Authorization: `Key ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt: prompt.trim(),
      image_size: { width, height },
      num_images: 1,
    }),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`Fal failed (${response.status})`)
  const data = await response.json()
  if (data.images?.[0]?.url) return data.images[0].url
  throw new Error('No image returned from Fal')
}

async function generateWithTogether(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.TOGETHER_API_KEY
  if (!apiKey) throw new Error('Together not configured')

  const response = await fetch('https://api.together.xyz/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'black-forest-labs/FLUX.1-schnell-Free',
      prompt: prompt.trim(),
      width,
      height,
      n: 1,
    }),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`Together failed (${response.status})`)
  const data = await response.json()
  if (data.data?.[0]?.url) return data.data[0].url
  throw new Error('No image returned from Together')
}

async function generateWithFireworks(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.FIREWORKS_API_KEY
  if (!apiKey) throw new Error('Fireworks not configured')

  const response = await fetch('https://api.fireworks.ai/inference/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'accounts/fireworks/models/flux-1-schnell-fp8',
      prompt: prompt.trim(),
      n: 1,
      size: `${width}x${height}`,
    }),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`Fireworks failed (${response.status})`)
  const data = await response.json()
  if (data.data?.[0]?.url) return data.data[0].url
  throw new Error('No image returned from Fireworks')
}

async function generateWithDeepInfra(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.DEEPINFRA_API_KEY
  if (!apiKey) throw new Error('DeepInfra not configured')

  const response = await fetch('https://api.deepinfra.com/v1/inference/black-forest-labs/FLUX-1-schnell', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt: prompt.trim(), width, height }),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`DeepInfra failed (${response.status})`)
  const data = await response.json()
  if (data.images?.[0]) return data.images[0]
  throw new Error('No image returned from DeepInfra')
}

async function generateWithReplicate(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.REPLICATE_API_TOKEN
  if (!apiKey) throw new Error('Replicate not configured')

  const response = await fetch('https://api.replicate.com/v1/predictions', {
    method: 'POST',
    headers: {
      Authorization: `Token ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      version: 'black-forest-labs/flux-schnell',
      input: { prompt: prompt.trim(), width, height },
    }),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`Replicate failed (${response.status})`)
  const prediction = await response.json()

  for (let i = 0; i < 45; i++) {
    await new Promise((r) => setTimeout(r, 1200))
    const res = await fetch(`https://api.replicate.com/v1/predictions/${prediction.id}`, {
      headers: { Authorization: `Token ${apiKey}` },
      signal: AbortSignal.timeout(15_000),
    })
    const status = await res.json()
    if (status.status === 'succeeded' && status.output) {
      return Array.isArray(status.output) ? status.output[0] : status.output
    }
    if (status.status === 'failed' || status.status === 'canceled') {
      throw new Error('Replicate prediction failed')
    }
  }
  throw new Error('Replicate timed out')
}

async function generateWithBFL(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.BFL_API_KEY
  if (!apiKey) throw new Error('BFL not configured')

  const response = await fetch('https://api.bfl.ml/v1/flux-pro-1.1', {
    method: 'POST',
    headers: { 'X-Key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: prompt.trim(), width, height }),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`BFL failed (${response.status})`)
  const { id } = await response.json()

  for (let i = 0; i < 45; i++) {
    await new Promise((r) => setTimeout(r, 1200))
    const res = await fetch(`https://api.bfl.ml/v1/get_result?id=${id}`, {
      headers: { 'X-Key': apiKey },
      signal: AbortSignal.timeout(15_000),
    })
    const result = await res.json()
    if (result.status === 'Ready' && result.result?.sample) return result.result.sample
    if (result.status === 'Error' || result.status === 'Failed') {
      throw new Error('BFL generation failed')
    }
  }
  throw new Error('BFL timed out')
}

async function generateWithLeonardo(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.LEONARDO_API_KEY
  if (!apiKey) throw new Error('Leonardo not configured')

  const createResponse = await fetch('https://cloud.leonardo.ai/api/rest/v1/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt: prompt.trim(),
      modelId: '6b645e3a-d64f-4341-a6d8-7a3690fbf042',
      width: Math.min(width, 1024),
      height: Math.min(height, 1024),
      num_images: 1,
    }),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (!createResponse.ok) throw new Error(`Leonardo failed (${createResponse.status})`)
  const createData = await createResponse.json()
  const generationId = createData.sdGenerationJob?.generationId
  if (!generationId) throw new Error('No generation ID from Leonardo')

  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 1800))
    const statusResponse = await fetch(
      `https://cloud.leonardo.ai/api/rest/v1/generations/${generationId}`,
      {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(15_000),
      }
    )
    if (!statusResponse.ok) continue
    const statusData = await statusResponse.json()
    const images = statusData.generations_by_pk?.generated_images
    if (images?.[0]?.url) return images[0].url
  }
  throw new Error('Leonardo timed out')
}

async function generateWithZyLabs(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.ZYLABS_API_KEY
  if (!apiKey) throw new Error('ZyLabs not configured')

  const params = new URLSearchParams({
    prompt: prompt.trim(),
    width: String(width),
    height: String(height),
  })
  const apiUrl = `https://zylalabs.com/api/10640/ai+image+generator+nano+banana+api/20188/text+to+image?${params.toString()}`
  const response = await fetch(apiUrl, {
    method: 'GET',
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`ZyLabs failed (${response.status})`)
  const data = await response.json()
  const url =
    data.url ||
    data.image_url ||
    data.image ||
    data.output?.url ||
    data.data?.[0]?.url
  if (url) return url
  if (data.base64) return `data:image/png;base64,${data.base64}`
  throw new Error('No image returned from ZyLabs')
}

async function generateWithMistral(prompt: string, width: number, height: number): Promise<string> {
  const apiKey = process.env.MISTRAL_API_KEY
  if (!apiKey) throw new Error('Mistral not configured')

  const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'pixtral-large-latest',
      messages: [
        { role: 'user', content: `Generate an image (${width}x${height}): ${prompt.trim()}` },
      ],
      tools: [{ type: 'image_generation' }],
      tool_choice: 'auto',
    }),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })

  if (!response.ok) throw new Error(`Mistral failed (${response.status})`)
  const data = await response.json()
  const toolCalls = data.choices?.[0]?.message?.tool_calls
  if (toolCalls?.[0]?.function?.output) return toolCalls[0].function.output
  throw new Error('No image returned from Mistral')
}

async function generateWithHuggingFace(prompt: string): Promise<string> {
  const apiKey = process.env.HUGGINGFACE_API_KEY
  if (!apiKey) throw new Error('HuggingFace not configured')

  const response = await fetch(
    'https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ inputs: prompt.trim() }),
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    }
  )

  if (!response.ok) throw new Error(`HuggingFace failed (${response.status})`)
  const imageBlob = await response.arrayBuffer()
  return `data:image/png;base64,${Buffer.from(imageBlob).toString('base64')}`
}

interface ProviderEntry {
  name: string
  envKeys: string[]
  run: ProviderFn
}

const ALL_PROVIDERS: Record<string, ProviderEntry> = {
  alibaba: {
    name: 'alibaba',
    envKeys: ['ALIBABA_API_KEY', 'DASHSCOPE_API_KEY', 'ALIBABA_DASHSCOPE_API_KEY'],
    run: generateWithAlibaba,
  },
  stability: {
    name: 'stability',
    envKeys: ['STABILITY_API_KEY'],
    run: generateWithStability,
  },
  openai: {
    name: 'openai',
    envKeys: ['OPENAI_API_KEY'],
    run: generateWithOpenAI,
  },
  fal: {
    name: 'fal',
    envKeys: ['FAL_KEY'],
    run: generateWithFal,
  },
  bfl: {
    name: 'bfl',
    envKeys: ['BFL_API_KEY'],
    run: generateWithBFL,
  },
  together: {
    name: 'together',
    envKeys: ['TOGETHER_API_KEY'],
    run: generateWithTogether,
  },
  fireworks: {
    name: 'fireworks',
    envKeys: ['FIREWORKS_API_KEY'],
    run: generateWithFireworks,
  },
  deepinfra: {
    name: 'deepinfra',
    envKeys: ['DEEPINFRA_API_KEY'],
    run: generateWithDeepInfra,
  },
  replicate: {
    name: 'replicate',
    envKeys: ['REPLICATE_API_TOKEN'],
    run: generateWithReplicate,
  },
  leonardo: {
    name: 'leonardo',
    envKeys: ['LEONARDO_API_KEY'],
    run: generateWithLeonardo,
  },
  zylabs: {
    name: 'zylabs',
    envKeys: ['ZYLABS_API_KEY'],
    run: generateWithZyLabs,
  },
  mistral: {
    name: 'mistral',
    envKeys: ['MISTRAL_API_KEY'],
    run: generateWithMistral,
  },
  huggingface: {
    name: 'huggingface',
    envKeys: ['HUGGINGFACE_API_KEY'],
    run: generateWithHuggingFace,
  },
}

function getProviderOrder(model?: string): ProviderEntry[] {
  const orderKeys =
    model === 'qwen-image-2.0-pro' || model === 'alibaba' || model === 'pi-1.5-turbo'
      ? [
          'alibaba',
          'stability',
          'fal',
          'openai',
          'bfl',
          'together',
          'fireworks',
          'deepinfra',
          'replicate',
          'leonardo',
          'zylabs',
          'mistral',
          'huggingface',
        ]
      : model === 'pi-1.0'
        ? [
            'leonardo',
            'stability',
            'alibaba',
            'fal',
            'together',
            'openai',
            'bfl',
            'fireworks',
            'deepinfra',
            'replicate',
            'zylabs',
            'mistral',
            'huggingface',
          ]
        : [
            'stability',
            'alibaba',
            'fal',
            'openai',
            'bfl',
            'replicate',
            'together',
            'fireworks',
            'deepinfra',
            'leonardo',
            'zylabs',
            'mistral',
            'huggingface',
          ]

  return orderKeys.map((key) => ALL_PROVIDERS[key]).filter(Boolean)
}

export async function generateWithPicturaEngine(
  prompt: string,
  width: number,
  height: number,
  model?: string
): Promise<{ url: string; provider: string }> {
  const ordered = getProviderOrder(model)
  const configured = ordered.filter((p) => hasEnv(...p.envKeys))

  if (configured.length === 0) {
    throw new ImageEngineError(
      'No image generation provider API keys are configured on this server',
      'no_providers_configured',
      503
    )
  }

  for (const provider of configured) {
    try {
      const url = await provider.run(prompt, width, height)
      if (url) return { url, provider: provider.name }
    } catch (error) {
      console.error(`[Pictura Engine] ${provider.name} failed:`, error)
    }
  }

  throw new ImageEngineError(
    'Image generation failed across all configured providers. Please try again shortly.',
    'generation_failed',
    502
  )
}

/**
 * Pictura AI SDK
 * Lightweight client library for Pictura AI REST API v1
 *
 * Usage:
 * const pictura = new PicturaAI({
 *   apiKey: 'pic_your_api_key_here',
 *   baseURL: 'https://picturaai.sbs'
 * })
 *
 * const result = await pictura.generate({
 *   prompt: 'A misty mountain ridge at sunrise',
 *   model: 'pi-1.5-turbo',
 *   width: 1024,
 *   height: 1024,
 * })
 * console.log(result.url)
 */

class PicturaAI {
  constructor(config = {}) {
    this.apiKey = config.apiKey
    this.baseURL = (config.baseURL || 'https://picturaai.sbs').replace(/\/+$/, '')
    this.timeout = config.timeout || 45000

    if (!this.apiKey) {
      throw new Error('API key is required. Get one at https://picturaai.sbs/developers/dashboard')
    }

    if (!this.apiKey.startsWith('pic_') && !this.apiKey.startsWith('pk_')) {
      console.warn('Warning: Pictura API keys normally start with "pic_"')
    }
  }

  async _request(path, options = {}) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)

    try {
      const headers = {
        Authorization: `Bearer ${this.apiKey}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      }

      const response = await fetch(`${this.baseURL}${path}`, {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new PicturaError(
          data.error || `Request failed with status ${response.status}`,
          response.status,
          data
        )
      }

      return data
    } catch (error) {
      clearTimeout(timeoutId)

      if (error && error.name === 'AbortError') {
        throw new Error(`Request timeout after ${this.timeout}ms`)
      }

      if (error instanceof PicturaError) {
        throw error
      }

      throw new Error(`Network error: ${error.message}`)
    }
  }

  async listModels() {
    const data = await this._request('/api/v1/models', { method: 'GET' })
    return data.models || data.data?.models || []
  }

  async generate(options = {}) {
    const {
      prompt,
      model = 'pi-1.5-turbo',
      width = 1024,
      height = 1024,
      size,
      style,
      negative_prompt,
    } = options

    if (!prompt || typeof prompt !== 'string') {
      throw new Error('prompt parameter is required and must be a string')
    }

    const data = await this._request('/api/v1/generate', {
      method: 'POST',
      body: {
        prompt,
        model,
        ...(size ? { size } : { width, height }),
        ...(style ? { style } : {}),
        ...(negative_prompt ? { negative_prompt } : {}),
      },
    })

    const url = data.url || data.image_url || data.imageUrl || data.data?.url
    return {
      success: true,
      id: data.id || data.data?.id,
      url,
      imageUrl: url,
      image_url: url,
      model: data.model || data.data?.model || model,
      creditsUsed: data.credits_used ?? data.usage?.credits_used,
      creditsRemaining: data.credits_remaining ?? data.usage?.credits_remaining,
      currency: data.currency || data.usage?.currency,
    }
  }

  async enhancePrompt(options = {}) {
    const { prompt, style } = options
    if (!prompt || typeof prompt !== 'string') {
      throw new Error('prompt parameter is required and must be a string')
    }

    const data = await this._request('/api/v1/enhance-prompt', {
      method: 'POST',
      body: { prompt, ...(style ? { style } : {}) },
    })

    return {
      success: true,
      originalPrompt: data.original_prompt,
      enhancedPrompt: data.enhancedPrompt || data.enhanced_prompt,
      suggestions: data.suggestions || [],
    }
  }

  async removeBackground(image) {
    if (!image || typeof image !== 'string') {
      throw new Error('image URL or base64 data URI is required')
    }

    const data = await this._request('/api/v1/remove-background', {
      method: 'POST',
      body: { image_url: image },
    })

    return {
      success: true,
      url: data.url || data.imageUrl,
      imageUrl: data.url || data.imageUrl,
      creditsUsed: data.credits_used,
    }
  }

  async upscale(image, scale = 2) {
    if (!image || typeof image !== 'string') {
      throw new Error('image URL or base64 data URI is required')
    }

    const data = await this._request('/api/v1/upscale', {
      method: 'POST',
      body: { image_url: image, scale },
    })

    return {
      success: true,
      url: data.url || data.imageUrl,
      imageUrl: data.url || data.imageUrl,
      scale: data.scale || scale,
      creditsUsed: data.credits_used,
    }
  }

  async createBatch(options = {}) {
    const { prompts, model = 'pi-1.5-turbo', style, width = 1024, height = 1024 } = options
    if (!Array.isArray(prompts) || prompts.length === 0) {
      throw new Error('prompts must be a non-empty array of strings')
    }

    return this._request('/api/v1/batch', {
      method: 'POST',
      body: { prompts, model, ...(style ? { style } : {}), width, height },
    })
  }

  async getBatchStatus(batchId) {
    if (!batchId) throw new Error('batchId is required')
    return this._request(`/api/v1/batch/${encodeURIComponent(String(batchId))}`, {
      method: 'GET',
    })
  }
}

class PicturaError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'PicturaError'
    this.status = status
    this.data = data
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PicturaAI
  module.exports.PicturaError = PicturaError
}

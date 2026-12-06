'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import {
  ArrowLeft,
  Play,
  Copy,
  Download,
  Loader2,
  Clock,
  Terminal,
  ImageIcon,
  Wand2,
  SlidersHorizontal,
  Code,
  CheckCircle,
  XCircle,
  RefreshCw,
} from 'lucide-react'
import { PicturaIcon } from '@/components/pictura/pictura-logo'

const STYLE_PRESETS = [
  { id: 'none', name: 'None', prompt: '' },
  { id: 'photorealistic', name: 'Photorealistic', prompt: 'photorealistic, highly detailed, sharp focus, professional photography' },
  { id: 'anime', name: 'Anime', prompt: 'anime style, vibrant colors, detailed illustration' },
  { id: 'oil-painting', name: 'Oil Painting', prompt: 'oil painting style, rich textures, classical art, museum quality' },
  { id: '3d-render', name: '3D Render', prompt: '3D render, volumetric studio lighting, detailed materials' },
  { id: 'watercolor', name: 'Watercolor', prompt: 'watercolor painting, soft washes, delicate brushstrokes' },
  { id: 'pixel-art', name: 'Pixel Art', prompt: 'pixel art, retro game style, 16-bit' },
  { id: 'sketch', name: 'Sketch', prompt: 'pencil sketch, hand drawn, artistic linework, detailed illustration' },
  { id: 'cyberpunk', name: 'Cyberpunk', prompt: 'cyberpunk style, neon reflections, futuristic architecture' },
  { id: 'fantasy', name: 'Fantasy', prompt: 'fantasy art, atmospheric depth, detailed concept art' },
  { id: 'minimalist', name: 'Minimalist', prompt: 'minimalist design, clean lines, modern editorial aesthetic' },
  { id: 'vintage', name: 'Vintage', prompt: 'vintage analog film photograph, natural grain, warm nostalgic tones' },
]

interface ApiModelOption {
  id: string
  name: string
  recommended?: boolean
}

const DEFAULT_MODELS: ApiModelOption[] = [
  { id: 'pi-1.5-turbo', name: 'Pictura 1.5 Turbo', recommended: true },
  { id: 'pi-1.0', name: 'Pictura 1.0' },
  { id: 'qwen-image-2.0-pro', name: 'Qwen Image 2.0 Pro' },
  { id: 'alibaba', name: 'Alibaba Wan Studio' },
]

interface GenerationResult {
  success: boolean
  imageUrl?: string
  error?: string
  generationTime: number
  model: string
  prompt: string
  creditsUsed?: number
  creditsRemaining?: number
  timestamp: Date
}

export default function APIPlayground() {
  const [apiKey, setApiKey] = useState('')
  const [prompt, setPrompt] = useState('')
  const [model, setModel] = useState('pi-1.5-turbo')
  const [models, setModels] = useState<ApiModelOption[]>(DEFAULT_MODELS)
  const [stylePreset, setStylePreset] = useState('none')
  const [width, setWidth] = useState(1024)
  const [height, setHeight] = useState(1024)
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<GenerationResult | null>(null)
  const [history, setHistory] = useState<GenerationResult[]>([])
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetch('/api/v1/models')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.models) && data.models.length > 0) {
          setModels(data.models)
        }
      })
      .catch(() => {})
  }, [])

  const getFullPrompt = () => {
    const preset = STYLE_PRESETS.find((p) => p.id === stylePreset)
    if (preset && preset.prompt) {
      return `${prompt.trim()}, ${preset.prompt}`
    }
    return prompt.trim()
  }

  const handleGenerate = async () => {
    if (!apiKey.trim()) {
      toast.error('Please enter your API key')
      return
    }
    if (!prompt.trim()) {
      toast.error('Please enter a prompt')
      return
    }

    setGenerating(true)
    const startTime = Date.now()
    const fullPrompt = getFullPrompt()

    try {
      const res = await fetch('/api/v1/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          prompt: fullPrompt,
          model,
          width,
          height,
          ...(stylePreset !== 'none' ? { style: stylePreset } : {}),
        }),
      })

      const data = await res.json().catch(() => ({}))
      const generationTime = Date.now() - startTime
      const resolvedUrl = data.url || data.image_url || data.imageUrl || data.data?.url

      const newResult: GenerationResult = {
        success: res.ok && Boolean(resolvedUrl),
        imageUrl: resolvedUrl,
        error: res.ok ? undefined : data.error || `Request failed (${res.status})`,
        generationTime,
        model,
        prompt: fullPrompt,
        creditsUsed: data.credits_used ?? data.usage?.credits_used,
        creditsRemaining: data.credits_remaining ?? data.usage?.credits_remaining,
        timestamp: new Date(),
      }

      setResult(newResult)

      if (newResult.success) {
        setHistory((prev) => [newResult, ...prev].slice(0, 10))
        toast.success(`Image generated in ${(generationTime / 1000).toFixed(2)}s`)
      } else {
        toast.error(newResult.error || 'Generation failed')
      }
    } catch {
      const generationTime = Date.now() - startTime
      setResult({
        success: false,
        error: 'Network error — please check your connection',
        generationTime,
        model,
        prompt: fullPrompt,
        timestamp: new Date(),
      })
      toast.error('Network error')
    } finally {
      setGenerating(false)
    }
  }

  const copyCode = () => {
    const escapedPrompt = (getFullPrompt() || 'A serene mountain lake at golden hour').replace(/"/g, '\\"')
    const code = `const response = await fetch('https://picturaai.sbs/api/v1/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ${apiKey ? 'YOUR_API_KEY' : 'pic_your_api_key'}',
  },
  body: JSON.stringify({
    prompt: "${escapedPrompt}",
    model: "${model}",
    width: ${width},
    height: ${height},
  }),
});

const data = await response.json();
console.log(data.url);`

    navigator.clipboard.writeText(code)
    setCopied(true)
    toast.success('Code copied to clipboard')
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadImage = async () => {
    if (!result?.imageUrl) return

    try {
      const response = await fetch(result.imageUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pictura-${Date.now()}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
      toast.success('Image downloaded')
    } catch {
      toast.error('Failed to download image')
    }
  }

  const rawPreviewPrompt = prompt.trim() || 'A serene mountain lake at golden hour'
  const previewPrompt =
    rawPreviewPrompt.length > 48 ? `${rawPreviewPrompt.slice(0, 48)}...` : rawPreviewPrompt

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link href="/api-docs" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm">
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">API Docs</span>
              </Link>
              <div className="h-5 w-px bg-border" />
              <div className="flex items-center gap-2">
                <PicturaIcon size={24} />
                <span className="font-semibold text-foreground">API Playground</span>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-md border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              <Terminal className="h-3.5 w-3.5" />
              <span>REST v1</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Panel - Controls */}
          <div className="space-y-6">
            {/* API Key */}
            <Card className="shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Code className="h-4 w-4 text-primary" />
                  API Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="api-key">API Key</Label>
                  <Input
                    id="api-key"
                    type="password"
                    autoComplete="off"
                    placeholder="pic_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Kept in memory for this session only. Manage keys in your{' '}
                    <Link href="/developers/dashboard" className="text-primary hover:underline">
                      developer dashboard
                    </Link>
                    .
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Prompt */}
            <Card className="shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Wand2 className="h-4 w-4 text-primary" />
                  Prompt
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="A majestic lion standing on a cliff at sunset, golden hour lighting..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={4}
                  className="resize-none"
                />

                <div className="space-y-2">
                  <Label>Style Preset</Label>
                  <Select value={stylePreset} onValueChange={setStylePreset}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a style" />
                    </SelectTrigger>
                    <SelectContent>
                      {STYLE_PRESETS.map((preset) => (
                        <SelectItem key={preset.id} value={preset.id}>
                          {preset.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {stylePreset !== 'none' && prompt.trim().length > 0 && (
                  <div className="p-3 bg-muted rounded-lg border border-border/60">
                    <p className="text-xs text-muted-foreground mb-1">Full prompt preview:</p>
                    <p className="text-sm text-foreground">{getFullPrompt()}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Model & Settings */}
            <Card className="shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-primary" />
                  Model &amp; Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Model</Label>
                  <Select value={model} onValueChange={setModel}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {models.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          <div className="flex items-center gap-2">
                            <span>{m.name}</span>
                            {m.recommended && (
                              <Badge variant="secondary" className="text-[10px]">
                                Recommended
                              </Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Width: {width}px</Label>
                    <Slider
                      value={[width]}
                      onValueChange={([v]) => setWidth(v)}
                      min={512}
                      max={1536}
                      step={64}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Height: {height}px</Label>
                    <Slider
                      value={[height]}
                      onValueChange={([v]) => setHeight(v)}
                      min={512}
                      max={1536}
                      step={64}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>Dimensions:</span>
                  <Badge variant="outline">
                    {width}x{height}
                  </Badge>
                  <Badge variant="outline">{(width / height).toFixed(2)}:1</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={generating || !apiKey.trim() || !prompt.trim()}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground h-12"
              size="lg"
            >
              {generating ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Play className="h-5 w-5 mr-2" />
                  Generate Image
                </>
              )}
            </Button>

            {/* Code Snippet */}
            <Card className="shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Code Snippet</CardTitle>
                  <Button variant="ghost" size="sm" onClick={copyCode} aria-label="Copy code snippet">
                    {copied ? <CheckCircle className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <pre className="p-4 bg-zinc-950 text-zinc-200 rounded-lg text-xs overflow-x-auto">
                  <code>{`fetch('https://picturaai.sbs/api/v1/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ${apiKey ? '••••••••' : 'pic_your_api_key'}',
  },
  body: JSON.stringify({
    prompt: "${previewPrompt}",
    model: "${model}",
    width: ${width},
    height: ${height},
  }),
})`}</code>
                </pre>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Results */}
          <div className="space-y-6">
            <Card className="overflow-hidden shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-primary" />
                    Result
                  </CardTitle>
                  {result && (
                    <div className="flex items-center gap-2">
                      {result.success ? (
                        <Badge className="bg-primary/10 text-primary border border-primary/20">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Success
                        </Badge>
                      ) : (
                        <Badge variant="destructive">
                          <XCircle className="h-3 w-3 mr-1" />
                          Failed
                        </Badge>
                      )}
                      <Badge variant="outline" className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {(result.generationTime / 1000).toFixed(2)}s
                      </Badge>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {generating ? (
                  <div className="aspect-square bg-muted rounded-lg flex flex-col items-center justify-center gap-4">
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                      <PicturaIcon
                        size={24}
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">Generating your image...</p>
                  </div>
                ) : result?.success && result.imageUrl ? (
                  <div className="space-y-4">
                    <div className="relative aspect-square bg-muted rounded-lg overflow-hidden border border-border">
                      <Image
                        src={result.imageUrl}
                        alt="Generated image"
                        fill
                        className="object-contain"
                        unoptimized
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" onClick={downloadImage}>
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          navigator.clipboard.writeText(result.imageUrl!)
                          toast.success('URL copied')
                        }}
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        Copy URL
                      </Button>
                    </div>
                  </div>
                ) : result?.error ? (
                  <div className="aspect-square bg-destructive/5 border border-destructive/20 rounded-lg flex flex-col items-center justify-center gap-4 p-6 text-center">
                    <XCircle className="h-10 w-10 text-destructive" />
                    <div>
                      <p className="font-medium text-destructive">Generation Failed</p>
                      <p className="text-sm text-muted-foreground mt-1">{result.error}</p>
                    </div>
                    <Button variant="outline" onClick={handleGenerate}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Try Again
                    </Button>
                  </div>
                ) : (
                  <div className="aspect-square bg-primary/5 rounded-lg flex flex-col items-center justify-center gap-4 p-6 text-center border border-dashed border-primary/30">
                    <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <ImageIcon className="h-7 w-7 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Ready to Generate</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Enter your API key and prompt to test POST /api/v1/generate live
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {history.length > 0 && (
              <Card className="shadow-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Recent Generations</CardTitle>
                  <CardDescription>Your last {history.length} generations</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {history.map((item, index) => (
                      <button
                        key={index}
                        onClick={() => setResult(item)}
                        className="relative aspect-square rounded-lg overflow-hidden bg-muted hover:ring-2 ring-primary transition-all"
                      >
                        {item.imageUrl && (
                          <Image
                            src={item.imageUrl}
                            alt={`Generation ${index + 1}`}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        )}
                        <div className="absolute bottom-0 inset-x-0 bg-black/65 px-1.5 py-1">
                          <p className="text-[10px] text-white truncate">{item.model}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

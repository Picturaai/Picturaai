import spec from '@/docs/api-reference/openapi.json'

export interface DocProperty {
  type: string
  description?: string
  default?: unknown
  example?: unknown
  enum?: string[]
  minimum?: number
  maximum?: number
  maxLength?: number
  format?: string
  items?: { type: string }
}
export interface DocOperation {
  summary: string
  description: string
  security?: Record<string, string[]>[]
  requestBody: { content: Record<string, { schema: { required?: string[]; properties: Record<string, DocProperty> } }> }
  responses: Record<string, { description: string; content?: Record<string, { schema: { properties: Record<string, DocProperty> } }> }>
}
const ids: Record<string, string> = {
  '/api/v1/generate': 'image', '/api/v1/batch': 'batch',
  '/api/generate/video': 'video', '/api/voice/tts': 'tts',
  '/api/voice/clone': 'clone', '/api/voice/stt': 'stt',
  '/api/v1/upscale': 'upscale', '/api/v1/remove-background': 'remove-background',
  '/api/v1/enhance-prompt': 'enhance-prompt',
}
export const DOC_ENDPOINTS = Object.entries(spec.paths).map(([path, item]) => ({
  id: ids[path],
  path,
  method: 'POST',
  operation: item.post as DocOperation,
})).sort((a, b) => Number(!a.path.startsWith('/api/v1/')) - Number(!b.path.startsWith('/api/v1/')))
export const DOC_GUIDES = [
  { id: 'introduction', title: 'Introduction', description: 'Find your way around Pictura’s image, video and voice APIs.' },
  { id: 'quickstart', title: 'Quickstart', description: 'Create an API key and make your first image request.' },
  { id: 'authentication', title: 'Authentication', description: 'API keys, developer sessions and studio access.' },
  { id: 'errors', title: 'Errors & status codes', description: 'Understand error responses and recover from failed requests.' },
]

export function findDocs(query: string) {
  const q = query.trim().toLowerCase()
  return [
    ...DOC_GUIDES,
    ...DOC_ENDPOINTS.map(({ id, path, operation }) => ({
      id, title: operation.summary, description: `${path} ${operation.description} ${Object.keys(Object.values(operation.requestBody.content)[0].schema.properties).join(' ')}`,
    })),
  ].filter(page => `${page.title} ${page.description}`.toLowerCase().includes(q))
}

export function endpointExample(endpoint: typeof DOC_ENDPOINTS[number]) {
  const [contentType, content] = Object.entries(endpoint.operation.requestBody.content)[0]
  const properties = content.schema.properties
  const payload = Object.fromEntries(Object.entries(properties)
    .filter(([name, p]) => content.schema.required?.includes(name) || p.default !== undefined || name === 'image_url')
    .map(([name, p]) => [name, p.example ?? p.default ?? (p.type === 'array' ? ['A warm travertine pavilion at golden hour'] : `YOUR_${name.toUpperCase()}`)]))
  const auth = endpoint.path.startsWith('/api/v1/')
    ? '  -H "Authorization: Bearer $PICTURA_API_KEY"'
    : endpoint.path.startsWith('/api/voice/')
      ? '  --cookie "pictura_session=$PICTURA_SESSION"'
      : ''
  const url = `${spec.servers[0].url}${endpoint.path}`
  const binary = endpoint.id === 'tts'
  const curl = [
    `curl -X POST "${url}"`, auth,
    contentType === 'application/json'
      ? `  -H "Content-Type: application/json"\n  -d '${JSON.stringify(payload, null, 2)}'`
      : Object.entries(properties).filter(([name]) => content.schema.required?.includes(name)).map(([name, p]) => `  -F "${name}=${p.format === 'binary' ? '@sample.wav' : p.example ?? 'Studio Narrator'}"`).join(' \\\n'),
    binary ? '  --output speech.mp3' : '',
  ].filter(Boolean).join(' \\\n')
  // Session-backed studio endpoints are shown with cookie-based cURL only;
  // never imply that a developer API key grants access to them.
  if (!endpoint.path.startsWith('/api/v1/')) return [{ label: 'cURL', code: curl }]
  return [
    { label: 'cURL', code: curl },
    { label: 'JavaScript', code: `const response = await fetch("${url}", {\n  method: "POST",\n  headers: {\n    Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\`,\n    "Content-Type": "application/json",\n  },\n  body: JSON.stringify(${JSON.stringify(payload, null, 2).replace(/\n/g, '\n  ')}),\n});\n\nif (!response.ok) throw new Error(await response.text());\nconst data = await response.json();\nconsole.log(data);` },
    { label: 'Python', code: `import os\nimport requests\n\nresponse = requests.post(\n    "${url}",\n    headers={"Authorization": f"Bearer {os.environ['PICTURA_API_KEY']}"},\n    json=${JSON.stringify(payload, null, 2).replace(/\n/g, '\n    ')},\n)\nresponse.raise_for_status()\nprint(response.json())` },
  ]
}

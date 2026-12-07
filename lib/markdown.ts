/**
 * Sanitizes HTML strings to prevent XSS when rendering rich article content.
 * Strips dangerous elements, inline event handlers, and unsafe URI schemes.
 */
export function sanitizeHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== 'string') return ''

  let clean = rawHtml

  // Strip executable or embedded active tags completely along with their contents
  clean = clean.replace(/<(script|style|iframe|object|embed|applet|form|svg|math|meta|link|base)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
  clean = clean.replace(/<(script|style|iframe|object|embed|applet|form|svg|math|meta|link|base)\b[^>]*\/?>/gi, '')

  // Strip inline event handlers (onclick=, onerror=, onload=, etc.)
  clean = clean.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')

  // Strip srcdoc attributes
  clean = clean.replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')

  // Neutralize javascript:, vbscript:, and data: URIs in href/src/action attributes
  clean = clean.replace(
    /\s(href|src|action)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[^"']*\2/gi,
    ' $1="#"'
  )
  clean = clean.replace(
    /\s(href|src|action)\s*=\s*(?:javascript|vbscript|data):[^\s>]+/gi,
    ' $1="#"'
  )

  return clean
}

function sanitizeLinkUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim()
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  ) {
    return trimmed.replace(/"/g, '&quot;')
  }
  return '#'
}

/**
 * Simple markdown to HTML parser
 * Handles common markdown syntax for blog posts with safe URL sanitization
 */
export function parseMarkdown(markdown: string): string {
  let html = markdown

  // Escape HTML entities first
  html = html
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  // Code blocks (```code```)
  html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (_, _lang, code) => {
    return `<pre class="bg-secondary/50 rounded-xl p-4 overflow-x-auto my-4"><code class="text-sm">${code.trim()}</code></pre>`
  })

  // Inline code (`code`)
  html = html.replace(/`([^`]+)`/g, '<code class="bg-secondary/50 px-1.5 py-0.5 rounded text-sm">$1</code>')

  // Headers
  html = html.replace(/^### (.+)$/gm, '<h3 class="text-xl font-semibold text-foreground mt-8 mb-4">$1</h3>')
  html = html.replace(/^## (.+)$/gm, '<h2 class="text-2xl font-semibold text-foreground mt-10 mb-4">$1</h2>')
  html = html.replace(/^# (.+)$/gm, '<h1 class="text-3xl font-bold text-foreground mt-12 mb-6">$1</h1>')

  // Bold and italic
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold">$1</strong>')
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>')

  // Links [text](url) with protocol validation
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, text, url) => {
    const safeUrl = sanitizeLinkUrl(url)
    return `<a href="${safeUrl}" rel="noopener noreferrer" class="text-primary hover:underline">${text}</a>`
  })

  // Unordered lists
  html = html.replace(/^- (.+)$/gm, '<li class="ml-4 text-muted-foreground">$1</li>')
  html = html.replace(/(<li.*<\/li>\n?)+/g, '<ul class="list-disc list-inside space-y-2 my-4">$&</ul>')

  // Ordered lists
  html = html.replace(/^\d+\. (.+)$/gm, '<li class="ml-4 text-muted-foreground">$1</li>')

  // Paragraphs (double newlines)
  html = html.replace(/\n\n(?!<)/g, '</p><p class="text-muted-foreground leading-relaxed my-4">')

  // Wrap in paragraph if starts with text
  if (!html.startsWith('<')) {
    html = `<p class="text-muted-foreground leading-relaxed my-4">${html}</p>`
  }

  // Clean up empty paragraphs
  html = html.replace(/<p[^>]*>\s*<\/p>/g, '')

  // Fix nested lists
  html = html.replace(/<\/ul>\s*<ul[^>]*>/g, '')

  return sanitizeHtml(html)
}

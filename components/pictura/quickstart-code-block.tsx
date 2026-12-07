'use client'

import { useState } from 'react'
import { Check, ChevronsUpDown, Copy } from 'lucide-react'
import { toast } from 'sonner'

export type QuickstartLang = 'nextjs' | 'typescript' | 'python' | 'curl'

interface HighlightToken {
  text: string
  tone?: 'kw' | 'str' | 'fn' | 'num' | 'dim' | 'base'
}

interface HighlightLine {
  num: number
  tokens: HighlightToken[]
}

const QUICKSTART_SNIPPETS: Record<
  QuickstartLang,
  { label: string; filename: string; raw: string; lines: HighlightLine[] }
> = {
  nextjs: {
    label: 'Next.js',
    filename: 'app/api/generate/route.ts',
    raw: `import { NextResponse } from "next/server";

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
    }),
  });

  const data = await res.json();
  return NextResponse.json({ url: data.url });
}`,
    lines: [
      {
        num: 1,
        tokens: [
          { text: 'import ', tone: 'kw' },
          { text: '{ NextResponse } ', tone: 'base' },
          { text: 'from ', tone: 'kw' },
          { text: '"next/server"', tone: 'str' },
          { text: ';', tone: 'dim' },
        ],
      },
      { num: 2, tokens: [] },
      {
        num: 3,
        tokens: [
          { text: 'export async function ', tone: 'kw' },
          { text: 'POST', tone: 'fn' },
          { text: '(req: Request) {', tone: 'dim' },
        ],
      },
      {
        num: 4,
        tokens: [
          { text: '  const ', tone: 'kw' },
          { text: '{ prompt } = ', tone: 'base' },
          { text: 'await ', tone: 'kw' },
          { text: 'req.', tone: 'base' },
          { text: 'json', tone: 'fn' },
          { text: '();', tone: 'dim' },
        ],
      },
      { num: 5, tokens: [] },
      {
        num: 6,
        tokens: [
          { text: '  const ', tone: 'kw' },
          { text: 'res = ', tone: 'base' },
          { text: 'await ', tone: 'kw' },
          { text: 'fetch', tone: 'fn' },
          { text: '(', tone: 'dim' },
          { text: '"https://picturaai.sbs/api/v1/generate"', tone: 'str' },
          { text: ', {', tone: 'dim' },
        ],
      },
      {
        num: 7,
        tokens: [
          { text: '    method: ', tone: 'base' },
          { text: '"POST"', tone: 'str' },
          { text: ',', tone: 'dim' },
        ],
      },
      {
        num: 8,
        tokens: [
          { text: '    headers: { Authorization: ', tone: 'base' },
          { text: '`Bearer ${process.env.PICTURA_API_KEY}`', tone: 'str' },
          { text: ' },', tone: 'dim' },
        ],
      },
      {
        num: 9,
        tokens: [
          { text: '    body: JSON.', tone: 'base' },
          { text: 'stringify', tone: 'fn' },
          { text: '({ ', tone: 'dim' },
          { text: 'model: ', tone: 'base' },
          { text: '"pi-1.5-turbo"', tone: 'str' },
          { text: ', prompt, size: ', tone: 'base' },
          { text: '"1024x1024"', tone: 'str' },
          { text: ' }),', tone: 'dim' },
        ],
      },
      { num: 10, tokens: [{ text: '  });', tone: 'dim' }] },
      { num: 11, tokens: [] },
      {
        num: 12,
        tokens: [
          { text: '  const ', tone: 'kw' },
          { text: 'data = ', tone: 'base' },
          { text: 'await ', tone: 'kw' },
          { text: 'res.', tone: 'base' },
          { text: 'json', tone: 'fn' },
          { text: '();', tone: 'dim' },
        ],
      },
      {
        num: 13,
        tokens: [
          { text: '  return ', tone: 'kw' },
          { text: 'NextResponse.', tone: 'base' },
          { text: 'json', tone: 'fn' },
          { text: '({ url: data.url });', tone: 'dim' },
        ],
      },
      { num: 14, tokens: [{ text: '}', tone: 'dim' }] },
    ],
  },
  typescript: {
    label: 'TypeScript',
    filename: 'pictura.ts',
    raw: `const response = await fetch("https://picturaai.sbs/api/v1/generate", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.PICTURA_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "pi-1.5-turbo",
    prompt: "Warm travertine pavilion at golden hour, architectural photo",
    size: "1024x1024",
  }),
});

const data = await response.json();
console.log(data.url);`,
    lines: [
      {
        num: 1,
        tokens: [
          { text: 'const ', tone: 'kw' },
          { text: 'response = ', tone: 'base' },
          { text: 'await ', tone: 'kw' },
          { text: 'fetch', tone: 'fn' },
          { text: '(', tone: 'dim' },
          { text: '"https://picturaai.sbs/api/v1/generate"', tone: 'str' },
          { text: ', {', tone: 'dim' },
        ],
      },
      {
        num: 2,
        tokens: [
          { text: '  method: ', tone: 'base' },
          { text: '"POST"', tone: 'str' },
          { text: ',', tone: 'dim' },
        ],
      },
      {
        num: 3,
        tokens: [
          { text: '  headers: {', tone: 'base' },
        ],
      },
      {
        num: 4,
        tokens: [
          { text: '    Authorization: ', tone: 'base' },
          { text: '`Bearer ${process.env.PICTURA_API_KEY}`', tone: 'str' },
          { text: ',', tone: 'dim' },
        ],
      },
      {
        num: 5,
        tokens: [
          { text: '    "Content-Type": ', tone: 'str' },
          { text: '"application/json"', tone: 'str' },
          { text: ',', tone: 'dim' },
        ],
      },
      { num: 6, tokens: [{ text: '  },', tone: 'dim' }] },
      {
        num: 7,
        tokens: [
          { text: '  body: JSON.', tone: 'base' },
          { text: 'stringify', tone: 'fn' },
          { text: '({', tone: 'dim' },
        ],
      },
      {
        num: 8,
        tokens: [
          { text: '    model: ', tone: 'base' },
          { text: '"pi-1.5-turbo"', tone: 'str' },
          { text: ',', tone: 'dim' },
        ],
      },
      {
        num: 9,
        tokens: [
          { text: '    prompt: ', tone: 'base' },
          { text: '"Warm travertine pavilion at golden hour"', tone: 'str' },
          { text: ',', tone: 'dim' },
        ],
      },
      {
        num: 10,
        tokens: [
          { text: '    size: ', tone: 'base' },
          { text: '"1024x1024"', tone: 'str' },
          { text: ',', tone: 'dim' },
        ],
      },
      { num: 11, tokens: [{ text: '  }),', tone: 'dim' }] },
      { num: 12, tokens: [{ text: '});', tone: 'dim' }] },
      { num: 13, tokens: [] },
      {
        num: 14,
        tokens: [
          { text: 'const ', tone: 'kw' },
          { text: 'data = ', tone: 'base' },
          { text: 'await ', tone: 'kw' },
          { text: 'response.', tone: 'base' },
          { text: 'json', tone: 'fn' },
          { text: '();', tone: 'dim' },
        ],
      },
      {
        num: 15,
        tokens: [
          { text: 'console.', tone: 'base' },
          { text: 'log', tone: 'fn' },
          { text: '(data.url);', tone: 'dim' },
        ],
      },
    ],
  },
  python: {
    label: 'Python',
    filename: 'pictura.py',
    raw: `import os
import requests

response = requests.post(
    "https://picturaai.sbs/api/v1/generate",
    headers={
        "Authorization": f"Bearer {os.environ['PICTURA_API_KEY']}",
        "Content-Type": "application/json",
    },
    json={
        "model": "pi-1.5-turbo",
        "prompt": "Warm travertine pavilion at golden hour",
        "size": "1024x1024",
    },
)

print(response.json()["url"])`,
    lines: [
      { num: 1, tokens: [{ text: 'import ', tone: 'kw' }, { text: 'os, requests', tone: 'base' }] },
      { num: 2, tokens: [] },
      {
        num: 3,
        tokens: [
          { text: 'response = requests.', tone: 'base' },
          { text: 'post', tone: 'fn' },
          { text: '(', tone: 'dim' },
        ],
      },
      {
        num: 4,
        tokens: [{ text: '    "https://picturaai.sbs/api/v1/generate"', tone: 'str' }, { text: ',', tone: 'dim' }],
      },
      {
        num: 5,
        tokens: [
          { text: '    headers={ ', tone: 'base' },
          { text: '"Authorization"', tone: 'str' },
          { text: ': ', tone: 'dim' },
          { text: 'f"Bearer {os.environ[\'PICTURA_API_KEY\']}"', tone: 'str' },
          { text: ' },', tone: 'dim' },
        ],
      },
      {
        num: 6,
        tokens: [{ text: '    json={', tone: 'base' }],
      },
      {
        num: 7,
        tokens: [
          { text: '        "model"', tone: 'str' },
          { text: ': ', tone: 'dim' },
          { text: '"pi-1.5-turbo"', tone: 'str' },
          { text: ',', tone: 'dim' },
        ],
      },
      {
        num: 8,
        tokens: [
          { text: '        "prompt"', tone: 'str' },
          { text: ': ', tone: 'dim' },
          { text: '"Warm travertine pavilion at golden hour"', tone: 'str' },
          { text: ',', tone: 'dim' },
        ],
      },
      {
        num: 9,
        tokens: [
          { text: '        "size"', tone: 'str' },
          { text: ': ', tone: 'dim' },
          { text: '"1024x1024"', tone: 'str' },
        ],
      },
      { num: 10, tokens: [{ text: '    },', tone: 'dim' }] },
      { num: 11, tokens: [{ text: ')', tone: 'dim' }] },
      { num: 12, tokens: [] },
      {
        num: 13,
        tokens: [
          { text: 'print', tone: 'fn' },
          { text: '(response.', tone: 'dim' },
          { text: 'json', tone: 'fn' },
          { text: '()[', tone: 'dim' },
          { text: '"url"', tone: 'str' },
          { text: '])', tone: 'dim' },
        ],
      },
    ],
  },
  curl: {
    label: 'cURL',
    filename: 'request.sh',
    raw: `curl -X POST https://picturaai.sbs/api/v1/generate \\
  -H "Authorization: Bearer $PICTURA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "pi-1.5-turbo",
    "prompt": "Warm travertine pavilion at golden hour",
    "size": "1024x1024"
  }'`,
    lines: [
      { num: 1, tokens: [{ text: 'curl ', tone: 'fn' }, { text: '-X POST ', tone: 'kw' }, { text: 'https://picturaai.sbs/api/v1/generate \\', tone: 'str' }] },
      { num: 2, tokens: [{ text: '  -H ', tone: 'kw' }, { text: '"Authorization: Bearer $PICTURA_API_KEY" \\', tone: 'str' }] },
      { num: 3, tokens: [{ text: '  -H ', tone: 'kw' }, { text: '"Content-Type: application/json" \\', tone: 'str' }] },
      { num: 4, tokens: [{ text: "  -d '{", tone: 'dim' }] },
      { num: 5, tokens: [{ text: '    "model"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '"pi-1.5-turbo"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 6, tokens: [{ text: '    "prompt"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '"Warm travertine pavilion at golden hour"', tone: 'str' }, { text: ',', tone: 'dim' }] },
      { num: 7, tokens: [{ text: '    "size"', tone: 'str' }, { text: ': ', tone: 'dim' }, { text: '"1024x1024"', tone: 'str' }] },
      { num: 8, tokens: [{ text: "  }'", tone: 'dim' }] },
    ],
  },
}

function lightTokenClass(tone?: HighlightToken['tone']): string {
  switch (tone) {
    case 'kw':
      return 'text-[#B44D23] dark:text-[#E69A64]'
    case 'str':
      return 'text-[#2F6F4E] dark:text-[#98C8A2]'
    case 'fn':
      return 'text-[#7C4A1F] dark:text-[#EFC48C]'
    case 'num':
      return 'text-[#9A5B2A] dark:text-[#E5B67C]'
    case 'dim':
      return 'text-muted-foreground'
    default:
      return 'text-foreground'
  }
}

interface QuickstartCodeBlockProps {
  defaultLang?: QuickstartLang
  compact?: boolean
}

export function QuickstartCodeBlock({
  defaultLang = 'nextjs',
  compact = false,
}: QuickstartCodeBlockProps) {
  const [lang, setLang] = useState<QuickstartLang>(defaultLang)
  const [copied, setCopied] = useState(false)

  const current = QUICKSTART_SNIPPETS[lang]

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(current.raw).catch(() => {})
      setCopied(true)
      toast.success('Copied code snippet')
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      {/* Crisp reference-inspired top toolbar: subtle filename on desktop + language select + copy button */}
      <div className="flex items-center justify-end sm:justify-between gap-2 border-b border-border/80 px-4 py-2.5">
        <span className="hidden sm:inline truncate font-mono text-xs text-muted-foreground/80">
          {current.filename}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative inline-flex items-center">
            <select
              aria-label="Code language"
              value={lang}
              onChange={(e) => setLang(e.target.value as QuickstartLang)}
              className="appearance-none rounded-lg border border-transparent bg-transparent py-1 pl-2.5 pr-7 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70 focus:border-border focus:outline-none cursor-pointer"
            >
              {(Object.keys(QUICKSTART_SNIPPETS) as QuickstartLang[]).map((key) => (
                <option key={key} value={key}>
                  {QUICKSTART_SNIPPETS[key].label}
                </option>
              ))}
            </select>
            <ChevronsUpDown
              className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-muted-foreground"
              strokeWidth={1.75}
            />
          </div>
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy quickstart code"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-foreground/80 transition-colors hover:bg-secondary/70 hover:text-foreground"
          >
            {copied ? (
              <Check className="h-4 w-4 text-primary" strokeWidth={1.75} />
            ) : (
              <Copy className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Numbered syntax-highlighted code lines */}
      <div
        className={`overflow-x-auto font-mono leading-[1.75] ${
          compact ? 'px-4 py-3.5 text-xs' : 'px-4 py-4 text-[13px]'
        }`}
      >
        <div className="min-w-max">
          {current.lines.map((line) => (
            <div key={line.num} className="flex items-baseline gap-4 whitespace-pre">
              <span className="w-5 flex-shrink-0 select-none text-right text-xs text-muted-foreground/55 tabular-nums">
                {line.num}
              </span>
              <span>
                {line.tokens.map((tok, i) => (
                  <span key={i} className={lightTokenClass(tok.tone)}>
                    {tok.text}
                  </span>
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

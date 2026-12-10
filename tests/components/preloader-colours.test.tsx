import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PicturaIcon } from '../../components/pictura/pictura-logo'
import { Spinner } from '../../components/ui/spinner'
import { Skeleton } from '../../components/ui/skeleton'
import { ImageSkeleton } from '../../components/pictura/image-skeleton'

const source = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')

describe('single-copper preloader colours', () => {
  it('uses only the copper token and opacity for loading artwork, at the original size', () => {
    const html = renderToStaticMarkup(createElement(PicturaIcon, { size: 48, monochrome: true }))
    expect(html).toContain('width="48" height="48"')
    expect(html.match(/var\(--primary\)/g)).toHaveLength(3)
    expect(html).toContain('fill-opacity="0.12"')
    expect(html).not.toMatch(/linearGradient|stop-color|url\(#|#[\da-f]{6}/i)
  })

  it('does not recolour the normal brand logo elsewhere', () => {
    const html = renderToStaticMarkup(createElement(PicturaIcon))
    expect(html).toContain('#C87941')
    expect(html).toContain('#FFD700')
    expect(html).toContain('url(#pictura-stroke)')
  })

  it('keeps shared spinner dimensions and animation, with an explicit copper default', () => {
    const html = renderToStaticMarkup(createElement(Spinner))
    expect(html).toContain('size-4 animate-spin text-primary')
    expect(html).toContain('role="status"')
  })

  it('keeps the skeleton pulse and image shimmer, using copper opacity instead of another hue', () => {
    const skeleton = renderToStaticMarkup(createElement(Skeleton))
    const image = renderToStaticMarkup(createElement(ImageSkeleton))
    expect(skeleton).toContain('bg-primary/10 animate-pulse rounded-md')
    expect(image).toContain('via-primary/10')
    expect(image).toContain('text-primary/20')
    expect(image).toContain('animate-[shimmer_2s_infinite]')
    expect(image).not.toMatch(/bg-muted|via-white|text-muted-foreground/)
  })

  it.each([
    ['components/pictura/page-loader.tsx', '<PicturaIcon size={48} monochrome />'],
    ['components/pictura/studio.tsx', '<PicturaIcon size={24} monochrome />'],
    ['components/pictura/studio.tsx', '<PicturaIcon size={20} monochrome />'],
    ['app/developers/dashboard/page.tsx', '<PicturaIcon size={20} monochrome />'],
    ['app/captcha/auth/verify/page.tsx', '<PicturaIcon size={24} monochrome />'],
  ])('opts loader artwork into monochrome in %s', (path, markup) => {
    expect(source(path)).toContain(markup)
  })

  it.each([
    'components/pictura/optimized-image.tsx',
    'components/optimized-image.tsx',
    'app/developers/gallery/page.tsx',
  ])('uses a copper skeleton while images load in %s', path => {
    expect(source(path)).toContain('bg-primary/10 animate-pulse')
    expect(source(path)).not.toContain('via-white/10')
  })

  it('uses the same copper primary in either theme without loader-specific overrides', () => {
    const css = source('app/globals.css')
    expect(css).toContain('--primary: oklch(0.62 0.14 45)')
    expect(css.match(/\n\s+--primary:/g)).toHaveLength(1)
    expect(source('app/admin/sessions/page.tsx')).toContain('h-6 w-6 animate-spin text-primary')
    expect(source('components/pictura/github-star-button.tsx')).toContain('animate-pulse rounded bg-primary/15')
    expect(source('app/captcha/auth/verify/page.tsx')).toContain("currentIndex >= i ? 'bg-primary' : 'bg-primary/10'")
  })
})

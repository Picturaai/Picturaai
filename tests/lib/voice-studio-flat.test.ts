import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const directory = resolve(process.cwd(), 'components/pictura')
const files = readdirSync(directory).filter(name => /^voice-.*\.(tsx|css)$/.test(name))
// Shared components the studio renders: its video preview and its sign-in gate.
const studioRendered = ['video-preview-player.tsx', 'auth-modals.tsx']
const flatFiles = [...files, ...studioRendered]

describe('Pictura studio visual contract', () => {
  it.each(flatFiles)('%s uses flat fills, without shadow utilities or gradient paint', name => {
    const source = readFileSync(resolve(directory, name), 'utf8')
    expect(source).not.toMatch(/(?:bg-gradient-|(?:linear|radial|conic)-gradient\(|<(?:linear|radial)Gradient)/)
    expect(source).not.toMatch(/(?:^|\s)(?:[\w-]+:)?(?:drop-)?shadow(?:-|\s|["'])/)
    expect(source).not.toMatch(/(?:box-shadow|text-shadow)\s*:(?!\s*none\b)|drop-shadow\s*\(/)
    // Tailwind drop-shadow utilities (drop-shadow-xs, drop-shadow-[...]) are filters that paint shadows.
    expect(source).not.toMatch(/(?:^|[\s"'`])(?:[\w-]+:)*drop-shadow(?:-[\w/.\[\]()#,%-]+)?(?=[\s"'`])/)
    // Tailwind rings are also implemented with box-shadow, even without blur.
    expect(source).not.toMatch(/(?:^|\s)(?:[\w-]+:)?ring-(?:\d|primary|card|background|offset)/)
    // Scrims are flat: no blurred backdrops behind studio dialogs.
    expect(source).not.toMatch(/(?:^|[\s"'`])(?:[\w-]+:)*backdrop-blur/)
  })

  it('keeps the desktop rail at lg and primary visual workflow before More', () => {
    const source = readFileSync(resolve(directory, 'voice-workspace.tsx'), 'utf8')
    expect(source).toContain('hidden lg:block w-64')
    const nav = source.slice(source.indexOf('<nav aria-label="Studio sections"'), source.indexOf('{/* PLATFORM GROUP */}'))
    expect(nav.indexOf("aria-current={section === 'image-video'")).toBeLessThan(nav.indexOf('aria-expanded={moreToolsOpen}'))
    expect(source).toContain('<summary')
    expect(source).toContain('Developer platform')
  })

  it.each([...files.filter(name => name.endsWith('.tsx')), ...studioRendered])('%s draws icons from the studio set, not lucide', name => {
    const source = readFileSync(resolve(directory, name), 'utf8')
    expect(source).not.toMatch(/from ['"]lucide-react['"]/)
  })

  it('opens More as a flyout menu with the reference tools', () => {
    const source = readFileSync(resolve(directory, 'voice-workspace.tsx'), 'utf8')
    expect(source).toContain('role="menu" aria-label="More tools"')
    for (const icon of ['SoundEffectsIcon', 'StemSplitterIcon', 'SpeechToTextIcon', 'CreativeWorkspaceIcon', 'ChevronsUpDownIcon'])
      expect(source).toContain(icon)
  })

  it('renders the rail logo flat, without gradient ids that collide between rail and drawer', () => {
    const source = readFileSync(resolve(directory, 'voice-workspace.tsx'), 'utf8')
    const rail = source.slice(source.indexOf('const renderSidebarContent'), source.indexOf('<nav aria-label="Studio sections"'))
    expect(rail).toContain('<StudioLogo />')
    expect(readFileSync(resolve(directory, 'voice-studio-icons.tsx'), 'utf8')).not.toMatch(/url\(#/)
  })
})

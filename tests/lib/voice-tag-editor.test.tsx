import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  TagChipText, TagEditor, renderTaggedText, textOffsetOf, positionAt, type TagEditorHandle,
} from '@/components/pictura/voice-tag-editor'
import { VoiceRouteLoader, ROUTE_LOADER_BARS } from '@/components/pictura/voice-studio-primitives'
import { VoiceMethodPicker, GenerationHistoryView } from '@/components/pictura/voice-creative-views'
import { upsertCloneDraft, parseCloneDrafts, type CloneDraft } from '@/lib/voice-studio-utils'

let host: HTMLDivElement
let root: Root
beforeEach(() => {
  ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})
const render = (node: React.ReactNode) => act(() => root.render(node))
const chips = (scope: ParentNode = host) => [...scope.querySelectorAll('[data-tag-chip]')].map((c) => c.textContent)

describe('performance tag chips', () => {
  it('draws every tag form as a chip and keeps the exact text', () => {
    const text = '[soft] Hello <whisper>there</whisper> (laughs) [long pause] end.'
    render(<TagChipText text={text} />)
    expect(chips()).toEqual(['[soft]', '<whisper>', '</whisper>', '(laughs)', '[long pause]'])
    expect(host.textContent).toBe(text)
  })

  it('renders chips into an editor node and marks a trailing line break', () => {
    const el = document.createElement('div')
    renderTaggedText(el, 'Line one [pause]\n')
    expect(chips(el)).toEqual(['[pause]'])
    expect(el.textContent).toBe('Line one [pause]\n')
    expect(el.querySelector('br[data-sentinel]')).not.toBeNull()
  })

  it('maps caret offsets across text nodes and chips both ways', () => {
    const el = document.createElement('div')
    renderTaggedText(el, 'ab [soft] cd')
    // Inside the chip text: "ab " (3) + "[so" (3) = 6
    const chipText = el.querySelector('[data-tag-chip]')!.firstChild!
    expect(textOffsetOf(el, chipText, 3)).toBe(6)
    // Element positions count the text of the children before them.
    expect(textOffsetOf(el, el, 2)).toBe(9)
    const pos = positionAt(el, 10)
    expect(pos.node.textContent).toBe(' cd')
    expect(pos.offset).toBe(1)
    expect(positionAt(el, 999).offset).toBe(3)
  })
})

describe('TagEditor', () => {
  function Harness({ initial, onChange, editorRef }: {
    initial: string; onChange: (v: string) => void; editorRef?: React.Ref<TagEditorHandle>
  }) {
    const [value, setValue] = React.useState(initial)
    return <TagEditor ref={editorRef} aria-label="Speech script" value={value}
      onChange={(next) => { setValue(next); onChange(next) }} />
  }

  it('is an accessible multiline textbox that shows chips for the initial script', () => {
    render(<Harness initial="[soft] I knew you'd come back. [pause]" onChange={vi.fn()} />)
    const box = host.querySelector('[role="textbox"]')!
    expect(box.getAttribute('aria-multiline')).toBe('true')
    expect(box.getAttribute('contenteditable')).toBe('true')
    expect(chips()).toEqual(['[soft]', '[pause]'])
  })

  it('turns a tag typed by hand into a chip and reports plain text', () => {
    const onChange = vi.fn()
    render(<Harness initial="Hello" onChange={onChange} />)
    const box = host.querySelector('[role="textbox"]') as HTMLDivElement
    act(() => {
      box.textContent = 'Hello [whisper] world'
      box.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(onChange).toHaveBeenLastCalledWith('Hello [whisper] world')
    expect(chips()).toEqual(['[whisper]'])
  })

  it('stores plain spaces where the browser typed non-breaking ones', () => {
    const onChange = vi.fn()
    render(<Harness initial="" onChange={onChange} />)
    const box = host.querySelector('[role="textbox"]') as HTMLDivElement
    act(() => {
      box.textContent = '[soft]\u00a0Fine.'
      box.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(onChange).toHaveBeenLastCalledWith('[soft] Fine.')
  })

  it('caps the script at the max length', () => {
    const onChange = vi.fn()
    render(<TagEditor aria-label="s" value="" maxLength={5} onChange={onChange} />)
    const box = host.querySelector('[role="textbox"]') as HTMLDivElement
    act(() => {
      box.textContent = 'abcdefgh'
      box.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(onChange).toHaveBeenLastCalledWith('abcde')
  })

  it('inserts a tag with spacing at the end when there is no caret', () => {
    const onChange = vi.fn()
    const ref = React.createRef<TagEditorHandle>()
    render(<Harness initial="A story from Lagos." onChange={onChange} editorRef={ref} />)
    act(() => ref.current!.insertTag('[pause]'))
    expect(onChange).toHaveBeenLastCalledWith('A story from Lagos. [pause] ')
    expect(chips()).toEqual(['[pause]'])
  })

  it('re-renders chips when the value changes from outside (Auto Tag, history)', () => {
    render(<TagEditor aria-label="s" value="plain" onChange={vi.fn()} />)
    render(<TagEditor aria-label="s" value="[sad] not plain" onChange={vi.fn()} />)
    expect(chips()).toEqual(['[sad]'])
  })
})

describe('studio loading and create voice', () => {
  it('announces the route loader without exposing its bars', () => {
    render(<VoiceRouteLoader label="Opening your voice studio" />)
    expect(host.querySelector('[role="status"]')?.textContent).toBe('Opening your voice studio')
    expect(host.querySelector('[aria-hidden="true"]')?.children).toHaveLength(ROUTE_LOADER_BARS.length)
  })

  it('lists clone drafts with continue and delete, and counts clones honestly', () => {
    const draft: CloneDraft = { id: 'd1', title: 'Ada Narration', description: '', updatedAt: 1 }
    const onContinue = vi.fn(), onDelete = vi.fn()
    render(<VoiceMethodPicker onSelectInstantClone={vi.fn()} onSelectVoiceLibrary={vi.fn()}
      clonedCount={1} libraryCount={7} drafts={[draft]} onContinueDraft={onContinue} onDeleteDraft={onDelete} />)
    expect(host.textContent).toContain('1/7 voices are your clones')
    act(() => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Continue')!.click())
    expect(onContinue).toHaveBeenCalledWith(draft)
    act(() => (host.querySelector('[aria-label="Delete draft Ada Narration"]') as HTMLButtonElement).click())
    expect(onDelete).toHaveBeenCalledWith(draft)
  })

  it('hides the drafts section when there are none', () => {
    render(<VoiceMethodPicker onSelectInstantClone={vi.fn()} onSelectVoiceLibrary={vi.fn()} />)
    expect(host.querySelector('[aria-label="Voice clone drafts"]')).toBeNull()
  })

  it('keeps raw tag text in Generation History cards', () => {
    const item = {
      id: 'g1', type: 'tts' as const, source: 'studio' as const, text: '[soft] Hello there',
      voiceName: 'Kofi', model: 'S3 Pro', format: 'mp3' as const, provider: 'pictura-voice',
      createdAt: 'now', timestamp: Date.now(), savedToAssets: false,
    }
    render(<GenerationHistoryView mode="history" items={[item as any]} onOpenPlayer={vi.fn()} onOpenMore={vi.fn()} onNavigateTts={vi.fn()} />)
    expect(host.querySelector('[data-tag-chip]')).toBeNull()
    expect(host.querySelector('.voice-history-text')?.textContent).toBe('[soft] Hello there')
  })
})

describe('clone draft storage helpers', () => {
  const d = (id: string, t = 1): CloneDraft => ({ id, title: id, description: '', updatedAt: t })
  it('upserts newest first without duplicates and caps the list', () => {
    expect(upsertCloneDraft([d('a'), d('b')], d('b', 2)).map((x) => x.id)).toEqual(['b', 'a'])
    expect(upsertCloneDraft([d('a'), d('b'), d('c')], d('z'), 3).map((x) => x.id)).toEqual(['z', 'a', 'b'])
  })
  it('drops malformed stored data', () => {
    expect(parseCloneDrafts(null)).toEqual([])
    expect(parseCloneDrafts('not json')).toEqual([])
    expect(parseCloneDrafts(JSON.stringify([d('ok'), { id: 3 }]))).toEqual([d('ok')])
  })
})

describe('selection inside the script editor', () => {
  it('lets the app-wide guard allow selecting and copying in editable content only', async () => {
    const { SecurityGuard } = await import('@/components/security-guard')
    render(<SecurityGuard><div id="plain">read only</div><div id="edit" contentEditable suppressContentEditableWarning>[soft] hi</div></SecurityGuard>)
    const fire = (target: Node, type: string) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      target.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(fire(host.querySelector('#edit')!.firstChild!, 'selectstart')).toBe(false)
    expect(fire(host.querySelector('#edit')!, 'copy')).toBe(false)
    expect(fire(host.querySelector('#plain')!.firstChild!, 'selectstart')).toBe(true)
  })
})

import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TtsSettingsSheet, VoicePickerSheet, ExpressionGuideSheet } from '@/components/pictura/voice-sheets'
import { VoiceMethodPicker, GenerationHistoryView } from '@/components/pictura/voice-creative-views'
import { VoiceAudiobooksStudio } from '@/components/pictura/voice-audiobooks-studio'
import { AFRICAN_STORY_TEMPLATES } from '@/lib/african-story-samples'
import { VoiceSignal } from '@/components/pictura/voice-studio-primitives'
import { CURATED_VOICE_PERSONAS } from '@/lib/fish-audio'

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
function render(node: React.ReactNode) { act(() => root.render(node)) }
function button(label: string) {
  const result = [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === label || b.getAttribute('aria-label') === label)
  if (!result) throw new Error(`Missing button ${label}`)
  return result
}
function click(label: string) { act(() => button(label).click()) }
const settings = () => ({
  open: true, onClose: vi.fn(),
  selectedVoice: CURATED_VOICE_PERSONAS[0], secondaryVoice: null,
  onOpenVoicePicker: vi.fn(), onRemoveSecondaryVoice: vi.fn(),
  model: 's3-pro' as const, onChangeModel: vi.fn(),
  format: 'mp3' as const, onChangeFormat: vi.fn(),
  volume: 0, onChangeVolume: vi.fn(), speed: 1, onChangeSpeed: vi.fn(),
  history: [], onPlayItem: vi.fn(), onLoadItemIntoEditor: vi.fn(),
})

describe('mobile voice studio controls', () => {
  it('does not mount a closed settings sheet', () => {
    render(<TtsSettingsSheet {...settings()} open={false} />)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })
  it('opens a labelled modal and dismisses via Escape', () => {
    const props = settings()
    render(<TtsSettingsSheet {...props} />)
    expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-labelledby')).toBeTruthy()
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(props.onClose).toHaveBeenCalled()
  })
  it('switches settings/history with exposed selection state', () => {
    render(<TtsSettingsSheet {...settings()} />)
    click('History')
    expect(button('History').getAttribute('aria-pressed')).toBe('true')
    expect(document.body.textContent).toContain('Your recent audio generations will appear here.')
    click('Settings')
    expect(button('Settings').getAttribute('aria-pressed')).toBe('true')
  })
  it('keeps native labelled range controls with meaningful readouts', () => {
    render(<TtsSettingsSheet {...settings()} volume={-20} speed={0.5} />)
    const range = document.querySelector('#sheet-volume-slider') as HTMLInputElement
    expect(range.type).toBe('range')
    expect(range.getAttribute('aria-valuetext')).toBe('-20 dB')
    expect(range.value).toBe('-20')
    expect((document.querySelector('#sheet-speed-slider') as HTMLInputElement).value).toBe('0.5')
  })
  it('dismisses only the top voice picker on Escape', () => {
    const closedSettings = vi.fn()
    function Nested() {
      const [picker, setPicker] = React.useState(false)
      return <>
        <TtsSettingsSheet {...settings()} onClose={closedSettings} onOpenVoicePicker={() => setPicker(true)} />
        <VoicePickerSheet open={picker} voices={[]} playingVoiceId={null}
          onSelect={vi.fn()} onAudition={vi.fn()} onClose={() => setPicker(false)} />
      </>
    }
    render(<Nested />)
    click('Add another voice')
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(2)
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(closedSettings).not.toHaveBeenCalled()
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1)
  })
  it('uses the same voice selection handlers and format controls', () => {
    const props = settings()
    render(<TtsSettingsSheet {...props} />)
    click('Add another voice')
    expect(props.onOpenVoicePicker).toHaveBeenCalledWith('secondary')
    click('wav')
    expect(props.onChangeFormat).toHaveBeenCalledWith('wav')
  })
  it('shows a useful empty result when no voices match', () => {
    render(<VoicePickerSheet open voices={[]} playingVoiceId={null} onSelect={vi.fn()} onAudition={vi.fn()} onClose={vi.fn()} />)
    expect(document.querySelector('[role="status"]')?.textContent).toContain('No voices match')
  })
  it('loads an expression example rather than a decorative tag', () => {
    const onUseExample = vi.fn(), onClose = vi.fn()
    render(<ExpressionGuideSheet open onUseExample={onUseExample} onClose={onClose} />)
    const example = [...document.querySelectorAll('button')].find(b => b.textContent?.includes('The story starts here.'))!
    act(() => example.click())
    expect(onUseExample).toHaveBeenCalledWith('<whisper> The story starts here. </whisper>')
    expect(onClose).toHaveBeenCalled()
  })
  it('offers only real clone/library methods', () => {
    const clone = vi.fn(), library = vi.fn()
    render(<VoiceMethodPicker onSelectInstantClone={clone} onSelectVoiceLibrary={library} />)
    const buttons = host.querySelectorAll('button')
    act(() => { buttons[0].click(); buttons[1].click() })
    expect(clone).toHaveBeenCalledOnce()
    expect(library).toHaveBeenCalledOnce()
    expect(host.textContent).not.toContain('Professional')
  })
  it('announces the waveform without exposing decorative bars', () => {
    render(<VoiceSignal label="Opening your voice studio…" />)
    expect(host.querySelector('[role="status"]')?.textContent).toBe('Opening your voice studio…')
    expect(host.querySelector('[aria-hidden="true"]')?.children).toHaveLength(7)
  })
  it('uses the complete audiobook title in the wrapping workspace header', () => {
    const onTitle = vi.fn()
    render(<VoiceAudiobooksStudio voices={CURATED_VOICE_PERSONAS} userProjects={[]}
      onUpdateProjects={vi.fn()} onGenerationSaved={vi.fn()} onActiveProjectTitleChange={onTitle} />)
    click(`Open ${AFRICAN_STORY_TEMPLATES[0].title} in Story Studio`)
    expect(onTitle).toHaveBeenLastCalledWith(AFRICAN_STORY_TEMPLATES[0].title)
    expect(onTitle).not.toHaveBeenLastCalledWith(AFRICAN_STORY_TEMPLATES[0].shortTitle)
  })
  it('does not hide Generation History behind the Library saved-only filter', () => {
    const props = { items: [], onOpenPlayer: vi.fn(), onOpenMore: vi.fn(), onNavigateTts: vi.fn() }
    render(<GenerationHistoryView {...props} mode="library" />)
    render(<GenerationHistoryView {...props} mode="history" />)
    expect((host.querySelector('[aria-label="Filter by source"]') as HTMLSelectElement).value).toBe('all')
  })
})

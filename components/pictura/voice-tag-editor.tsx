'use client'

import React, { forwardRef, useCallback, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { parseExpressiveTokens } from '@/lib/voice-studio-utils'

/**
 * Script text with performance tags ([soft], <whisper>, (laughs)) drawn as inline mono chips.
 * The text itself is never changed: chips are presentation over the exact characters.
 */
export function TagChipText({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span className={className}>
      {parseExpressiveTokens(text).map((segment, index) =>
        segment.kind === 'tag'
          ? <span key={index} className="voice-tag-chip" data-tag-chip="">{segment.value}</span>
          : <React.Fragment key={index}>{segment.value}</React.Fragment>,
      )}
    </span>
  )
}

/** Rebuild an editor's children from plain text: text nodes plus one chip span per tag. */
export function renderTaggedText(root: HTMLElement, text: string) {
  const doc = root.ownerDocument
  const fragment = doc.createDocumentFragment()
  for (const segment of parseExpressiveTokens(text)) {
    if (segment.kind === 'tag') {
      const chip = doc.createElement('span')
      chip.className = 'voice-tag-chip'
      chip.setAttribute('data-tag-chip', '')
      chip.textContent = segment.value
      fragment.appendChild(chip)
    } else {
      fragment.appendChild(doc.createTextNode(segment.value))
    }
  }
  // A trailing newline only becomes a visible empty line with something after it.
  if (text.endsWith('\n')) {
    const sentinel = doc.createElement('br')
    sentinel.setAttribute('data-sentinel', '')
    fragment.appendChild(sentinel)
  }
  root.replaceChildren(fragment)
}

/** Character offset of a DOM position inside root, counting text only. */
export function textOffsetOf(root: HTMLElement, node: Node, offset: number): number {
  if (node.nodeType !== Node.TEXT_NODE) {
    // An element position: count the text of the children before `offset`.
    let total = 0
    const children = Array.from(node.childNodes).slice(0, offset)
    for (const child of children) total += child.textContent?.length ?? 0
    if (node === root) return total
    return textOffsetOf(root, node.parentNode as Node, Array.from(node.parentNode!.childNodes).indexOf(node as ChildNode)) + total
  }
  let total = offset
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let current = walker.nextNode()
  while (current && current !== node) {
    total += current.textContent?.length ?? 0
    current = walker.nextNode()
  }
  return total
}

/** The DOM position for a character offset inside root. */
export function positionAt(root: HTMLElement, offset: number): { node: Node; offset: number } {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let remaining = offset
  let current = walker.nextNode()
  let last: Node | null = null
  while (current) {
    const length = current.textContent?.length ?? 0
    if (remaining <= length) return { node: current, offset: remaining }
    remaining -= length
    last = current
    current = walker.nextNode()
  }
  if (last) return { node: last, offset: last.textContent?.length ?? 0 }
  return { node: root, offset: 0 }
}

function readSelection(root: HTMLElement): { start: number; end: number } | null {
  const selection = root.ownerDocument.getSelection()
  if (!selection || selection.rangeCount === 0) return null
  const range = selection.getRangeAt(0)
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null
  return {
    start: textOffsetOf(root, range.startContainer, range.startOffset),
    end: textOffsetOf(root, range.endContainer, range.endOffset),
  }
}

function placeCaret(root: HTMLElement, offset: number) {
  const selection = root.ownerDocument.getSelection()
  if (!selection) return
  const { node, offset: at } = positionAt(root, offset)
  const range = root.ownerDocument.createRange()
  range.setStart(node, at)
  range.collapse(true)
  selection.removeAllRanges()
  selection.addRange(range)
}

export interface TagEditorHandle {
  /** Insert a tag at the caret (or the end), padded with spaces, and keep focus there. */
  insertTag: (token: string) => void
  focus: () => void
}

interface TagEditorProps {
  value: string
  onChange: (next: string) => void
  maxLength?: number
  placeholder?: string
  id?: string
  className?: string
  'aria-label'?: string
  'aria-describedby'?: string
  onFocus?: () => void
}

/**
 * A plain-text script editor whose performance tags render as chips while you type.
 * contentEditable holds only text nodes and chip spans; every edit is read back as
 * textContent, so the value stays the exact string sent to the speech API.
 */
export const TagEditor = forwardRef<TagEditorHandle, TagEditorProps>(function TagEditor(
  { value, onChange, maxLength = 4000, placeholder, id, className = '', onFocus, ...aria },
  ref,
) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const rendered = useRef<string | null>(null)
  const composing = useRef(false)
  const lastCaret = useRef<number | null>(null)

  const commit = useCallback((next: string, caret: number | null) => {
    const root = rootRef.current
    if (!root) return
    // Browsers type non-breaking spaces next to inline elements; the script keeps plain spaces.
    const clipped = next.replace(/\u00a0/g, ' ').slice(0, maxLength)
    renderTaggedText(root, clipped)
    rendered.current = clipped
    if (caret !== null && root.ownerDocument.activeElement === root) {
      placeCaret(root, Math.min(caret, clipped.length))
    }
    lastCaret.current = caret
    if (clipped !== value) onChange(clipped)
  }, [maxLength, onChange, value])

  // External updates (Auto Tag, a loaded history item, an inserted tag) re-render the chips.
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || rendered.current === value) return
    const focused = root.ownerDocument.activeElement === root
    const caret = focused ? readSelection(root)?.end ?? null : null
    renderTaggedText(root, value)
    rendered.current = value
    if (focused) placeCaret(root, Math.min(caret ?? value.length, value.length))
  }, [value])

  const replaceSelection = (insert: string) => {
    const root = rootRef.current
    if (!root) return
    const text = root.textContent ?? ''
    const selection = readSelection(root) ?? { start: text.length, end: text.length }
    const next = text.slice(0, selection.start) + insert + text.slice(selection.end)
    commit(next, selection.start + insert.length)
  }

  useImperativeHandle(ref, () => ({
    focus: () => rootRef.current?.focus(),
    insertTag: (token: string) => {
      const root = rootRef.current
      if (!root) return
      const text = root.textContent ?? ''
      const caret = readSelection(root)?.end ?? lastCaret.current ?? text.length
      const before = text.slice(0, caret)
      const after = text.slice(caret)
      const lead = before && !/\s$/.test(before) ? ' ' : ''
      const trail = after && !/^\s/.test(after) ? ' ' : after ? '' : ' '
      const insert = `${lead}${token}${trail}`
      root.focus()
      commit(before + insert + after, caret + insert.length)
    },
  }), [commit])

  return (
    <div
      ref={rootRef}
      id={id}
      role="textbox"
      aria-multiline="true"
      aria-label={aria['aria-label']}
      aria-describedby={aria['aria-describedby']}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      data-placeholder={placeholder}
      data-empty={value.length === 0 ? '' : undefined}
      className={`voice-tag-editor ${className}`}
      onFocus={onFocus}
      onBlur={() => {
        const root = rootRef.current
        if (root) lastCaret.current = readSelection(root)?.end ?? lastCaret.current
      }}
      onKeyUp={() => {
        const root = rootRef.current
        if (root) lastCaret.current = readSelection(root)?.end ?? lastCaret.current
      }}
      onCompositionStart={() => { composing.current = true }}
      onCompositionEnd={() => {
        composing.current = false
        const root = rootRef.current
        if (root) commit(root.textContent ?? '', readSelection(root)?.end ?? null)
      }}
      onKeyDown={(event) => {
        // Line breaks stay "\n" characters instead of the browser's <div>/<br> markup.
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
          event.preventDefault()
          replaceSelection('\n')
        }
      }}
      onPaste={(event) => {
        event.preventDefault()
        replaceSelection(event.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n'))
      }}
      onDrop={(event) => event.preventDefault()}
      onInput={() => {
        if (composing.current) return
        const root = rootRef.current
        if (!root) return
        commit(root.textContent ?? '', readSelection(root)?.end ?? null)
      }}
    />
  )
})

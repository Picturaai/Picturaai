'use client'

import React from 'react'
import * as Dialog from '@radix-ui/react-dialog'

/** The same focus, dismissal and scroll-lock contract for every studio sheet. */
export function VoiceSheet({
  open,
  onClose,
  title,
  children,
  className = '',
  side = 'bottom',
}: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  className?: string
  side?: 'bottom' | 'left'
}) {
  // These sheets are opened by controls outside a Dialog.Trigger. Restore focus
  // explicitly, including when a nested voice picker dismisses.
  const returnFocus = React.useRef<HTMLElement | null>(null)

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="voice-overlay fixed inset-0 z-50 bg-foreground/35 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={() => {
            returnFocus.current = document.activeElement as HTMLElement
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            returnFocus.current?.focus()
          }}
          className={`voice-dialog voice-dialog--${side} ${className}`}
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** Pictura's copper signal, not another brand's loading mark. */
export function VoiceSignal({ label = 'Preparing your studio' }: { label?: string }) {
  return (
    <div role="status" className="voice-signal">
      <div aria-hidden="true" className="voice-signal-bars">
        {[12, 22, 32, 18, 38, 26, 16].map((height, index) => (
          <span key={index} style={{ height, animationDelay: `${index * 90}ms` }} />
        ))}
      </div>
      <span>{label}</span>
    </div>
  )
}

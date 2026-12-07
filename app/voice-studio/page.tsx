import type { Metadata } from 'next'
import { VoiceWorkspace } from '@/components/pictura/voice-workspace'

export const metadata: Metadata = {
  title: 'Pictura Voice Workspace — Text to Speech, Cloning & Transcription',
  description:
    'Interactive Voice Studio workspace for expressive speech synthesis, instant voice cloning, and audio transcription.',
}

export default function VoiceStudioPage() {
  return <VoiceWorkspace />
}

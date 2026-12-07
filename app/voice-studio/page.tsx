import type { Metadata } from 'next'
import { VoiceWorkspace } from '@/components/pictura/voice-workspace'

export const metadata: Metadata = {
  title: 'Pictura Voice Workspace — Text to Speech, Cloning & Transcription',
  description:
    'Interactive Voice Studio workspace powered by Fish Audio API for speech synthesis, voice cloning, and audio transcription.',
}

export default function VoiceStudioPage() {
  return <VoiceWorkspace />
}

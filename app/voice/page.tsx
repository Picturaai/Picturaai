import type { Metadata } from 'next'
import { VoiceWorkspace } from '@/components/pictura/voice-workspace'

export const metadata: Metadata = {
  title: 'Pictura Voice — Expressive AI Speech, Cloning & Transcription',
  description:
    'Generate expressive studio speech, clone custom voices in 15 seconds, and transcribe audio with Pictura Voice S3 Pro.',
}

export default function VoicePage() {
  return <VoiceWorkspace />
}

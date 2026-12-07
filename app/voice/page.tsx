import type { Metadata } from 'next'
import { Navbar } from '@/components/pictura/navbar'
import { Footer } from '@/components/pictura/footer'
import { VoiceLanding } from '@/components/pictura/voice-landing'

export const metadata: Metadata = {
  title: 'Pictura Voice — Expressive AI Speech, Cloning & Transcription',
  description:
    'Generate expressive speech, clone custom voices in 15 seconds, and transcribe audio with Fish Audio S3 Pro inside Pictura.',
}

export default function VoicePage() {
  return (
    <>
      <Navbar />
      <main>
        <VoiceLanding />
      </main>
      <Footer />
    </>
  )
}

import type { Metadata } from 'next'
import { PicturaSoundShowcase } from '@/components/pictura/picturasound-showcase'

// Intentionally unlisted: a recording surface, not part of site navigation.
export const metadata: Metadata = {
  title: 'Nigerian Voice Showcase',
  description: 'A Pictura Voice showcase for social recordings.',
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
  alternates: { canonical: '/voice-demo' },
}

export default function VoiceDemoPage() {
  return (
    <main className="min-h-svh bg-background sm:bg-secondary sm:px-5 sm:py-2">
      <PicturaSoundShowcase demo />
    </main>
  )
}

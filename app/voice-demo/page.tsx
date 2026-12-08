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
    <main className="min-h-svh bg-[#E7D5C7] sm:overflow-auto sm:px-5 sm:py-1">
      <PicturaSoundShowcase demo />
    </main>
  )
}

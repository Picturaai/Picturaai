import type { Metadata } from 'next'
import { DocsReader } from '@/components/pictura/docs-reader'

export const metadata: Metadata = {
  title: 'Pictura Docs — Guides & API Reference',
  description: 'Developer guides and verified image, video and voice endpoint reference.',
  alternates: { canonical: '/docs' },
}

export default function DocsPage() {
  return <DocsReader />
}

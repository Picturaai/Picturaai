import type { Metadata } from 'next'
import { DocsReader } from '@/components/pictura/docs-reader'

export const metadata: Metadata = {
  title: 'Pictura API — Quickstart & Reference',
  description: 'Make your first API request and explore Pictura endpoint schemas.',
  alternates: { canonical: '/api-docs' },
}

export default function ApiDocsPage() {
  return <DocsReader initialPage="quickstart" />
}

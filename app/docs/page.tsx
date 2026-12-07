import type { Metadata } from 'next'
import { MintlifyDocsShell } from '@/components/pictura/mintlify-docs-shell'

export const metadata: Metadata = {
  title: 'Pictura Docs — Guides & API Reference',
  description:
    'Complete developer guides, expressive voice endpoints, image generation models, and OpenAPI 3.1 reference for Pictura.',
}

export default function DocsPage() {
  return <MintlifyDocsShell />
}

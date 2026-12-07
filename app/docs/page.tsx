import type { Metadata } from 'next'
import { MintlifyDocsShell } from '@/components/pictura/mintlify-docs-shell'

export const metadata: Metadata = {
  title: 'Pictura Docs — Mintlify Guides & API Reference',
  description:
    'Complete developer guides, Fish Audio voice endpoints, image generation models, and OpenAPI 3.1 reference built for Mintlify Premium.',
}

export default function DocsPage() {
  return <MintlifyDocsShell />
}

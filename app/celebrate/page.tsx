import type { Metadata } from 'next'
import { Navbar } from '@/components/pictura/navbar'
import { Footer } from '@/components/pictura/footer'
import { CelebrationStudio } from '@/components/pictura/celebration-studio'

export const metadata: Metadata = {
  title: 'Seasonal Celebration & Logo Studio — Pictura',
  description:
    'Design and edit seasonal celebration flyers, greeting cards for loved ones, event invites, and custom monogram logos with instant PNG and SVG export.',
}

export default async function CelebratePage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>
}) {
  const params = await searchParams
  const initialTemplateId = typeof params?.template === 'string' ? params.template : undefined

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main>
        <CelebrationStudio initialTemplateId={initialTemplateId} />
      </main>
      <Footer />
    </div>
  )
}

import type { Metadata } from 'next'
import { Navbar } from '@/components/pictura/navbar'
import { Footer } from '@/components/pictura/footer'
import { SeasonalStudio } from '@/components/pictura/seasonal-studio'

export const metadata: Metadata = {
  title: 'Celebration Studio — Seasonal Flyers, Cards & Logos',
  description:
    'Design festive holiday flyers, heartfelt cards for loved ones, New Year invitations, and custom brand or family logos in seconds. Free HD PNG and SVG export.',
}

export default async function CelebratePage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>
}) {
  const params = await searchParams
  const templateId = typeof params?.template === 'string' ? params.template : undefined

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <SeasonalStudio initialTemplateId={templateId} />
      </main>
      <Footer />
    </div>
  )
}

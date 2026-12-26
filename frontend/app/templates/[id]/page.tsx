import type { Metadata } from 'next'
import { getPublicTemplate } from '@/lib/lemock-api'
import { Page } from '@/components/Page'
import { TemplateDetailClient } from './TemplateDetailClient'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  try {
    const { template } = await getPublicTemplate(id)
    return {
      title: `${template.name} | LeMock Templates`,
      description:
        template.description ||
        `Explore the ${template.name} template on LeMock — free mock API for testing and development.`,
      openGraph: {
        title: `${template.name} | LeMock Templates`,
        description:
          template.description ||
          `Explore the ${template.name} template on LeMock. Free mock API for developers.`,
        url: `https://www.lemock.dev/templates/${id}`,
        siteName: 'LeMock',
        type: 'website',
      },
    }
  } catch {
    return { title: 'Template | LeMock' }
  }
}

export default async function TemplatePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <Page><TemplateDetailClient id={id} /></Page>
}

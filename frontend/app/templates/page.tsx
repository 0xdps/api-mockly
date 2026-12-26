import type { Metadata } from 'next'
import { Page } from '@/components/Page'
import { Menu } from '@/components/bistro/Menu'
import { groups } from '@/lib/menu'

const title = 'The menu: 100 free mock API resources | LeMock'
const description = 'Users, orders, movies, flights and 96 more. Search every mock resource LeMock serves, plus templates other developers have shared.'

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, url: 'https://www.lemock.dev/templates', siteName: 'LeMock', type: 'website' },
}

export default function CatalogPage() {
  return <Page><Menu groups={groups} /></Page>
}

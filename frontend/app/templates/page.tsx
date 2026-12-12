import type { Metadata } from 'next'
import { ExploreTemplatesClient } from './ExploreTemplatesClient'

export const metadata: Metadata = {
  title: 'Explore Templates | LeMock — Free Mock API',
  description:
    'Browse 100+ official schemas and community templates. Call any endpoint and get realistic fake data instantly — no setup required.',
  openGraph: {
    title: 'Explore Templates | LeMock',
    description: 'Browse 100+ official schemas and community templates. Free mock API for developers.',
    url: 'https://www.lemock.dev/templates',
    siteName: 'LeMock',
    type: 'website',
  },
}

export default function Page() {
  return <ExploreTemplatesClient />
}

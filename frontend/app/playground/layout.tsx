import type { Metadata } from 'next'
import { Page } from '@/components/Page'

export const metadata: Metadata = {
  title: 'Playground | LeMock',
  description: 'Send test requests from the browser: echo, status codes, delays, tenants and random failures.',
}

export default function PlaygroundLayout({ children }: { children: React.ReactNode }) {
  return <Page>{children}</Page>
}

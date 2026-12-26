import type { Metadata } from 'next'
import { Bricolage_Grotesque, Spline_Sans_Mono } from 'next/font/google'
import './globals.css'
import { DataflareAnalytics } from '@/components/DataflareAnalytics'
import { AuthProvider } from '@/components/AuthProvider'

// Drawn after Antique Olive, the lettering of French shopfronts.
const text = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz', 'wdth'],
  variable: '--font-text',
})

const code = Spline_Sans_Mono({
  subsets: ['latin'],
  variable: '--font-code',
})

export const metadata: Metadata = {
  icons: { icon: '/favicon.png', apple: '/favicon.png' },
  title: 'LeMock - Schema-Driven Mock API',
  description: 'Free mock API service with realistic data. Schema-driven, instantly available, perfect for prototyping and testing.',
  keywords: ['mock api', 'fake data', 'rest api', 'json api', 'testing', 'prototyping'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${text.variable} ${code.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <AuthProvider>
          {children}
        </AuthProvider>
        <DataflareAnalytics />
      </body>
    </html>
  )
}

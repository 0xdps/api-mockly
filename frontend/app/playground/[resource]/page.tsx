import { notFound, permanentRedirect } from 'next/navigation'
import { findSchema } from '@/lib/menu'

/** These pages were copies of /resources/{name}. */
export default async function OldResourcePlayground({ params }: { params: Promise<{ resource: string }> }) {
  const entry = findSchema((await params).resource)
  if (!entry) notFound()
  permanentRedirect(`/resources/${entry.name}`)
}

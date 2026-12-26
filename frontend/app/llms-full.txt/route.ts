import { groups, resourceFields } from '@/lib/menu'
import { fullReference } from '@/lib/reference'

export function GET() {
  return new Response(fullReference(groups, resourceFields()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })
}

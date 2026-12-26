import { groups } from '@/lib/menu'
import { shortReference } from '@/lib/reference'

export function GET() {
  return new Response(shortReference(groups), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })
}

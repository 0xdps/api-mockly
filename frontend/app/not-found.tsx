import Link from 'next/link'
import { Page } from '@/components/Page'
import { Icon } from '@/components/bistro/Icon'
import { Waiter } from '@/components/bistro/Waiter'

export const metadata = { title: 'Not on the menu | LeMock' }

export default function NotFound() {
  return (
    <Page>
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-16 md:grid-cols-2">
        <div>
          <h1 className="text-6xl sm:text-7xl">That’s not on the menu</h1>
          <p className="mt-5 max-w-md text-xl">There’s no page at this address. Everything we serve is listed on the menu.</p>
          <Link href="/templates" className="btn mt-8 text-lg"><Icon name="menu" className="h-6 w-6" />See the menu</Link>
        </div>
        <div className="mx-auto w-full max-w-md"><Waiter dish="empty" covered={false} walking={false} /></div>
      </div>
    </Page>
  )
}

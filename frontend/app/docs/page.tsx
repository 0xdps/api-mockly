import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Icon } from '@/components/bistro/Icon'
import { Code } from '@/components/bistro/ui'
import { Waiter } from '@/components/bistro/Waiter'
import { Page } from '@/components/Page'
import { groupIcon, type IconName } from '@/lib/icons'
import { groups } from '@/lib/menu'

export const metadata: Metadata = {
  title: 'API Documentation | LeMock',
  description: 'How to use the LeMock mock API: build and test guides, endpoints, query parameters, filtering, delays, failures and templates.',
  openGraph: {
    title: 'API Documentation | LeMock',
    description: 'How to use the LeMock mock API: guides, endpoints, query parameters, filtering and more.',
    url: 'https://www.lemock.dev/docs',
    siteName: 'LeMock',
    type: 'website',
  },
}

const CONTENTS: [string, string, IconName][] = [
  ['quick-start', 'Quick start', 'bolt'],
  ['build', 'Build with a mock', 'hammer'],
  ['test', 'Test with a mock', 'tick'],
  ['endpoints', 'Endpoints', 'signpost'],
  ['query-params', 'Query parameters', 'middleware'],
  ['filtering', 'Filtering', 'funnel'],
  ['search', 'Search', 'search'],
  ['middleware', 'Slow, broken and tenant data', 'delay'],
  ['response-format', 'Response format', 'braces'],
  ['auth', 'API keys', 'key'],
  ['resources', 'All resources', 'menu'],
  ['limits', 'Limits', 'cup'],
  ['ai', 'Use with AI', 'robot'],
]

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t-[3px] border-ink py-12 first:border-t-0 first:pt-0">
      <h2 className="flex items-center gap-4 text-4xl sm:text-5xl"><Icon name={CONTENTS.find(([section]) => section === id)![2]} className="h-10 w-10 sm:h-12 sm:w-12" />{title}</h2>
      <div className="mt-6 space-y-6 text-lg leading-relaxed">{children}</div>
    </section>
  )
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-base">
        <thead>
          <tr className="border-b-[3px] border-ink">{head.map((title) => <th key={title} scope="col" className="py-2 pr-6 font-bold">{title}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-b-2 border-ink/20 align-baseline">
              {row.map((cell, column) => <td key={column} className={`py-3 pr-6 ${column === 0 ? 'font-mono text-sm font-medium' : ''}`}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const C = ({ children }: { children: ReactNode }) => <code className="bg-ticket px-1.5 py-0.5 text-[0.9em]">{children}</code>

export default function DocsPage() {
  return (
    <Page>
      <section className="border-b-[3px] border-ink bg-ticket">
        <div className="mx-auto grid max-w-6xl items-end gap-6 px-4 pt-12 md:grid-cols-[1.4fr_1fr]">
          <div className="pb-12">
            <h1 className="text-6xl sm:text-8xl">How to order</h1>
            <p className="mt-6 max-w-lg text-xl leading-snug">Everything the API does, on one page. The base URL is <C>https://api.lemock.dev</C> and reading data needs no account.</p>
          </div>
          <div className="mx-auto hidden w-72 md:block"><Waiter dish="plain" covered walking={false} /></div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:self-start lg:overflow-y-auto">
          <ul className="flex flex-wrap gap-x-5 gap-y-2.5 lg:flex-col">
            {CONTENTS.map(([id, label, icon]) => <li key={id}><a href={`#${id}`} className="flex items-center gap-2.5 underline-offset-4 hover:underline"><Icon name={icon} />{label}</a></li>)}
          </ul>
          <p className="mt-6 flex gap-5 border-t-2 border-ink/25 pt-5 font-mono text-sm lg:flex-col lg:gap-2.5">
            <a href="/llms.txt" className="flex items-center gap-2.5 underline-offset-4 hover:underline"><Icon name="robot" />llms.txt</a>
            <a href="/llms-full.txt" className="flex items-center gap-2.5 underline-offset-4 hover:underline"><Icon name="robot" />llms-full.txt</a>
          </p>
        </nav>

        <div className="min-w-0">
          <Section id="quick-start" title="Quick start">
            <p>Copy, paste, run. There is nothing to install.</p>
            <Code label="Terminal" code={`# Ten users
curl "https://api.lemock.dev/users"

# One product, the same one every time
curl "https://api.lemock.dev/products/42"

# The cheapest orders first, only three fields
curl "https://api.lemock.dev/orders?sort=total&fields=id,customer_name,total"`} />
          </Section>

          <Section id="build" title="Build with a mock">
            <p>Use LeMock while your backend is being written, then point at the real one.</p>
            <ol className="list-decimal space-y-4 pl-6 marker:font-bold">
              <li>Agree on the shape with whoever is writing the backend. Start from <Link href="/templates" className="link">something on the menu</Link>, or save your own schema as a <Link href="#auth" className="link">template</Link>.</li>
              <li>Keep the base URL in one place.</li>
              <li>Build every screen against the mock.</li>
              <li>Change that one line when the backend is ready.</li>
            </ol>
            <Code label="api.ts" code={`const API = process.env.API_URL ?? 'https://api.lemock.dev'

export async function getUsers(page = 1) {
  const response = await fetch(\`\${API}/users?limit=20&page=\${page}\`)
  if (!response.ok) throw new Error(\`Users failed: \${response.status}\`)
  return response.json()
}`} />
          </Section>

          <Section id="test" title="Test with a mock">
            <p>The same request returns the same records every time, so tests can check exact values. Add a parameter to get the awkward cases too.</p>
            <Table
              head={['Add this', 'To check that your app']}
              rows={[
                ['?delay=3000', 'shows it is loading'],
                ['?flakyRate=1', 'handles an error and lets people try again'],
                ['?q=nothing-like-this', 'has something to say when a list is empty'],
                ['?limit=100', 'copes with a long list'],
                ['?locale=de-DE', 'fits names and places from elsewhere'],
              ]}
            />
            <Code label="users.test.js" code={`test('user 1 is always the same person', async () => {
  const get = async () => (await fetch('https://api.lemock.dev/users/1')).json()
  expect(await get()).toEqual(await get())
})

test('a failed request is reported', async () => {
  const response = await fetch('https://api.lemock.dev/users?flakyRate=1')
  expect(response.status).toBe(503)
})`} />
            <p>Past dates never change. Future dates always fall in the next calendar year, so they move once a year, on 1 January. You can try all of this by hand in the <Link href="/playground" className="link">playground</Link>.</p>
          </Section>

          <Section id="endpoints" title="Endpoints">
            <Table
              head={['Request', 'What you get']}
              rows={[
                ['GET /{resource}', 'A page of records'],
                ['GET /{resource}/{id}', 'One record. The list holds IDs 1 to 100'],
                ['GET /{resource}/meta', 'The JSON Schema behind the resource'],
                ['POST /{resource}', 'Your item back with a new ID. Needs a personal API key'],
                ['PUT /{resource}/{id}', 'The record with your changes. Needs a personal API key'],
                ['DELETE /{resource}/{id}', 'An empty 204. Needs a personal API key'],
                ['GET /t/{templateId}', 'Records from a saved template. Needs an API key'],
                ['GET /status/{code}', 'That status code, for example /status/418'],
                ['GET /delay/{ms}', 'A reply after that many milliseconds'],
                ['ANY /echo', 'Your own request, described back to you'],
              ]}
            />
            <p>Writes are never saved. They return what a real API would, and the data stays as it was.</p>
          </Section>

          <Section id="query-params" title="Query parameters">
            <Table
              head={['Parameter', 'Default', 'What it does']}
              rows={[
                ['limit', '10', 'Records per page, from 1 to 100'],
                ['page', '1', 'Which page'],
                ['offset', '', 'Where to start. Used instead of page'],
                ['sort', '', 'The field to sort by'],
                ['order', 'asc', 'asc or desc'],
                ['q', '', 'Search text'],
                ['search_fields', 'all', 'Which fields to search, separated by commas'],
                ['fields', 'all', 'Which fields to return, separated by commas'],
                ['{field}', '', 'Filter on a field, for example status=active'],
                ['locale', '', 'Names, cities and phone numbers from another country'],
                ['delay', '0', 'Milliseconds to wait, up to 30,000'],
                ['flakyRate', '0', 'Chance of a 503, from 0 to 1'],
                ['skip_cache', 'false', 'Different random records on every request'],
              ]}
            />
          </Section>

          <Section id="filtering" title="Filtering">
            <p>Put an operator after the field name.</p>
            <Table
              head={['Operator', 'Means', 'Example']}
              rows={[
                ['=', 'is', <C key="e">?category=Electronics</C>],
                ['!=', 'is not', <C key="e">?status!=inactive</C>],
                ['> and >=', 'more than, at least', <C key="e">?price&gt;=100</C>],
                ['< and <=', 'less than, at most', <C key="e">?stock&lt;=10</C>],
                ['~contains', 'contains', <C key="e">?name~contains=pro</C>],
                ['~startsWith', 'starts with', <C key="e">?sku~startsWith=5</C>],
                ['~endsWith', 'ends with', <C key="e">?email~endsWith=.com</C>],
              ]}
            />
            <Code label="Terminal" code={`curl "https://api.lemock.dev/products?price>=100&price<=500&sort=price"`} />
          </Section>

          <Section id="search" title="Search">
            <p><C>q</C> looks for text anywhere in a record and ignores capitals. Narrow it with <C>search_fields</C>.</p>
            <Code label="Terminal" code={`curl "https://api.lemock.dev/users?q=smith&search_fields=last_name,email"`} />
          </Section>

          <Section id="middleware" title="Slow, broken and tenant data">
            <p><strong>Slow.</strong> <C>delay=2000</C> holds any reply for two seconds.</p>
            <p><strong>Broken.</strong> <C>flakyRate=0.3</C> turns about three in ten replies into a 503.</p>
            <p><strong>Another country.</strong> <C>locale</C> accepts ar-SA, de-DE, en-GB, en-IN, es-ES, fr-FR, ja-JP, ko-KR, pt-BR and zh-CN.</p>
            <p><strong>Tenants.</strong> Send an <C>X-Tenant-ID</C> header and each tenant gets its own records, the same ones every time.</p>
            <p><strong>Tracing.</strong> Send an <C>X-Request-ID</C> header and it comes back on the reply. Leave it out and one is made for you.</p>
            <Code label="Terminal" code={`curl "https://api.lemock.dev/orders?delay=1500&flakyRate=0.3" \\
  -H "X-Tenant-ID: tenant-a"`} />
          </Section>

          <Section id="response-format" title="Response format">
            <p>A list comes in <C>data</C>, with the paging details beside it. A single record comes on its own.</p>
            <Code label="GET /users?limit=1" code={`{
  "data": [
    { "id": 1, "first_name": "Armand", "last_name": "Cruz", "city": "San Francisco" }
  ],
  "pagination": { "page": 1, "limit": 1, "total": 100, "total_pages": 100 }
}`} />
            <Table
              head={['Header', 'What it tells you']}
              rows={[
                ['X-Request-ID', 'The ID of this request'],
                ['X-Cache', 'BYPASS when skip_cache, locale or X-Tenant-ID was used. Otherwise MISS or HIT'],
              ]}
            />
          </Section>

          <Section id="auth" title="API keys">
            <p>You only need a key to use saved templates, or to send POST, PUT and DELETE. <Link href="/login" className="link">Sign in</Link> to make one for free.</p>
            <Table
              head={['Key', 'Use it for']}
              rows={[
                ['mk_', 'Your own templates, public or private, and writes. Keep it secret'],
                ['mak_', 'Public templates only. Safe to share with people who use yours'],
              ]}
            />
            <Code label="Terminal" code={`curl "https://api.lemock.dev/t/YOUR_TEMPLATE_ID" \\
  -H "X-API-Key: mk_your_key"

curl -X POST "https://api.lemock.dev/orders" \\
  -H "X-API-Key: mk_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{"note": "extra napkins"}'`} />
          </Section>

          <Section id="resources" title="All resources">
            <p>Choose one to try it and see its schema.</p>
            <div className="gap-x-10 sm:columns-2 xl:columns-3">
              {groups.map(([group, items]) => (
                <section key={group} className="mb-7 break-inside-avoid">
                  <h3 className="flex items-center gap-2 border-b-[3px] border-ink pb-1 text-xl capitalize"><Icon name={groupIcon(group)} />{group}</h3>
                  <ul className="mt-2 font-mono text-sm">
                    {items.map(({ name, path }) => <li key={name}><Link href={`/resources/${name}`} className="block py-0.5 hover:bg-ticket">{path}</Link></li>)}
                  </ul>
                </section>
              ))}
            </div>
          </Section>

          <Section id="limits" title="Limits">
            <ul className="list-disc space-y-2 pl-6">
              <li>There are no rate limits and no quotas.</li>
              <li>Any website can call the API from a browser.</li>
              <li>Each list holds 100 records.</li>
              <li>A free account can save 10 templates.</li>
              <li>One request reads one resource. There are no joins, GraphQL or WebSockets.</li>
            </ul>
          </Section>

          <Section id="ai" title="Use with AI">
            <p>Give your assistant <a href="/llms.txt" className="link">llms.txt</a> for a short reference, or <a href="/llms-full.txt" className="link">llms-full.txt</a> for all of it.</p>
            <Code label="Prompt" code={`Using the LeMock API described at https://www.lemock.dev/llms.txt,
write a React hook that loads /users a page at a time, with search,
and handles the loading, empty and error states.`} />
          </Section>
        </div>
      </div>
    </Page>
  )
}

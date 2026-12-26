// The API reference. Feeds /llms.txt, /llms-full.txt and the tables on /docs.
// reference.test.mjs checks it against the schemas and the Go source.
// Type imports only, so node can run that test without a build.
import type { MenuItem } from './menu'

export const API = 'https://api.lemock.dev'
const SITE = 'https://www.lemock.dev'

export type Rows = [string, ...string[]][]

export const ENDPOINTS: Rows = [
  ['GET /{resource}', 'A page of records'],
  ['GET /{resource}/{id}', 'One record. Lists hold IDs 1 to 100, and any other ID also returns a repeatable record'],
  ['GET /{resource}/meta', 'The JSON Schema behind the resource'],
  ['POST /{resource}', 'Your item back with a new ID, status 201. Needs a personal API key'],
  ['PUT /{resource}/{id}', 'The record with your changes, status 200. Needs a personal API key'],
  ['DELETE /{resource}/{id}', 'An empty 204. Needs a personal API key'],
  ['GET /t/{templateId}', 'Records from a saved template. Needs an API key'],
  ['GET /t/{templateId}/meta', 'The template and its schema. Needs an API key'],
  ['GET /templates', 'Public templates, built-in ones first. Takes limit and offset'],
  ['GET /templates/{id}', 'One public template with its schema'],
  ['GET /', 'Every resource name, grouped by category'],
  ['GET /{category}', 'The resource names in one category, for example /commerce'],
  ['GET /{category}/{resource}', 'A plain array of records, without data or pagination. Takes count, up to 100'],
  ['GET /status/{code}', 'That status code, from 200 to 599'],
  ['GET /delay/{ms}', 'A reply after that many milliseconds, up to 30,000'],
  ['ANY /echo', 'Your own request described back to you: method, headers, query and body, up to 256 KiB'],
]

export const PARAMETERS: Rows = [
  ['limit', '10', 'Records per page, from 1 to 100. Higher values are treated as 100'],
  ['page', '1', 'Which page, counting from 1'],
  ['offset', '', 'How many records to skip. Used instead of page'],
  ['sort', '', 'The field to sort by'],
  ['order', 'asc', 'asc or desc'],
  ['q', '', 'Search text. Finds it anywhere in a record and ignores capitals'],
  ['search_fields', 'all', 'Which fields to search, separated by commas'],
  ['fields', 'all', 'Which fields to return, separated by commas. Works on lists and single records'],
  ['{field}', '', 'Filter on a field, for example status=active'],
  ['locale', '', 'Names, cities, phone numbers and postcodes from another country'],
  ['delay', '0', 'Milliseconds to wait before replying, up to 30,000'],
  ['flakyRate', '0', 'Chance of a 503, from 0 (never) to 1 (always)'],
  ['skip_cache', 'false', 'true gives different random records on every request'],
]

export const OPERATORS: Rows = [
  ['=', 'is exactly', 'category=Electronics'],
  ['!=', 'is not', 'category!=Electronics'],
  ['> and >=', 'more than, at least. Numbers only', 'price>=100'],
  ['< and <=', 'less than, at most. Numbers only', 'price<500'],
  ['~contains', 'contains, ignoring capitals', 'email~contains=example'],
  ['~startsWith', 'starts with, ignoring capitals', 'last_name~startsWith=b'],
  ['~endsWith', 'ends with, ignoring capitals', 'email~endsWith=.com'],
]

export const HEADERS: Rows = [
  ['X-Tenant-ID', 'request', 'Gives each tenant its own records, the same ones every time'],
  ['X-Request-ID', 'both', 'Comes back on the reply. One is made for you if you leave it out'],
  ['X-API-Key', 'request', 'Your key, for templates and writes. Authorization: Bearer works too'],
  ['X-Cache', 'reply', 'BYPASS when skip_cache, locale or X-Tenant-ID was used. Otherwise MISS or HIT. The data is the same either way'],
]

export const ERRORS: Rows = [
  ['400', 'The body is not valid JSON, breaks the schema, or includes an id in a POST'],
  ['401', 'The API key is missing, wrong or revoked'],
  ['403', 'The key is real but not allowed: a mak_ key used for writes or for a private template'],
  ['404', 'No such resource, template or page. Unknown resources reply in plain text, not JSON'],
  ['405', 'The method is not supported. PATCH is not available'],
  ['413', 'The /echo body is over 256 KiB'],
  ['503', 'A failure you asked for with flakyRate'],
]

export const LOCALES: Rows = [
  ['ar-SA', 'Saudi Arabia'], ['de-DE', 'Germany'], ['en-GB', 'United Kingdom'], ['en-IN', 'India'], ['es-ES', 'Spain'],
  ['fr-FR', 'France'], ['ja-JP', 'Japan'], ['ko-KR', 'South Korea'], ['pt-BR', 'Brazil'], ['zh-CN', 'China'],
]

export const LIMITS = [
  'There are no rate limits and no quotas.',
  'Any website can call the API from a browser.',
  'Each list holds 100 records.',
  'A free account can save 10 templates, each with a schema of up to 64 KiB.',
  'Writes are never saved. They reply like a real API, and the data stays as it was.',
  'One request reads one resource. There are no joins, GraphQL, WebSockets or streaming.',
]

export const TEMPLATE_RULES = [
  'The schema needs "type": "object" and at least one field under "properties".',
  'Set "x-generator" on a field to choose what goes in it. A name the API does not know gives a random sentence.',
  'Without a generator, the type decides: a word for a string, a number for an integer or number, true or false for a boolean. The formats email, uri, uuid and date-time are understood.',
  'random_int, number and age take a range: "x-generator-params": { "min": 1, "max": 5 }. "minimum" and "maximum" work too.',
  'An "id" field made with random_int counts up from its minimum, so IDs are unique.',
  'If a record has first_name and last_name, its email and username are built from them.',
  'enum, nested objects and arrays are not generated. Such a field gets a single word.',
]

export const GENERATORS: Record<string, string> = {
  Numbers: 'random_int number autoincrement float price percentage',
  People: 'name first_name last_name email username password gender age avatar job job_title phone phone_number',
  Places: 'address street city state country zip zip_code latitude longitude country_code country_code3 capital region subregion population city_population area elevation timezone calling_code flag_url',
  'Dates and times': 'past_date past future_date future date date_time',
  Text: 'word sentence paragraph text catch_phrase quote slug tags',
  'Yes or no, and state': 'bool boolean status priority condition',
  'Web and IDs': 'uuid url domain domain_name ipv4 ipv6 mac_address user_agent image_url image_width image_height image_format file_size color',
  Shopping: 'category currency coupon_code discount_type order_number order_status payment_method payment_status shipping_cost tax card_last4 card_brand transaction_id invoice_number invoice_status subscription_plan subscription_status billing_cycle',
  Companies: 'company industry company_size founded_year revenue employees salary_min salary_max job_type job_level organization_type project_status task_status meeting_type meeting_status',
  Money: 'exchange_rate currency_code currency_name currency_symbol stock_symbol stock_price stock_change stock_change_percent stock_volume stock_exchange market_cap crypto_symbol crypto_name crypto_price crypto_supply',
  Weather: 'temperature humidity pressure wind_speed wind_direction weather_condition weather_description visibility uv_index',
  Education: 'course_title course_category course_level course_duration student_id grade major gpa',
  'Books, film and music': 'movie_title movie_genre movie_year movie_duration movie_budget movie_revenue book_title book_genre book_pages isbn music_genre album_title album_duration video_duration video_category podcast_category podcast_duration news_category article_category faq_category quote_category',
  'Food and events': 'cuisine restaurant_name price_range opening_hours recipe_title recipe_category difficulty prep_time cook_time servings calories venue event_title event_category',
  Travel: 'hotel_name hotel_stars hotel_price hotel_rooms amenities flight_number airline airport_code flight_duration aircraft flight_price flight_class flight_status',
  Cars: 'car_make car_model car_year vin car_type fuel_type transmission mileage car_price car_features',
  Property: 'property_title property_type property_status property_price bedrooms bathrooms property_area year_built property_features',
  Sport: 'sport league team_name stadium position height weight match_status',
  Support: 'ticket_number ticket_status ticket_category message_type notification_type',
  Languages: 'language language_native language_code language_code3 language_family languages_array language_countries currency_countries speakers',
}

const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows].map((row) => `| ${row.map((cell) => cell.replaceAll('|', '\\|')).join(' | ')} |`).join('\n')
const code = (rows: Rows) => rows.map(([first, ...rest]) => [`\`${first}\``, ...rest])
const list = (items: string[]) => items.map((item) => `- ${item}`).join('\n')
const fence = (language: string, text: string) => `\`\`\`${language}\n${text}\n\`\`\``

const SUMMARY = `LeMock is a free mock REST API. It serves realistic, repeatable JSON for 100 resources in 14 categories, so you can build and test against an API before your own exists. Reading needs no account or key.`

const KEY_FACTS = [
  `Base URL: ${API}`,
  'The same request always returns the same records, so tests can check exact values.',
  'Lists reply with { "data": [...], "pagination": { "page", "limit", "total", "total_pages" } }. A single record replies on its own, with no wrapper.',
  'Every list holds 100 records with IDs 1 to 100.',
  'Resource names are plural: /users, /orders, /companies. Use only the names listed below.',
  'Nothing is ever saved. POST, PUT and DELETE reply like a real API and change nothing.',
]

const QUICK_START = `# Ten users
curl "${API}/users"

# One user, the same person every time
curl "${API}/users/1"

# Search, sort, and return three fields
curl "${API}/users?q=johnston&sort=age&order=desc&fields=id,last_name,age"

# Filter
curl "${API}/products?category=Electronics&price<500"

# Test the awkward cases: slow, failing, empty
curl "${API}/orders?delay=3000"
curl "${API}/orders?flakyRate=1"
curl "${API}/orders?q=nothing-like-this"`

const resourceNames = (groups: [string, MenuItem[]][]) =>
  groups.map(([group, items]) => `- ${group}: ${items.map(({ path }) => path.slice(1)).join(', ')}`).join('\n')

/** /llms.txt: enough to use the API, in the llmstxt.org layout. */
export function shortReference(groups: [string, MenuItem[]][]) {
  return `# LeMock

> ${SUMMARY}

${list(KEY_FACTS)}

## Quick start

${fence('bash', QUICK_START)}

## Endpoints

${table(['Request', 'What you get'], code(ENDPOINTS))}

## Query parameters

${table(['Parameter', 'Default', 'What it does'], code(PARAMETERS))}

## Filters

Write the operator after the field name: \`?price>=100&price<=500\`

${table(['Operator', 'Matches when the field', 'Example'], code(OPERATORS))}

## Headers

${table(['Header', 'Sent on', 'What it does'], code(HEADERS))}

## API keys

Only saved templates and POST, PUT and DELETE need a key. Keys starting with \`mk_\` are personal: your own templates, and writes. Keys starting with \`mak_\` read public templates only and are safe to share.

## Resources

${resourceNames(groups)}

## Limits

${list(LIMITS)}

## Docs

- [Full reference](${SITE}/llms-full.txt): every field of every resource, errors, writing your own schemas, and code examples
- [Docs](${SITE}/docs): the same for people, with guides for building and testing with a mock
- [The menu](${SITE}/templates): search all resources
- [Playground](${SITE}/playground): send test requests from the browser

## Optional

- [API keys](${SITE}/dashboard/api-keys): make a key, after signing in
- [New template](${SITE}/dashboard/templates/new): serve your own JSON Schema
- [Source code](https://github.com/0xdps/api-mockly)
`
}

export interface ResourceFields {
  path: string
  group: string
  description: string
  fields: [name: string, type: string][]
}

/** /llms-full.txt: everything, including the fields of all resources. */
export function fullReference(groups: [string, MenuItem[]][], resources: ResourceFields[]) {
  const byGroup = groups.map(([group]) => `### ${group}\n\n${resources.filter((resource) => resource.group === group).map(({ path, description, fields }) =>
    `#### ${path}\n\n${description}\n\n${fields.map(([name, type]) => `${name}: ${type}`).join(', ')}`).join('\n\n')}`).join('\n\n')

  return `# LeMock: full API reference

> ${SUMMARY}

${list(KEY_FACTS)}

Shorter version: ${SITE}/llms.txt

## Quick start

${fence('bash', QUICK_START)}

## Endpoints

${table(['Request', 'What you get'], code(ENDPOINTS))}

## Response format

A list, from \`GET /users?limit=1&fields=id,first_name,last_name,city\`:

${fence('json', `{
  "data": [
    { "id": 1, "first_name": "Armand", "last_name": "Cruz", "city": "San Francisco" }
  ],
  "pagination": { "page": 1, "limit": 1, "total": 100, "total_pages": 100 }
}`)}

A single record, from \`GET /users/1?fields=id,first_name,last_name,city\`:

${fence('json', `{ "id": 1, "first_name": "Armand", "last_name": "Cruz", "city": "San Francisco" }`)}

- \`total\` counts the records that match your search and filters.
- A page past the end replies 200 with an empty \`data\`.
- When nothing matches, \`total\` is 0 and \`total_pages\` is 1.
- \`GET /{category}/{resource}\` is the exception: it replies with a plain array.

## Query parameters

${table(['Parameter', 'Default', 'What it does'], code(PARAMETERS))}

A value the API can't read, such as \`limit=abc\`, is ignored and the default is used. Sorting by a field that doesn't exist changes nothing.

## Filters

Write the operator after the field name. Several filters must all match.

${table(['Operator', 'Matches when the field', 'Example'], code(OPERATORS))}

${fence('bash', `curl "${API}/products?price>=100&price<=500&sort=price"
curl "${API}/users?country!=Ghana&age>=18"
curl "${API}/users?last_name~startsWith=b"`)}

- \`=\` and \`!=\` compare exactly, including capitals.
- \`>\`, \`>=\`, \`<\` and \`<=\` only work on numbers. For dates, sort by the field instead.
- Put strict \`>\` and \`<\` in the URL yourself. HTTP libraries that build the query from an object add an \`=\`, which turns \`price>\` into \`price>=\`.

## Repeatable data

- The same request returns the same records on every call, so they are safe for tests and snapshots.
- \`GET /users/42\` is the same record that \`GET /users\` lists with ID 42.
- Each \`X-Tenant-ID\` and each \`locale\` has its own repeatable records.
- Past dates never change. Future dates fall in the next calendar year, so they move once a year, on 1 January (UTC).
- \`skip_cache=true\` turns this off and returns new random records each time.

## Testing slow, failing and unusual replies

${table(['Add this', 'To check that an app'], [
    ['`delay=3000`', 'shows it is loading, and times out properly'],
    ['`flakyRate=1`', 'handles an error and offers a retry'],
    ['`flakyRate=0.3`', 'recovers when about three in ten requests fail'],
    ['`q=nothing-like-this`', 'says something useful when a list is empty'],
    ['`limit=100`', 'copes with a long list'],
    ['`locale=ja-JP`', 'fits names and places from elsewhere'],
  ])}

The reply to a request that \`flakyRate\` failed:

${fence('json', '{ "error": "Service Unavailable", "message": "Simulated failure from flakyRate parameter", "rate": 1 }')}

For a status code other than 503, call \`/status/{code}\`.

## Locales

${LOCALES.map(([tag, country]) => `\`${tag}\` (${country})`).join(', ')}. Any other tag gives the default data.

## Headers

${table(['Header', 'Sent on', 'What it does'], code(HEADERS))}

## Errors

${table(['Status', 'Meaning'], code(ERRORS))}

Errors are JSON with an \`error\` message, apart from 404 for an unknown resource and 405, which are plain text.

## API keys and writes

Reading built-in resources needs no key. Make a key at ${SITE}/dashboard/api-keys and send it as \`X-API-Key\`, or as \`Authorization: Bearer\`.

${table(['Key', 'Use it for'], [
    ['`mk_`', 'Your own templates, public or private, and POST, PUT and DELETE. Keep it secret'],
    ['`mak_`', 'Reading public templates. Safe to share'],
  ])}

${fence('bash', `# Replies 201 with your item and a new id
curl -X POST "${API}/orders" \\
  -H "X-API-Key: mk_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{"note": "extra napkins"}'

# Replies 200 with order 42 and your change applied
curl -X PUT "${API}/orders/42" \\
  -H "X-API-Key: mk_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{"status": "shipped"}'

# Replies 204 with no body
curl -X DELETE "${API}/orders/42" -H "X-API-Key: mk_your_key"`)}

- Leave \`id\` out of a POST. The API chooses it.
- Fields you send are checked against the resource's schema.
- Nothing is stored, so a later GET returns the original record.

## Your own templates

A template is your own JSON Schema with its own URL. Save one at ${SITE}/dashboard/templates/new, then read it with a key. It takes the same query parameters as built-in resources.

${fence('json', `{
  "type": "object",
  "properties": {
    "id": { "type": "integer", "x-generator": "random_int" },
    "name": { "type": "string", "x-generator": "name" },
    "stars": { "type": "integer", "x-generator": "random_int", "x-generator-params": { "min": 1, "max": 5 } },
    "joined": { "type": "string", "x-generator": "past_date" }
  }
}`)}

${fence('bash', `curl "${API}/t/YOUR_TEMPLATE_ID?limit=5&sort=stars&order=desc" -H "X-API-Key: mk_your_key"`)}

The reply has \`data\`, \`pagination\` (with \`total\`, \`limit\` and \`offset\`) and \`template\`.

${list(TEMPLATE_RULES)}

### Generators

${Object.entries(GENERATORS).map(([group, names]) => `- ${group}: ${names.split(' ').join(', ')}`).join('\n')}

## Code examples

JavaScript or TypeScript, with the base URL in one place so you can swap in your own backend later:

${fence('ts', `const BASE = process.env.API_URL ?? '${API}'

export async function getUsers(page = 1) {
  const response = await fetch(\`\${BASE}/users?limit=20&page=\${page}\`)
  if (!response.ok) throw new Error(\`Users failed: \${response.status}\`)
  const { data, pagination } = await response.json()
  return { users: data, pages: pagination.total_pages }
}`)}

Python:

${fence('python', `import requests

response = requests.get("${API}/orders", params={"limit": 20, "sort": "total", "order": "desc"})
response.raise_for_status()
orders = response.json()["data"]`)}

Go:

${fence('go', `resp, err := http.Get("${API}/products?limit=20")
if err != nil {
	return err
}
defer resp.Body.Close()

var page struct {
	Data []struct {
		ID    int     \`json:"id"\`
		Name  string  \`json:"name"\`
		Price float64 \`json:"price"\`
	} \`json:"data"\`
}
return json.NewDecoder(resp.Body).Decode(&page)`)}

## Limits

${list(LIMITS)}

## Resources and their fields

All ${resources.length} resources. Dates are ISO 8601 strings.

${byGroup}
`
}

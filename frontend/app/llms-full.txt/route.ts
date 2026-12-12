import { NextResponse } from 'next/server'
import { readFileSync } from 'fs'
import { join } from 'path'

const TEMPLATE_API_ADDENDUM = `

---

## User Template API

In addition to the 100+ built-in public resources, LeMock supports user-created templates.

### What are Templates?

Templates are custom JSON schemas created by users that define the shape of the mock data returned. Each template gets its own endpoint protected by an API key.

### Creating Templates

1. Sign in at https://www.lemock.dev
2. Go to https://www.lemock.dev/dashboard/templates/new
3. Define a JSON Schema with your desired fields
4. Generate an API key at https://www.lemock.dev/dashboard/api-keys

### Template Endpoint

\`\`\`
GET https://api.lemock.dev/t/{templateId}
Authorization: Bearer <api-key>
\`\`\`

All the same query parameters (pagination, sorting, search, filtering, field selection) work on template endpoints.

### Example

\`\`\`bash
# Create a template with schema:
# { "properties": { "name": { "type": "string" }, "score": { "type": "integer" } } }

# Access the template
curl -H "Authorization: Bearer mk_your_key_here" \\
  "https://api.lemock.dev/t/your-template-id?limit=5&sort=score&order=desc"
\`\`\`

### Template Visibility

- **Private** — Only accessible with your own API key
- **Public** — Accessible with any LeMock API key (\`mak_\` prefix)

### Explore Public Templates

Browse community templates at: https://www.lemock.dev/templates

---

*This document was generated from the LeMock API source. For interactive documentation, visit https://www.lemock.dev/docs*
`

export async function GET() {
  let content: string
  try {
    // Read the backend API_DOCUMENTATION.md at request time
    const docPath = join(process.cwd(), '..', 'backend', 'API_DOCUMENTATION.md')
    content = readFileSync(docPath, 'utf-8')
  } catch {
    content = '# LeMock API — Full Documentation\n\nSee https://www.lemock.dev/docs for the full reference.\n'
  }

  return new NextResponse(content + TEMPLATE_API_ADDENDUM, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}

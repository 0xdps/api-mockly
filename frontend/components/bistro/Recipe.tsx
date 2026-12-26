import { Icon } from './Icon'

interface Property {
  type?: string
  format?: string
  description?: string
  'x-generator'?: string
}

/** The schema behind a resource, field by field, with the raw JSON tucked underneath. */
export function Recipe({ schema }: { schema: { properties?: Record<string, Property>; required?: string[] } }) {
  const fields = Object.entries(schema.properties ?? {})
  return (
    <section className="border-t-[3px] border-ink bg-panel">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="flex items-center gap-4 text-4xl sm:text-5xl"><Icon name="card" className="h-10 w-10 sm:h-12 sm:w-12" />The recipe</h2>
        <p className="mt-3 max-w-2xl text-lg">Every record is made from this JSON Schema. The generator decides what goes in each field.</p>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[38rem] text-left">
            <thead>
              <tr className="border-b-[3px] border-ink">
                {['Field', 'Type', 'Generator', 'What it is'].map((title) => <th key={title} scope="col" className="py-2 pr-6 font-bold">{title}</th>)}
              </tr>
            </thead>
            <tbody>
              {fields.map(([name, field]) => (
                <tr key={name} className="border-b-2 border-ink/20 align-baseline">
                  <th scope="row" className="py-3 pr-6 font-mono text-sm font-medium">{name}{schema.required?.includes(name) && <span className="font-sans font-normal"> (required)</span>}</th>
                  <td className="py-3 pr-6">{field?.format ?? field?.type ?? 'any'}</td>
                  <td className="py-3 pr-6 font-mono text-sm">{field?.['x-generator'] ?? ''}</td>
                  <td className="py-3">{field?.description ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="mt-8">
          <summary className="link w-fit">Show the raw JSON Schema</summary>
          <pre className="mt-4 max-h-[32rem] overflow-auto border-[3px] border-ink bg-paper p-4 text-sm leading-6">{JSON.stringify(schema, null, 2)}</pre>
        </details>
      </div>
    </section>
  )
}

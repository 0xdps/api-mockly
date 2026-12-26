import type { ResourceFields } from './reference'
import { schemasManifest, type SchemaEntry } from './schemas-manifest'

export interface MenuItem {
  name: string // "product", used by /resources/{name}
  path: string // "/products", what the API serves
  group: string
  description: string
}

const toItem = ({ name, group, schema }: SchemaEntry): MenuItem => ({
  name,
  group,
  path: schema['x-resource']?.routes?.path ?? `/${schema['x-resource']?.name ?? name}`,
  description: schema.description ?? '',
})

export const menu: MenuItem[] = schemasManifest.map(toItem)

/** The menu by group, biggest group first. */
export const groups: [string, MenuItem[]][] = Object.entries(
  menu.reduce((groups, item) => {
    ;(groups[item.group] ??= []).push(item)
    return groups
  }, {} as Record<string, MenuItem[]>),
).sort((a, b) => b[1].length - a[1].length)

/** Finds a schema by its own name or by the plural the API uses: "product" or "products". */
export function findSchema(name: string): SchemaEntry | undefined {
  return schemasManifest.find((entry) => entry.name === name) ?? schemasManifest.find((entry) => entry.schema['x-resource']?.name === name)
}

/** Every resource with its field names and types, for the full reference. */
export function resourceFields(): ResourceFields[] {
  return schemasManifest.map((entry) => ({
    ...toItem(entry),
    fields: Object.entries<{ type?: string }>(entry.schema.properties ?? {}).map(([name, { type }]) => [name, type ?? 'any']),
  }))
}

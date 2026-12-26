import { MiddlewareTool } from '@/components/playground/MiddlewareTool'
import { findSchema, menu } from '@/lib/menu'

export default function MiddlewarePage() {
  return <MiddlewareTool menu={menu.map(({ name, path }) => ({ path, fields: Object.keys(findSchema(name)?.schema.properties ?? {}) }))} />
}

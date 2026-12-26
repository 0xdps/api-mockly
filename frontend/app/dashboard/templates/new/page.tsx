import { menu, findSchema } from '@/lib/menu'
import { NewTemplate } from './NewTemplate'

export default function NewTemplatePage() {
  return <NewTemplate menu={menu.map(({ name, path }) => ({ name, path, schema: JSON.stringify(findSchema(name)?.schema, null, 2) }))} />
}

'use client'

import { useState } from 'react'
import { OrderTicket } from '@/components/bistro/OrderTicket'
import { Select } from '@/components/bistro/Select'
import { Row } from '@/components/bistro/ui'
import { ToolIntro } from './ToolIntro'

export function MiddlewareTool({ menu }: { menu: { path: string; fields: string[] }[] }) {
  const [path, setPath] = useState('/users')
  const chosen = menu.find((item) => item.path === path) ?? menu[0]
  return (
    <OrderTicket
      withHeaders
      event="middleware_test"
      base={chosen.path}
      fields={chosen.fields}
      intro={<ToolIntro title="Everything at once">Every parameter and header on one ticket. Mix them on any resource. Each X-Tenant-ID gets its own data, and the same data every time.</ToolIntro>}
    >
      <Row legend="From the menu" icon="menu">
        <Select label="Resource" mono className="w-64" value={chosen.path} options={menu.map(({ path }) => ({ value: path, label: path }))} onChange={setPath} />
      </Row>
    </OrderTicket>
  )
}

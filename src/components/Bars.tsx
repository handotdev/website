import type { CSSProperties, ReactNode } from 'react'

export type Measure = [label: string, value: number]

interface Props {
  rows: Measure[]
  unit: string
  children?: ReactNode
}

// A real table, so the numbers survive in RSS and without styles. The rule
// under each row is drawn to scale against the largest value.
export function Rows({ rows, unit }: Pick<Props, 'rows' | 'unit'>) {
  const most = Math.max(...rows.map(([, value]) => value))
  return <table>
    <tbody>
      {rows.map(([label, value]) =>
        <tr key={label} data-value={value} style={{ '--share': value / most * 100 + '%' } as CSSProperties}>
          <th scope="row">{label}</th>
          <td>{value.toLocaleString('en-US')} {unit}</td>
        </tr>)}
    </tbody>
  </table>
}

export default function Bars({ rows, unit, children }: Props) {
  return <figure className="bars">
    <Rows rows={rows} unit={unit} />
    {children && <figcaption>{children}</figcaption>}
  </figure>
}

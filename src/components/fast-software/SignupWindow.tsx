import { readFileSync } from 'node:fs'
import type { CSSProperties } from 'react'
import { inline } from '../../lib/inline'

const slider = inline(readFileSync('src/scripts/signup-window.js', 'utf8'))
const first = 20
const signups = {
  'United States': [7, 10, 8, 7, 6, 3, 4, 8, 10, 11, 10, 8, 7, 4, 8, 9, 10, 9, 8, 6, 5, 9, 14, 22, 24, 18, 13, 12, 8, 9, 7],
  'Germany': [3, 4, 6, 7, 6, 4, 3, 2, 2, 3, 4, 2, 2, 1, 4, 4, 3, 2, 4, 4, 3, 7, 11, 12, 8, 6, 3, 3, 3, 4, 3],
  'India': [2, 4, 3, 3, 4, 2, 3, 4, 8, 14, 18, 15, 9, 6, 8, 6, 4, 3, 3, 2, 1, 4, 7, 11, 10, 8, 6, 5, 6, 4, 3],
  'Japan': [1, 2, 1, 3, 2, 1, 2, 1, 2, 3, 1, 2, 2, 2, 3, 6, 12, 13, 15, 9, 5, 6, 3, 4, 5, 3, 4, 3, 2, 1, 2],
}

// Precompute the 25 possible weeks so dragging never needs a network request.
const byCountry = Object.values(signups)
const totals = byCountry[0].map((_, i) => byCountry.reduce((sum, country) => sum + country[i], 0))
const countries = Object.entries(signups).map(([name, counts]) => ({
  name,
  weeks: Array.from({ length: counts.length - 6 }, (_, i) =>
    counts.slice(i, i + 7).reduce((sum, count) => sum + count, 0)),
}))

export function SignupWindow() {
  return <figure id="signups" className="signups" aria-label="Seven days of sample signups">
    <div className="summary">
      <span>Signups by country</span>{' '}
      <label htmlFor="week">Dec {first} to Dec {first + 6}</label>
    </div>
    <table aria-label="Signups by country">
      <tbody>
        {countries.map(({ name, weeks }) => <tr key={name} data-weeks={weeks.join(',')}>
          <th scope="row">{name}</th>
          <td aria-hidden="true">
            <span className="bar" style={{ '--count': weeks[first - 1] } as CSSProperties} />
          </td>
          <td>{weeks[first - 1]}</td>
        </tr>)}
      </tbody>
    </table>
    <div className="track" style={{ '--from': first - 1 } as CSSProperties}>
      <div className="days" aria-hidden="true">
        {totals.map((total, i) => <span key={i} style={{ height: `${total * 2}%` }}
          data-in={i >= first - 1 && i < first + 6 ? '' : undefined} />)}
      </div>
      <span className="selection" aria-hidden="true" />
      <input hidden id="week" type="range" min="1" max={totals.length - 6} defaultValue={first}
        aria-label="Seven-day signup window" aria-valuetext={`December ${first} through December ${first + 6}`} />
      <span className="announcement" role="status" />
      <script dangerouslySetInnerHTML={{ __html: slider }} />
    </div>
    <figcaption>
      <span aria-hidden="true">Dec 1</span>Sample data<span aria-hidden="true">Dec 31</span>
    </figcaption>
  </figure>
}

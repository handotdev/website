import { readFileSync } from 'node:fs'
import { inline } from '../../lib/inline'
import { AppleIIe, MacBookPro } from './Computers'

const replay = inline(readFileSync('src/scripts/keypress.js', 'utf8'))
const computers = [
  { name: 'Apple IIe', year: 1983, delay: 30, Drawing: AppleIIe },
  { name: 'MacBook Pro', year: 2014, delay: 100, Drawing: MacBookPro },
]

export function Keypress() {
  return <figure id="keypress" className="keypress" aria-label="Simulated keystroke on two computers">
    <div className="computers">
      {computers.map(({ name, year, delay, Drawing }) =>
        <div key={name} data-delay={delay}>
          <Drawing />
          <span>{name}</span>{' '}
          <small>{year} · {delay} ms</small>{' '}
        </div>
      )}
    </div>
    <figcaption hidden>
      <button type="button" value="1" aria-label="Replay the keystroke in real time">Real time</button>
      <span aria-hidden="true">·</span>
      <button type="button" value="10" aria-label="Replay the keystroke 10× slower">10× slower</button>
      <span className="announcement" role="status" />
      <script dangerouslySetInnerHTML={{ __html: replay }} />
    </figcaption>
  </figure>
}

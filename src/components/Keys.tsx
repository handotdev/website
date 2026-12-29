import type { ReactNode } from 'react'
import { inline } from '../lib/inline'
import { Rows, type Measure } from './Bars'

interface Props {
  rows: Measure[]
  children?: ReactNode
}

// Without scripts this is the same table as Bars. With them, each row repeats
// what the reader types after its own delay in milliseconds.
function enhance() {
  const figure = document.currentScript!.parentElement!
  const input = figure.querySelector('input')!
  const screens = [...figure.querySelectorAll('tr')].map(row => {
    const screen = row.appendChild(document.createElement('td'))
    screen.className = 'screen'
    screen.ariaHidden = 'true'
    return [screen, Number(row.dataset.value)] as const
  })
  input.oninput = () => {
    const typed = input.value
    for (const [screen, delay] of screens) {
      setTimeout(() => {
        screen.textContent = typed
        screen.scrollLeft = screen.scrollWidth
      }, delay)
    }
  }
  for (const part of figure.querySelectorAll<HTMLElement>('[hidden]')) part.hidden = false
}

const script = inline('(' + enhance + ')()')

export default function Keys({ rows, children }: Props) {
  return <figure className="bars keys">
    <Rows rows={rows} unit="ms" />
    <input hidden type="text" placeholder="Type here" aria-label="Type to feel each delay"
      autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
    <figcaption>
      {children}
      <span hidden> Each line repeats what you type after that delay, on top of your own device’s.</span>
    </figcaption>
    <script dangerouslySetInnerHTML={{ __html: script }} />
  </figure>
}

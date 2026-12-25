import { Shell } from '../src/components/Shell'

export default function NotFound() {
  return (
    <Shell path="/404.html" title="Page not found">
      <h1>Page not found</h1>
      <a className="back" href="/#writings">← All writings</a>
    </Shell>
  )
}

import { readFileSync } from 'node:fs'
import { inline } from '../lib/inline'
import '../styles/prompt.css'

const copy = inline(readFileSync('src/scripts/prompt.js', 'utf8'))

export default function Prompt({ id = 'prompt', text }: { id?: string, text: string }) {
  const [lead, ...rest] = text.trim().replace(/\r\n/g, '\n').split('\n\n')
  if (!lead) throw new Error('A prompt needs text.')
  return (
    <figure className="prompt" id={id}>
      <figcaption>Prompt</figcaption>
      <div className="prompt-body">
        <div className="prompt-copy" hidden>
          <button type="button" aria-label="Copy prompt" title="Copy prompt">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"
              stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <g>
                <rect x="5.5" y="5.5" width="8.5" height="8.5" rx="1.5" />
                <path d="M3 10A1.5 1.5 0 0 1 1.5 8.5V3A1.5 1.5 0 0 1 3 1.5h5.5A1.5 1.5 0 0 1 10 3" />
              </g>
              <path d="m2.5 8 3.5 3.5 7.5-8" />
            </svg>
          </button>
          <span role="status" />
        </div>
        <p>{lead}</p>
        {rest.length > 0 && <details>
          <summary>
            <span>Show more</span><span>Show less</span>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="m2.5 4.5 3.5 3.5 3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div>
            {rest.map((line, i) =>
              <p key={i} className={/^\d+\. [^\n]{1,60}$/.test(line) ? 'list-lead' : undefined}>{line}</p>
            )}
          </div>
        </details>}
        <script dangerouslySetInnerHTML={{ __html: copy }} />
      </div>
    </figure>
  )
}

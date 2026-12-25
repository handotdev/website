import { beliefs } from "../data/home"

export function Beliefs() {
  return (
    <section id="beliefs">
      <h2>Some things I believe in</h2>
      <ul role="list">
        {beliefs.map(({ lead, link, detail }) => (
          <li key={lead}>
            <svg aria-hidden="true" viewBox="0 0 12 12" fill="currentColor">
              <circle cx="5" cy="3" r=".86" />
              <circle cx="2" cy="6" r=".86" />
              <circle cx="8" cy="6" r=".86" />
              <circle cx="5" cy="9" r=".86" />
            </svg>
            <strong className="list-lead">
              {link
                ? <>{lead + " "}<a className="inline-link" href={link.href}>{link.text}</a>.</>
                : lead + "."}
            </strong>{" " + detail}
          </li>
        ))}
      </ul>
    </section>
  )
}

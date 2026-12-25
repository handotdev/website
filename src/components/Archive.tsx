type Entry = {
  title: string
  date: string
  href: string
} & ({ displayDate: string } | { host: string; format: string })

type Props = { id: string; title: string; entries: Entry[] }

export function Archive({ id, title, entries }: Props) {
  const years = [...new Set(entries.map(entry => entry.date.slice(0, 4)))]
  return (
    <section className="archive" id={id}>
      <h2>{title}</h2>
      <div className="years">
        {years.map(year => (
          <section key={year}>
            <h3>{year}</h3>
            <ul role="list">
              {entries.filter(item => item.date.startsWith(year)).map(entry => (
                <li key={entry.href}>
                  <a href={entry.href}>{entry.title}</a>
                  {"host" in entry
                    ? <span>{entry.host + " · " + entry.format}</span>
                    : <time dateTime={entry.date}>{entry.displayDate}</time>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  )
}

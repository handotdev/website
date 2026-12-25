import { portrait } from '../generated/browser'

export function Header({ home }: { home: boolean }) {
  const name = <><img src={portrait} alt="" width="20" height="20" />Han Wang</>
  return (
    <header>
      {home ? <h1 className="name">{name}</h1> : <a className="name" href="/">{name}</a>}
      <nav className="header" aria-label="Links and appearance">
        <a href="/rss.xml" aria-label="RSS feed" title="RSS feed">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="3.25" cy="12.75" r="1.65"/>
            <path d="M2.5 7.5a6 6 0 0 1 6 6M2.5 2.5a11 11 0 0 1 11 11"
                  fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"/>
          </svg>
        </a>
        <button suppressHydrationWarning id="theme" type="button" aria-label="Toggle dark mode">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <path className="moon" d="M7 1.6A6.5 6.5 0 1 0 14.4 10 6 6 0 0 1 7 1.6Z"/>
            <g className="sun"><circle cx="8" cy="8" r="3.2"/><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.2 1.2M11.8 11.8 13 13M13 3l-1.2 1.2M4.2 11.8 3 13" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></g>
          </svg>
        </button>
      </nav>
    </header>
  )
}

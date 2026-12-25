export function SocialLinks() {
  return (
    <nav className="content" aria-label="Social profiles">
      <a href="https://x.com/handotdev" aria-label="Han on X">
        <svg width="12" height="12" stroke="currentColor" strokeWidth=".35" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M.9 1h4.5l3.5 4.8L13.1 1H15L9.8 7l5.4 8h-4.5L6.9 9.6 2.3 15H.5L6 8.4zm2.5 1.3 8 11.4h1.4L4.7 2.3Z" fillRule="evenodd"/>
        </svg>
      </a>
      <a href="https://www.linkedin.com/in/handotdev/" aria-label="Han on LinkedIn">
        <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="2.4" cy="2.5" r="1.65"/>
          <path d="M1 5h2.85v9.6H1zM6 5h2.7v1.3c.56-1 1.53-1.6 2.93-1.6 2.82 0 3.37 1.84 3.37 4.34v5.56h-2.86v-5c0-1.23-.14-2.42-1.65-2.42-1.6 0-1.66 1.35-1.66 2.62v4.8H6Z"/>
        </svg>
      </a>
      <a href="https://github.com/handotdev" aria-label="Han on GitHub">
        <svg className="github" width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 .4a7.85 7.85 0 0 0-2.49 15.3c.39.07.54-.17.54-.38v-1.47c-2.18.47-2.64-.93-2.64-.93-.36-.91-.88-1.15-.88-1.15-.71-.49.06-.48.06-.48.79.06 1.2.81 1.2.81.7 1.2 1.83.85 2.27.65.07-.51.28-.85.5-1.05-1.74-.2-3.58-.87-3.58-3.88 0-.85.31-1.55.81-2.1-.08-.2-.35-1 .08-2.08 0 0 .66-.21 2.16.8a7.59 7.59 0 0 1 3.94 0c1.5-1.01 2.16-.8 2.16-.8.43 1.08.16 1.88.08 2.08.5.55.81 1.25.81 2.1 0 3.02-1.85 3.68-3.6 3.87.28.25.53.73.53 1.47v2.16c0 .21.14.46.54.38A7.85 7.85 0 0 0 8 .4Z"/>
        </svg>
      </a>
    </nav>
  )
}

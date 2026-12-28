// The shared layout supplies the project's public configuration and bot filter.
const { posthog, host, site } = document.currentScript.dataset
const allowed = [site, 'https://www.han.dev', 'https://handotdev.vercel.app']

if (allowed.includes(location.origin) && !navigator.webdriver && !bot.test(navigator.userAgent)
  && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1') {
  let active = false
  let visit

  // PostHog sessions require UUIDv7. Keep the random portion of a native UUID
  // and prefix it with the visit start time. No cookie or cross-visit profile.
  function session(now, leaving) {
    const key = 'han:visit'
    try { visit = JSON.parse(sessionStorage.getItem(key)) || visit } catch {}
    if (!visit?.id || now < visit.last || now - visit.last >= 30 * 60000 || now - visit.start >= 24 * 3600000) {
      // Closing a long-idle tab must not create a new visitor.
      if (leaving) return
      const time = now.toString(16).padStart(12, '0')
      const id = time.slice(0, 8) + '-' + time.slice(8) + '-7' + crypto.randomUUID().slice(15)
      visit = { id, start: now }
    }
    visit.last = now
    try { sessionStorage.setItem(key, JSON.stringify(visit)) } catch {}
    return visit.id
  }

  function capture(event, properties = {}) {
    try {
      const now = Date.now()
      const id = session(now, event === '$pageleave')
      if (!id) return
      const payload = {
        api_key: posthog, event, distinct_id: id, timestamp: new Date(now).toISOString(),
        properties: {
          $session_id: id, $process_person_profile: false,
          $host: location.host, $pathname: location.pathname,
          $current_url: location.origin + location.pathname, $title: document.title,
          ...properties,
        },
      }
      fetch(host + '/i/v0/e/', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      }).catch(() => {})
    } catch { /* An unavailable analytics service must never interrupt navigation. */ }
  }

  function pageview() {
    if (active || document.visibilityState !== 'visible' || document.prerendering) return
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (active || document.visibilityState !== 'visible' || document.prerendering) return
      active = true
      const source = {}
      if (document.referrer) {
        const ref = new URL(document.referrer)
        source.$referrer = ref.origin
        source.$referring_domain = ref.hostname
      }
      const query = new URLSearchParams(location.search)
      for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
        const value = query.get(key)
        if (value && /^[\w. -]{1,80}$/.test(value)) source[key] = value
      }
      capture('$pageview', source)
    }))
  }

  function archiveClick(event) {
    if (!active || !event.isTrusted || (event.type === 'auxclick' && event.button !== 1)) return
    const link = event.target.closest('#writings .years a, #interviews .years a')
    if (!link || link.origin === location.origin) return
    capture('archive link clicked', {
      section: link.closest('.archive').id, title: link.textContent.trim(), destination: link.hostname,
    })
  }

  document.addEventListener('click', archiveClick)
  document.addEventListener('auxclick', archiveClick)
  document.addEventListener('visibilitychange', pageview)
  document.addEventListener('prerenderingchange', pageview)
  window.addEventListener('pageshow', pageview)
  window.addEventListener('pagehide', () => {
    if (active) capture('$pageleave')
    active = false
  })
  pageview()
}

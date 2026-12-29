const output = document.getElementById('views')
const id = output.dataset.id
const cookie = 'read='
const options = '; Path=' + location.pathname + '; SameSite=Strict; Secure'
const read = () => document.cookie.split('; ').find(c => c.startsWith(cookie))?.slice(cookie.length)
const key = 'han:views:' + id

function display(views) {
  const text = views.toLocaleString('en-US') + (views === 1 ? ' view' : ' views')
  if (output.textContent !== text) output.textContent = text
}

// A reload can have a more recent total than the static HTML.
try {
  const cached = Number(sessionStorage.getItem(key))
  if (Number.isSafeInteger(cached) && cached > Number(output.dataset.count || 0)) display(cached)
} catch { /* The static count works without storage. */ }

// A session cookie is shared by tabs, but restricted to this article. A
// receipt survives timeouts and simultaneous opens. Drop it after success.
function receipt() {
  if (!read()) document.cookie = cookie + crypto.randomUUID() + options
  return read() || 'seen'
}

async function show() {
  if (document.visibilityState !== 'visible' || document.prerendering) return
  try {
    const visit = navigator.locks ? await navigator.locks.request(id, receipt) : receipt()
    if (document.visibilityState !== 'visible') return
    const response = await fetch('/api/views/', {
      method: 'POST', credentials: 'omit', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, visit }),
      signal: AbortSignal.timeout(6500),
    })
    if (response.status !== 200) return
    const { views } = await response.json()
    if (!Number.isSafeInteger(views) || views < 1) return
    document.cookie = cookie + 'seen' + options
    display(views)
    sessionStorage.setItem(key, String(views))
  } catch { /* Reading works offline and without storage. */ }
}

let scheduled = false
function afterPaint() {
  if (scheduled || document.visibilityState !== 'visible' || document.prerendering) return
  scheduled = true
  requestAnimationFrame(() => requestAnimationFrame(() => {
    scheduled = false
    if (document.visibilityState !== 'visible') return
    document.removeEventListener('visibilitychange', afterPaint)
    document.removeEventListener('prerenderingchange', afterPaint)
    show()
  }))
}
document.addEventListener('visibilitychange', afterPaint)
document.addEventListener('prerenderingchange', afterPaint)
afterPaint()

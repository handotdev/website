import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { inline } from '../src/lib/inline.ts'
import { bot } from '../src/lib/bots.ts'

const source = readFileSync(new URL('../src/scripts/analytics.js', import.meta.url), 'utf8')
const code = inline(`const bot = ${bot}\n${source}`)
const host = 'https://us.i.posthog.com'
const site = 'https://handotdev.vercel.app'

// Exercise the shipped script against a fake DOM and network, never a real project.
function run({ origin = 'https://han.dev', navigator = {}, storage = new Map(), hidden = false } = {}) {
  const events = [], frames = []
  const window = new EventTarget()
  const document = Object.assign(new EventTarget(), {
    currentScript: { dataset: { posthog: 'phc_test', host, site } },
    referrer: 'https://example.org/private?secret=1', title: 'Han Wang',
    visibilityState: hidden ? 'hidden' : 'visible',
  })
  runInNewContext(code, {
    window, document, crypto, URL, URLSearchParams,
    navigator: { userAgent: 'Mozilla/5.0', ...navigator },
    location: new URL('/?utm_source=feed&secret=2#private', origin),
    sessionStorage: { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v) },
    requestAnimationFrame: fn => frames.push(fn),
    fetch: async (url, init) => {
      events.push({ url, init, ...JSON.parse(init.body) })
      throw new Error('Simulate an analytics blocker')
    },
  })
  const frame = () => frames.splice(0).forEach(fn => fn())
  return { events, frame, window, document }
}

test('PostHog waits for a visible paint and counts one view per page activation', () => {
  const { events, frame, window, document } = run({ hidden: true })
  frame()
  frame()
  assert.equal(events.length, 0)
  document.visibilityState = 'visible'
  document.dispatchEvent(new Event('visibilitychange'))
  window.dispatchEvent(new Event('pageshow'))
  frame()
  assert.equal(events.length, 0)
  frame()
  document.dispatchEvent(new Event('visibilitychange'))
  frame()
  frame()
  assert.equal(events.length, 1)
  const [view] = events
  assert.equal(view.url, host + '/i/v0/e/')
  assert.equal(view.init.credentials, 'omit')
  assert.equal(view.init.referrerPolicy, 'no-referrer')
  assert.equal(view.properties.$current_url, 'https://han.dev/')
  assert.equal(view.properties.$referrer, 'https://example.org')
  assert.equal(view.properties.utm_source, 'feed')
  assert.equal(view.properties.$process_person_profile, false)
  assert.doesNotMatch(view.init.body, /secret|private/)
  assert.match(view.properties.$session_id, /^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/)
  window.dispatchEvent(new Event('pagehide'))
  window.dispatchEvent(new Event('pageshow'))
  frame()
  frame()
  assert.deepEqual(events.map(e => e.event), ['$pageview', '$pageleave', '$pageview'])
})

test('no local, preview, crawler, automation, DNT or Global Privacy Control events', () => {
  for (const options of [
    { origin: 'http://localhost:4321' }, { origin: 'https://preview.vercel.app' },
    { navigator: { userAgent: 'Twitterbot' } }, { navigator: { webdriver: true } },
    { navigator: { doNotTrack: '1' } }, { navigator: { globalPrivacyControl: true } },
  ]) {
    const { frame, events } = run(options)
    frame()
    frame()
    assert.equal(events.length, 0)
  }
})

test('a visit survives navigation, expires after inactivity and tolerates blocked storage', () => {
  const view = storage => {
    const { events, frame } = run({ storage })
    frame()
    frame()
    return events[0].properties.$session_id
  }
  const storage = new Map()
  const id = view(storage)
  assert.equal(view(storage), id)
  for (const [key, value] of storage) {
    storage.set(key, JSON.stringify({ ...JSON.parse(value), last: Date.now() - 1800001 }))
  }
  assert.notEqual(view(storage), id)
  assert(view(null))
})

test('leaving a long-idle page does not create a visit', () => {
  const storage = new Map()
  const { events, frame, window } = run({ storage })
  frame()
  frame()
  for (const [key, value] of storage) {
    storage.set(key, JSON.stringify({ ...JSON.parse(value), last: Date.now() - 1800001 }))
  }
  window.dispatchEvent(new Event('pagehide'))
  assert.deepEqual(events.map(e => e.event), ['$pageview'])
})

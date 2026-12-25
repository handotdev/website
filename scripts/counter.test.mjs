import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import { bot } from '../src/lib/bots.ts'
import { countView } from '../src/lib/counter.ts'

const env = { VERCEL_ENV: 'production', REDIS_URL: 'redis://invalid' }
const origins = ['https://handotdev.vercel.app', 'https://han.dev', 'https://www.han.dev']
const id = 'weekend-project'
const visit = 'ff31f028-35ab-4151-8364-0010d47cb355'
const publication = { origins, posts: new Set([id]), bot }

function request({ headers, body = { id, visit }, raw } = {}) {
  const message = Readable.from(raw ?? [])
  if (!raw) message.body = body
  message.headers = {
    host: 'han.dev', origin: 'https://han.dev', 'content-type': 'application/json',
    'sec-fetch-site': 'same-origin', 'user-agent': 'Mozilla/5.0', ...headers,
  }
  return message
}

test('the counter accepts a new receipt and repeated visits on the same site', async () => {
  const calls = []
  const count = async (...args) => { calls.push(args); return 4 }
  const receipt = JSON.stringify({ id, visit })
  for (const origin of origins) {
    const headers = { origin, host: new URL(origin).host }
    for (const options of [{ raw: [receipt.slice(0, 6), receipt.slice(6)] }, { body: { id, visit: 'seen' } }]) {
      assert.equal(await countView(request({ headers, ...options }), publication, env, count), 4)
    }
    assert.deepEqual(calls.splice(0), [[env.REDIS_URL, id, visit], [env.REDIS_URL, id, 'seen']])
  }
})

test('preview traffic, prefetches, bots, unpublished IDs and malformed requests never reach Redis', async () => {
  let calls = 0
  const count = async () => { calls++; return 2 }
  const omit = async (options, config = env) => {
    assert.equal(await countView(request(options), publication, config, count), undefined)
  }
  await omit({}, { ...env, VERCEL_ENV: 'preview' })
  await omit({}, { VERCEL_ENV: 'production' })
  for (const headers of [
    { host: 'www.han.dev' }, { origin: 'https://example.org' },
    { host: 'preview.vercel.app', origin: 'https://preview.vercel.app' },
    { 'sec-fetch-site': 'cross-site' }, { 'content-type': 'text/plain' },
    { 'user-agent': 'Twitterbot' }, { 'user-agent': '' }, { 'content-length': '1025' },
    { purpose: 'prefetch' }, { 'sec-purpose': 'prerender' }, { 'x-moz': 'prefetch' },
  ]) await omit({ headers })
  for (const body of [{ id: 'draft', visit }, { id, visit: 'random' }, null, '{']) await omit({ body })
  await omit({ raw: [JSON.stringify({ id, visit, pad: 'a'.repeat(1024) })] })
  assert.equal(calls, 0)
})

test('storage errors and invalid totals leave the count blank', async () => {
  for (const count of [async () => { throw Error('offline') }, () => 0, () => NaN, () => 1.5]) {
    assert.equal(await countView(request(), publication, env, count), undefined)
  }
})

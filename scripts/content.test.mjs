import { test } from 'node:test'
import assert from 'node:assert/strict'
import { prose, feedBody } from '../src/lib/prose.ts'
import { snapshotViews } from './content.mjs'

test('production builds only read existing totals for local posts and close the client', async () => {
  const entries = [{ id: 'essay' }, { id: 'new' }, { id: 'bad' }, { id: 'remote', external: 'https://example.org/' }]
  const reads = []
  const env = { VERCEL_ENV: 'production', REDIS_URL: 'redis://test' }
  const client = {
    on() {},
    async connect() { this.isOpen = true },
    async get(key) {
      reads.push(key)
      if (key === 'views:{bad}') throw Error('unavailable')
      return key === 'views:{essay}' ? '1234' : null
    },
    destroy() { this.isOpen = false },
  }
  await snapshotViews(entries, { ...env, VERCEL_ENV: 'preview' }, () => client)
  assert.deepEqual(reads, [])
  await snapshotViews(entries, env, () => client)
  assert.deepEqual(reads, ['views:{essay}', 'views:{new}', 'views:{bad}'])
  assert.deepEqual(entries.map(entry => entry.views), [1234, undefined, undefined, undefined])
  assert.equal(client.isOpen, false)
})

test('225 visible words a minute, rounded up', () => {
  const html = '<p>' + 'it’s '.repeat(225) + '</p>'
  const extra = 'hidden '.repeat(450)
  assert.equal(prose('').minutes, 1)
  assert.equal(prose(html + '<pre><code>' + extra + '</code></pre><script>' + extra +
    '</script><span hidden>' + extra + '</span>').minutes, 1)
  assert.equal(prose(html + '<aside>A</aside>').minutes, 2)
  assert.equal(prose(html.repeat(2)).minutes, 2)
  assert.equal(prose(html.repeat(2) + '<h2>Next</h2>').minutes, 3)
})

test('feed retains visible content, safe absolute links and video alternatives', () => {
  const html = '<aside>Read <a href="/post/" onclick="alert()">here</a>.</aside>' +
    '<button>Toggle</button><script>alert()</script><demo-box><p>Fallback</p></demo-box>' +
    '<video controls><a href="./a.mp4">Watch</a></video>'
  const feed = feedBody(html, new URL('https://example.org/posts/test/'))
  assert.equal(feed, '<aside>Read <a href="https://example.org/post/">here</a>.</aside>' +
    '<p>Fallback</p><a href="https://example.org/posts/test/a.mp4">Watch</a>')
})

test('a long prompt stays out of reading time and links from the feed', () => {
  const page = new URL('https://example.org/posts/test/')
  const html = '<p>My essay.</p><figure class="prompt" id="review"><figcaption>Prompt</figcaption>' +
    '<p>Read this.</p><details><summary>Show more</summary><p>' + 'example '.repeat(500) + '</p></details></figure>'
  assert.deepEqual(prose(html), { summary: 'My essay.', minutes: 1 })
  assert.equal(feedBody(html, page), '<p>My essay.</p><p><a href="' + page.href + '#review">Copy the prompt</a></p>')
})

import { readFileSync } from 'node:fs'
import { load } from 'cheerio'

// Test our own pages, never a publisher reached via an archive link.
const rss = load(readFileSync('.vercel/output/static/rss.xml'), { xml: true })
export const site = new URL(rss('channel > link').text())
const local = rss('item').toArray().map(item => ({
  url: new URL(rss(item).find('link').text()),
  size: rss(item).find('description').text().length,
})).filter(({ url }) => url.origin === site.origin && url.pathname.startsWith('/posts/'))
  .sort((a, b) => a.size - b.size)

export const pages = [...new Set(['/', local[0]?.url.pathname, local.at(-1)?.url.pathname].filter(Boolean))]

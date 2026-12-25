import { site } from '../../src/data/site'
import { publishedWritings } from '../../src/lib/posts'
import { feedBody } from '../../src/lib/prose'

export const prerender = true

function escape(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function GET() {
  const items = publishedWritings().map(entry => {
    const url = new URL(entry.href, site)
    const text = entry.external ? escape(entry.description ?? entry.title) : feedBody(entry.html!, url)
    return `<item>
      <title>${escape(entry.title)}</title>
      <link>${escape(url.href)}</link>
      <guid isPermaLink="false">han-wang:posts:${entry.id}</guid>
      <pubDate>${new Date(entry.published).toUTCString()}</pubDate>
      <dc:creator>${escape(entry.author)}</dc:creator>
      <description>${escape(text)}</description>
    </item>`
  })
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Han Wang</title>
    <link>${site}/</link>
    <description>Writing about building products and companies.</description>
    <language>en-us</language>
    <atom:link href="${new URL('/rss.xml', site)}" rel="self" type="application/rss+xml"/>
    ${items.join('\n')}
  </channel>
</rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}

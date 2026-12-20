import { getContainerRenderer } from '@astrojs/mdx/container-renderer'
import { loadRenderers } from 'astro:container'
import type { APIRoute } from 'astro'
import { render } from 'astro:content'
import { experimental_AstroContainer as Container } from 'astro/container'
import { hrefFor, publishedWritings } from '../lib/posts'
import { feedBody } from '../lib/prose'

function escape(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export const GET: APIRoute = async ({ site }) => {
  const container = await Container.create({ renderers: await loadRenderers([getContainerRenderer()]) })
  const items = await Promise.all((await publishedWritings()).map(async entry => {
    const { id, data } = entry
    const url = new URL(hrefFor(entry), site)
    let text = escape(data.description ?? data.title)
    if (!data.external) {
      const { Content } = await render(entry)
      text = feedBody(await container.renderToString(Content), url)
    }
    return `<item>
      <title>${escape(data.title)}</title>
      <link>${escape(url.href)}</link>
      <guid isPermaLink="false">han-wang:posts:${id}</guid>
      <pubDate>${new Date(data.published).toUTCString()}</pubDate>
      <dc:creator>${escape(data.author)}</dc:creator>
      <description>${escape(text)}</description>
    </item>`
  }))
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Han Wang</title>
    <link>${site}</link>
    <description>Writing about building products and companies.</description>
    <language>en-us</language>
    <atom:link href="${new URL('/rss.xml', site)}" rel="self" type="application/rss+xml"/>
    ${items.join('\n')}
  </channel>
</rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}

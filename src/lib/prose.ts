import { load } from 'cheerio'

function readable(html: string) {
  const $ = load(html, null, false)
  $('script,style,template,[hidden],[aria-hidden=true],button,audio,svg').remove()
  return $
}

export function prose(html: string) {
  const $ = readable(html)
  $('figure.prompt').remove()
  const summary = $('p').first().text().trim()
  $('pre, code, video').replaceWith(' ')
  $('p,li,h1,h2,h3,h4,h5,h6,aside,figure,blockquote,td,br').after(' ')
  const words = $.root().text().match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu)?.length ?? 0
  return { summary, minutes: Math.max(1, Math.ceil(words / 225)) }
}

// Preserve readable, linked HTML and component fallbacks without embedding
// controls, styles, scripts, framework instructions or relative URLs.
export function feedBody(html: string, page: URL) {
  const $ = readable(html)
  // Keep a long, collapsible prompt from taking over the whole feed entry.
  $('figure.prompt').each((_, el) => {
    const link = $('<a>').attr('href', '#' + el.attribs.id).text('Copy the prompt')
    $(el).replaceWith($('<p>').append(link))
  })
  $('video').each((_, el) => { $(el).replaceWith($(el).find('a').first()) })
  const tags = new Set('p a em i b strong ol ul li hr br blockquote code pre h1 h2 h3 h4 h5 h6 img figure figcaption sup sub aside table thead tbody th tr td'.split(' '))
  for (const el of $('*').toArray().reverse()) {
    if (!("attribs" in el)) continue
    const item = $(el)
    if (!tags.has(el.name)) {
      item.replaceWith(item.contents())
      continue
    }
    for (const name of Object.keys(el.attribs)) {
      if (el.name === 'img' && ['width', 'height', 'alt'].includes(name)) continue
      if (name === 'href' && el.name === 'a' || name === 'src' && el.name === 'img') {
        const url = new URL(el.attribs[name], page)
        if (['http:', 'https:', 'mailto:'].includes(url.protocol)) {
          item.attr(name, url.href)
          continue
        }
      }
      item.removeAttr(name)
    }
  }
  return $.html()
}

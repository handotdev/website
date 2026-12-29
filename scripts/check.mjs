import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { strict as assert } from 'node:assert'
import { load } from 'cheerio'
import sharp from 'sharp'

const output = resolve('.vercel/output')
const root = join(output, 'static')
const files = readdirSync(root, { recursive: true }).filter(f => f.endsWith('.html'))
const routes = JSON.parse(readFileSync(join(output, 'config.json'))).routes
const counter = join(output, 'functions/api/views.func')
assert.equal(JSON.parse(readFileSync(join(counter, '.vc-config.json'))).runtime, 'nodejs24.x')
assert.equal(typeof (await import(join(counter, 'index.mjs'))).default, 'function')
assert(routes.some(r => r.status === 404 && r.dest === '/404.html'), 'Missing 404 fallback')
assert(routes.some(r => r.src === '^/api/views/$' && r.dest === '/api/views'), 'Missing counter')
assert(!routes.some(r => r.dest === '/api/views' && r.src === '^/.*$'), 'Dynamic fallback')

function fileFor(path) {
  return join(root, decodeURIComponent(path), path.endsWith('/') ? 'index.html' : '')
}
const home = load(readFileSync(fileFor('/')))
const analytics = home('script[data-posthog]')
assert(analytics.length <= 1, 'Only one PostHog collector per page')
if (process.env.VERCEL_ENV !== 'production') {
  assert.equal(analytics.length, 0, 'No analytics in local or preview builds')
} else if (process.env.PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.PUBLIC_POSTHOG_HOST) {
  assert.equal(analytics.length, 1, 'Check the PostHog project token and ingestion host')
}
for (const [path, size] of [['/favicon.png', 64], ['/apple-touch-icon.png', 180]]) {
  const { data, info } = await sharp(fileFor(path)).raw().toBuffer({ resolveWithObject: true })
  assert.deepEqual([info.width, info.height, info.channels], [size, size, 4])
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const radius = Math.hypot(x + .5 - size / 2, y + .5 - size / 2)
      const alpha = data[(y * size + x) * 4 + 3]
      if (radius > size / 2 + 1) assert.equal(alpha, 0, 'Opaque favicon corner')
      if (radius < size / 2 - 1) assert.equal(alpha, 255, 'Transparent favicon interior')
    }
  }
}
const portrait = home('header .name img').attr('src')
assert(portrait?.startsWith('data:image/webp;base64,'), 'Missing inline portrait')
const controls = home('header nav').html()
assert.equal(home('header nav > *').length, 2, 'Only RSS and the theme toggle belong in the header')
assert.equal(home('header nav a[href="/rss.xml"][aria-label="RSS feed"] svg').length, 1)
assert.equal(home('header nav button#theme').length, 1)
assert.equal(home('main nav[aria-label="Social profiles"] a').length, 3)
const links = home('#writings .years a').map((_, a) => home(a).attr('href')).get()
const appearances = home('#writings + #interviews .years a').map((_, a) => home(a).attr('href')).get()
assert(appearances.length, 'Missing interviews below writings')
assert.equal(new Set(appearances).size, appearances.length, 'Duplicate interview or talk')
assert.equal(home('a[href="/interviews/"]').length, 0)
assert(routes.some(r => r.src === '^/interviews/$' && r.headers?.Location === '/#interviews'),
  'Keep the former interviews address pointing to its homepage section')
const rss = load(readFileSync(fileFor('/rss.xml')), { xml: true })
const items = rss('item')
const site = rss('channel > link').text()
assert.equal(site, 'https://han.dev/', 'RSS must point to the public site')
assert.equal(rss('channel > [rel="self"]').attr('href'), new URL('/rss.xml', site).href)
const posts = JSON.parse(readFileSync('src/generated/posts.json')).filter(post => !post.external)
const cards = new Map(posts.filter(post => post.preview).map(post => [post.href, post.preview]))
for (const path of ['/og.png', ...new Set([...cards.values()].map(p => '/media/' + p.art + '-og.png'))]) {
  const preview = sharp(fileFor(path))
  const image = await preview.metadata()
  assert.deepEqual([image.format, image.width, image.height, image.hasAlpha], ['png', 1200, 630, false])
  const { info: art } = await preview.trim({ threshold: 1 }).raw().toBuffer({ resolveWithObject: true })
  assert(art.width < image.height, 'Keep the drawing inside a square thumbnail')
  assert.equal(art.width - 2 * art.trimOffsetLeft, image.width, 'Center ' + path + ' horizontally')
  assert.equal(art.height - 2 * art.trimOffsetTop, image.height, 'Center ' + path + ' vertically')
}
assert.equal(items.length, links.length)
assert.deepEqual(items.map((_, node) => rss(node).find('link').text()).get(),
  links.map(link => new URL(link, site).href))
assert.deepEqual(items.map((_, node) => rss(node).find('title').text()).get(),
  home('#writings .years a').map((_, a) => home(a).text()).get())
assert.deepEqual(items.map((_, node) => new Date(rss(node).find('pubDate').text()).toISOString().slice(0, 10)).get(),
  home('#writings time').map((_, el) => home(el).attr('datetime')).get())
assert.equal(new Set(items.map((_, el) => rss(el).find('guid').text()).get()).size, links.length)
const external = links.filter(link => !link.startsWith('/posts/'))
const originals = new Set(external)
assert.equal(files.filter(f => f.startsWith('posts/')).length, links.length - external.length)
for (const file of files) {
  const html = readFileSync(join(root, file))
  const $ = load(html)
  assert.equal($('script#__bless, [href^="/_bless/"]').length, 0, 'Unexpected hydration asset')
  assert.equal($('meta[name="generator"]').attr('content'), 'Vessel')
  const collector = $('script[data-posthog]')
  assert.equal(collector.length, file === '404.html' ? 0 : analytics.length)
  if (collector.length) {
    assert.equal(collector.attr('data-site'), new URL(site).origin)
    assert.equal(collector.attr('data-posthog'), analytics.attr('data-posthog'))
    assert.equal(collector.attr('data-host'), analytics.attr('data-host'))
    assert.equal(collector.attr('src'), undefined)
  }
  const page = '/' + file.replace(/index\.html$/, '')
  const custom = cards.get(page)
  const card = new URL(custom ? '/media/' + custom.art + '-og.png' : '/og.png', site)
  assert.equal($('meta[property="og:image"]').length, 1)
  assert.equal($('meta[property="og:image"]').attr('content'), card.href)
  assert.equal($('meta[property="og:image:type"]').attr('content'), 'image/png')
  assert.equal($('meta[property="og:image:width"]').attr('content'), '1200')
  assert.equal($('meta[property="og:image:height"]').attr('content'), '630')
  const alt = $('meta[property="og:image:alt"]').attr('content')
  assert(alt?.trim(), 'Missing preview description in ' + file)
  if (custom) assert.equal(alt, custom.alt)
  assert.equal($('meta[name="twitter:card"]').attr('content'), 'summary_large_image')
  assert.equal($('meta[name="twitter:image"]').attr('content'), card.href)
  assert.equal($('meta[name="twitter:image:alt"]').attr('content'), alt)
  assert.equal($('link[rel="icon"]').length, 1)
  assert.equal($('link[rel="icon"]:not([media])').attr('href'), '/favicon.png')
  assert.equal($('link[rel="apple-touch-icon"]').attr('href'), '/apple-touch-icon.png')
  assert.equal($('header .name img').attr('src'), portrait, 'Inconsistent portrait in ' + file)
  assert.equal($('header nav').html(), controls, 'Inconsistent header controls in ' + file)
  assert.equal($('header .name').text(), home('header .name').text())
  const url = new URL(page, site)
  const canonical = $('head link[rel="canonical"]')
  assert.equal(canonical.length, 1, 'Expected one canonical URL in ' + file)
  assert.equal(canonical.attr('href'), url.href, 'Incorrect canonical URL in ' + file)
  assert.equal($('meta[property="og:url"]').attr('content'), url.href)
  for (const anchor of $('a[href],link[rel="alternate"]')) {
    const target = new URL($(anchor).attr('href'), url)
    if (target.origin !== url.origin) continue
    const targetHtml = readFileSync(fileFor(target.pathname))
    if (target.hash) {
      const dest = load(targetHtml)
      assert(dest('[id]').toArray().some(el => dest(el).attr('id') === decodeURIComponent(target.hash.slice(1))),
        'Missing fragment ' + target)
    }
  }
  for (const el of $('img,video')) {
    const src = $(el).attr('src')
    assert($(el).attr('width') && $(el).attr('height'), 'Reserve dimensions in ' + file)
    if (src && !src.startsWith('data:')) {
      assert(src.startsWith('/'), 'Use local images and video')
      readFileSync(fileFor(src))
    }
  }
  if (page.startsWith('/posts/')) {
    originals.add(url.href)
    assert($('.prose').text().trim(), 'Empty article in ' + file)
    assert($('time[datetime]').length && $('.meta').text().includes('min read'))
    const { id, views } = posts.find(post => post.href === page)
    assert.equal($('#views').attr('data-id'), id)
    if (views !== undefined) {
      assert.equal(process.env.VERCEL_ENV, 'production')
      assert(Number.isSafeInteger(views) && views > 0)
      assert.equal($('#views').attr('data-count'), String(views))
      assert.equal($('#views').text(), views.toLocaleString('en-US') + (views === 1 ? ' view' : ' views'))
    } else {
      assert.equal($('#views').text(), '')
    }
    assert.equal($('h1').text(), items.eq(links.indexOf(page)).find('title').text())
  } else {
    assert.equal($('#views').length, 0)
  }

  // Count each external file, plus inline JS as one compressed stream.
  let inline = ''
  const sources = new Set()
  for (const script of $('script:not([type="application/ld+json"]),link[rel=modulepreload],link[as=script]')) {
    const src = $(script).attr('src') || $(script).attr('href')
    if (src) sources.add(src)
    else inline += $(script).text() + '\n'
  }
  assert.equal($('link[rel=stylesheet]').length, 0, 'Render-blocking CSS in ' + file)
  if (!page.startsWith('/posts/')) {
    assert.equal($('script:not([data-posthog])').length, page === '/' ? 2 : 1, 'Unexpected global script')
  }
  let js = gzipSync(inline).length
  for (const src of sources) {
    assert(src.startsWith('/media/'), 'Unexpected external script ' + src)
    js += gzipSync(readFileSync(fileFor(src))).length
  }
  console.log(page, gzipSync(html).length, 'B HTML including', js, 'B JS (gzip)')
  assert(js <= 5 * 1024, 'Initial JS exceeds 5 KiB in ' + page)
}
assert.equal(originals.size, links.length, 'A writing appears more than once under the same original URL')

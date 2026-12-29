import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync, writeFileSync, readdirSync } from 'node:fs'
import { load } from 'cheerio'

const slug = 'weekend-publishing-check'
const file = 'src/content/posts/' + slug + '.mdx'
const component = 'src/components/WeekendCheck.tsx'
const stylesheet = 'src/components/WeekendCheck.css'
const path = '/posts/' + slug + '/'
const root = '.vercel/output/static'
const html = name => load(readFileSync(root + name + 'index.html'))
const feedItem = () => {
  const rss = load(readFileSync(root + '/rss.xml'), { xml: true })
  return rss('item').filter((_, el) => rss(el).find('guid').text() === 'han-wang:posts:' + slug)
}
const redirect = () => JSON.parse(readFileSync('.vercel/output/config.json')).routes
  .find(r => r.src === '^' + path + '$')
const build = () => execFileSync('npm', ['run', 'build'], { stdio: ['ignore', 'pipe', 'inherit'] })
const fixture = `---
title: "A weekend project"
published: "2026-12-19"
draft: false
---

import Aside from '../../components/Aside'

The whole thing started with a weekend.

<Aside>We gave ourselves two days to try it.</Aside>
`
const unique = 'weekend-check-toggle'
const behavior = `
  // ${'never count this as prose '.repeat(100)}
  const button = document.getElementById('${unique}')
  const note = button.previousElementSibling
  button.hidden = false
  button.onclick = () => {
    note.hidden = !note.hidden
    button.setAttribute('aria-expanded', String(!note.hidden))
  }
`
const widget = `import './WeekendCheck.css'
export default function Demo() {
  return <section>
    <p>Weekend fallback for readers.</p>
    <button hidden type="button" aria-expanded="true" id="${unique}">Toggle</button>
    <script dangerouslySetInnerHTML={{ __html: ${JSON.stringify(behavior)} }} />
  </section>
}
`
const media = () => existsSync(root + '/media') ? readdirSync(root + '/media').sort() : []
function verify(minutes, interactive) {
  const $ = html(path)
  assert.equal($('aside').text(), 'We gave ourselves two days to try it.')
  assert.equal($('time').attr('datetime'), '2026-12-19')
  assert.equal($('.meta > span').first().text(), 'By Han Wang')
  assert($('.meta').text().includes(minutes + ' min read'))
  const home = html('/')
  assert.equal(home(`#writings a[href="${path}"]`).text(), 'A weekend project')
  const item = feedItem()
  assert.equal(item.length, 1)
  assert.equal(item.find('title').text(), 'A weekend project')
  assert.equal(new URL(item.find('link').text()).pathname, path)
  assert(item.find('description').text().includes('two days to try it'))
  assert.equal(item.find('description').text().includes('Weekend fallback'), interactive)
  assert(!item.find('description').text().includes('aria-expanded'))
  assert(!item.find('description').text().includes(unique))
  assert.equal($('head style').text().includes(unique), interactive)
  if (interactive) {
    const image = $('.prose img')
    assert.match(image.attr('src'), /^\/media\/.+\.webp$/)
    assert.match(image.attr('srcset'), /360w/)
    const video = $('.prose video')
    assert.match(video.attr('src'), /^\/media\/.+\.mp4$/)
    assert.match(video.attr('poster'), /^\/media\/.+\.webp$/)
    assert.equal(video.attr('preload'), 'none')
    assert(existsSync(root + video.attr('poster')))
  }
  assert.equal($('script:not([data-posthog])').length > 2, interactive)
  assert.equal(home('script:not([data-posthog])').length, 2)
  for (const page of ['/', ...home('#writings a[href^="/posts/"]').map((_, el) => home(el).attr('href')).get()]) {
    if (page !== path) assert(!html(page).html().includes(unique))
  }
}

assert(![file, component, stylesheet].some(existsSync), 'Refusing to overwrite an existing file')
try {
  writeFileSync(file, fixture)
  build()
  verify(1, false)
  const initialMedia = media()
  console.log('Static custom component, archive, reading time and RSS passed.')
  if (process.env.CHECK_BROWSER) {
    execFileSync(process.execPath, ['scripts/browser.mjs'], {
      env: { ...process.env, ORIGIN: process.env.CHECK_BROWSER }, stdio: 'inherit',
    })
  }
  writeFileSync(component, widget)
  writeFileSync(stylesheet, `#${unique} { color: var(--ink) }`)
  // Exactly 225 visible words before the widget. Its four fallback words
  // change the reading time, but its source and the code sample must not.
  const dynamic = fixture.replace('The whole', `import Demo from '../../components/WeekendCheck'
import Figure from '../../components/Figure'
import Film from '../../components/Film'
import Prompt from '../../components/Prompt'
import image from '../../assets/articles/figstack.webp'
import video from '../../assets/articles/doc-writer.mp4'
import poster from '../../assets/articles/doc-writer.webp'

The whole`) + '\n' + 'word '.repeat(210) + '\n\n<Demo />\n\n```js\n' + 'example '.repeat(300) +
    '\n```\n\n<Figure src={image} alt="Figstack" />\n\n<Film src={video} poster={poster} label="Doc Writer" />\n' +
    '\n<Prompt text="First prompt." />\n\n<Prompt id="second" text={"Second prompt.\\n\\nNext paragraph."} />\n'
  writeFileSync(file, dynamic)
  build()
  verify(2, true)
  if (process.env.CHECK_BROWSER) {
    const { chromium } = await import('playwright')
    const browser = await chromium.launch()
    try {
      const p = await browser.newPage()
      await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard',
        { value: { async writeText(text) { window.copied = text } } }))
      await p.goto(new URL(path, process.env.CHECK_BROWSER).href)
      assert.equal(await p.locator('.prompt-toggle:visible').count(), 0)
      assert.equal(await p.locator('#prompt .prompt-body').evaluate(el => getComputedStyle(el).maskImage), 'none')
      await p.locator('#second figcaption button').click()
      assert.equal(await p.evaluate(() => window.copied), 'Second prompt.\n\nNext paragraph.')
      assert.equal(await p.locator('#prompt [role=status]').textContent(), '')
      await p.locator('#prompt figcaption button').click()
      assert.equal(await p.evaluate(() => window.copied), 'First prompt.')
      const button = p.locator('#' + unique)
      await button.click({timeout:4000})
      assert.equal(await button.getAttribute('aria-expanded'), 'false')
      assert(!await p.getByText('Weekend fallback for readers.').isVisible())
      const plain = await browser.newPage({ javaScriptEnabled: false })
      await plain.goto(new URL(path, process.env.CHECK_BROWSER).href)
      assert(await plain.getByText('Weekend fallback for readers.').isVisible())
      assert(!await plain.locator('#' + unique).isVisible())
    } finally { await browser.close() }
  }
  console.log('Interactive component, readable fallback and page isolation passed.')
  const source = 'https://example.org/weekend-project/'
  // A retired component can disappear without breaking a source link or draft.
  const linked = dynamic.replace('WeekendCheck', 'RetiredWeekendCheck')
    .replace('draft: false', `draft: false\nsource: "${source}"\ndescription: "A short experiment."`)
  writeFileSync(file, linked)
  build()
  assert(!existsSync(root + path + 'index.html'))
  assert.equal(html('/')(`#writings a[href="${source}"]`).text(), 'A weekend project')
  assert.equal(feedItem().find('link').text(), source)
  assert.equal(feedItem().find('description').text(), 'A short experiment.')
  assert.equal(redirect()?.status, 301)
  assert.equal(redirect()?.headers.Location, source)
  assert.deepEqual(media(), initialMedia, 'External media was published')
  for (const f of readdirSync(root, { recursive: true }).filter(f => /\.(html|xml|js)$/.test(f))) {
    assert(!readFileSync(root + '/' + f, 'utf8').includes(unique), 'Bundled external component in ' + f)
  }
  console.log('Direct archive link, stable feed ID and old permalink redirect passed.')
  writeFileSync(file, linked.replace('draft: false', 'draft: true'))
  build()
  assert.equal(redirect(), undefined)
  assert.equal(feedItem().length, 0)
  assert.deepEqual(media(), initialMedia, 'Draft media was published')
  assert(!existsSync(root + path))
  for (const f of readdirSync(root, { recursive: true }).filter(f => /\.(html|xml|js|css)$/.test(f))) {
    const bytes = readFileSync(root + '/' + f, 'utf8')
    assert(![slug, unique, 'A weekend project', 'Weekend fallback for readers.'].some(s => bytes.includes(s)), 'Leaked draft in ' + f)
  }
  console.log('Draft removed from public output.')
} finally {
  if (existsSync(file)) unlinkSync(file)
  if (existsSync(component)) unlinkSync(component)
  if (existsSync(stylesheet)) unlinkSync(stylesheet)
  build()
}

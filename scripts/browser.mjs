import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from 'cheerio'
import { chromium } from 'playwright'
import { pages } from './test-pages.mjs'

const origin = process.env.ORIGIN || 'http://127.0.0.1:4186'
const browser = await chromium.launch()
const [home, short, long = short] = pages
const fastSoftware = '/posts/the-coming-renaissance-of-fast-software/'
const open = (p, path) => p.goto(new URL(path, origin).href, {waitUntil: 'load'})
const waitForViews = (page, text) => page.waitForFunction(
  expected => document.getElementById('views').textContent === expected, text, {timeout: 3000})

try {
  for (const width of [320, 390, 768, 1440]) {
    for (const mode of ['light', 'dark']) {
      const page = await browser.newPage({ viewport:{width, height: 844}, colorScheme: mode })
      const errors = []
      let homeHeader
      page.on('pageerror', e => errors.push(e))
      await page.route('**/api/views/', r => r.fulfill({json:{views:1284}}))
      for (const path of pages) {
        await open(page, path)
        if (path.startsWith('/posts')) {
          await waitForViews(page, '1,284 views')
          assert.equal(await page.locator('article .meta').evaluate(el =>
            Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))), width < 441 ? 2 : 1)
          const aligned = await page.locator('#views').evaluate(views => {
            const text = document.createRange()
            text.selectNodeContents(views)
            const count = text.getBoundingClientRect()
            const row = views.previousElementSibling.getBoundingClientRect()
            const edge = views.parentElement.getBoundingClientRect().right
            return Math.abs(count.right - edge) < 1 && count.left > row.right &&
              count.top >= row.top - 1 && count.bottom <= row.bottom + 1
          })
          assert(aligned, 'View count must align to the right of the reading time')
        }
        if (path === fastSoftware) {
          const prompt = page.locator('#prompt')
          const label = prompt.locator('.prompt-toggle')
          assert.equal(await label.textContent(), 'Prompt')
          const body = prompt.locator('.prompt-body')
          const faded = () => body.evaluate(el => el.scrollHeight > el.clientHeight &&
            getComputedStyle(el).maskImage.includes('gradient'))
          assert(await faded())
          const fontSize = el => el.evaluate(node => parseFloat(getComputedStyle(node).fontSize))
          assert(await fontSize(label) < await fontSize(body))
          const copy = await prompt.getByRole('button', {name: 'Copy prompt'}).boundingBox()
          assert(copy.width >= 44 && copy.height >= 44)
          await body.locator('p').first().click()
          assert(await body.evaluate(el => el.scrollHeight === el.clientHeight && getComputedStyle(el).maskImage === 'none'))
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
          await label.click()
          assert(await faded())
          await page.evaluate(() => window.scrollTo(0, 0))
        }
        assert.equal(await page.locator('html').getAttribute('data-theme'), mode)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
        // Include the hanging portrait and the full icon targets outside the header box.
        const headerBox = await page.locator('header').boundingBox()
        const header = await page.screenshot({ clip: { x: 0, y: 0, width, height: headerBox.y + headerBox.height + 12 } })
        if (path === home) homeHeader = header
        else assert(header.equals(homeHeader), 'Header differs on ' + path + ' at ' + width + 'px in ' + mode)
        const metrics = await page.evaluate(() => {
          const styles = getComputedStyle(document.documentElement)
          const px = token => parseFloat(styles.getPropertyValue(token))
          const name = document.querySelector('.name')
          const portrait = name.querySelector('img')
          const left = el => el.getBoundingClientRect().left
          const title = document.querySelector('main h2, main h1')
          const links = [...document.querySelectorAll('.years a')]
          return {
            name: left(name) - left(title),
            portrait: left(portrait) - left(title),
            portraitSize: [portrait.width, portrait.height],
            inset: px('--portrait-size') + px('--portrait-gap'),
            yearColumn: px('--year-column'),
            mediumWeight: Number(styles.getPropertyValue('--weight-medium')),
            offsets: links.map(link => left(link) - left(title)),
          }
        })
        assert.equal(metrics.name, 0)
        assert.equal(metrics.portrait, width <= 540 ? 0 : -metrics.inset)
        assert.deepEqual(metrics.portraitSize, [20, 20])
        for (const offset of metrics.offsets) assert.equal(offset, metrics.yearColumn)
        if (path === home) {
          const company = page.locator('main p').getByRole('link', { name: 'Mintlify', exact: true })
          assert.equal(await company.getAttribute('href'), 'https://www.mintlify.com/')
          const emphasis = await company.locator('strong').evaluate(el => getComputedStyle(el).fontWeight)
          assert.equal(emphasis, await page.locator('main h2').first().evaluate(el => getComputedStyle(el).fontWeight))
          const beliefs = page.locator('#beliefs li')
          assert(await beliefs.count() > 0)
          const markers = beliefs.locator('> svg[aria-hidden="true"]')
          assert.equal(await markers.count(), await beliefs.count())
          const aligned = await markers.evaluateAll(marks => marks.every(mark => {
            const item = mark.parentElement
            const box = mark.getBoundingClientRect()
            const firstLine = item.getBoundingClientRect().top + parseFloat(getComputedStyle(item).lineHeight) / 2
            return mark.querySelectorAll('circle').length === 4 &&
              box.left === item.parentElement.getBoundingClientRect().left &&
              Math.abs(box.top + box.height / 2 - firstLine) < 0.1
          }))
          assert(aligned, 'The four dots must align with the first line of each belief')
          for (const [lead, detail] of await beliefs.evaluateAll(items => items.map(item => [
            getComputedStyle(item.querySelector('strong')).fontWeight, getComputedStyle(item).fontWeight,
          ]))) {
            assert.equal(Number(lead), metrics.mediumWeight)
            assert(Number(detail) < Number(lead) && Number(lead) < Number(emphasis))
            assert.equal(detail, '400')
          }
          const schlep = beliefs.getByRole('link', { name: 'schlep', exact: true })
          assert.equal(await schlep.getAttribute('href'), 'https://paulgraham.com/schlep.html')
          assert.equal(await schlep.evaluate(el => getComputedStyle(el).textDecorationLine), 'underline')
          const entries = await page.locator('.years').evaluateAll(lists => lists.flatMap(list => {
            const items = [...list.querySelectorAll('li')]
            return items.map((item, index) => {
              const title = getComputedStyle(item.querySelector('a'))
              const gap = index ? item.getBoundingClientRect().top - items[index-1].getBoundingClientRect().bottom : null
              return { gap, color: title.color, weight: Number(title.fontWeight) }
            })
          }))
          for (const entry of entries) {
            if (entry.gap !== null) assert.equal(entry.gap, 12, 'Archive spacing changed at a year boundary')
            assert.equal(entry.color, mode === 'light' ? 'rgb(8, 8, 8)' : 'rgb(255, 255, 255)')
            assert.equal(entry.weight, 450)
          }
          const headingGaps = await page.locator('main > section > h2').evaluateAll(headings =>
            headings.map(h => h.nextElementSibling.getBoundingClientRect().top - h.getBoundingClientRect().bottom))
          assert.deepEqual(headingGaps, [27, 27, 27, 27])
          const gaps = await page.evaluate(() => {
            const rect = selector => document.querySelector(selector).getBoundingClientRect()
            const profiles = rect('main nav')
            return [
              profiles.top - rect('main p').bottom,
              rect('#beliefs').top - profiles.bottom,
              rect('#interviews').top - rect('#writings').bottom,
              rect('#bay').top - rect('#interviews').bottom,
            ]
          })
          assert.deepEqual(gaps, [16, 32, 48, 64])
          const bay = await page.locator('#bay').boundingBox()
          assert.equal(bay.x + bay.width / 2, width / 2)
          if (width === 1440) {
            const icons = page.locator('nav > :is(a, button)')
            const color = icon => icon.evaluate(el => getComputedStyle(el.querySelector('svg')).color)
            const quiet = await color(page.locator('#theme'))
            const ink = await page.locator('body').evaluate(el => getComputedStyle(el).color)
            assert.notEqual(quiet, ink)
            for (const icon of await icons.all()) {
              assert.equal(await color(icon), quiet)
              await icon.hover()
              assert.equal(await color(icon), ink)
            }
            await page.mouse.move(0, 0)
          }
        }
      }
      assert.deepEqual(errors, [])
      await page.close()
    }
    console.log('Dimensions, theme and metadata passed at',width)
  }

  if (short) {
    const page = await browser.newPage({ viewport:{ width: 320, height: 640 } })
    const counter = page.locator('#views')
    const first = page.locator('.prose p').first()
    let expected, before
    // Keep the HTML count on failure, refresh it, then reload with the newer total.
    for (const status of [503, 200, 503]) {
      const blocked = Promise.withResolvers()
      await page.route('**/api/views/', async route => {
        const views = await blocked.promise
        await route.fulfill({status, json: {views}})
      }, {times: 1})
      const request = page.waitForRequest('**/api/views/', {timeout: 3000})
      const response = expected === undefined ? await open(page, short) : await page.reload()
      expected ??= load(await response.text())('#views').text()
      await request
      assert(await first.isVisible())
      before ??= await first.boundingBox()
      assert.deepEqual(await first.boundingBox(), before)
      assert.equal(await counter.textContent(), expected)

      const views = Number(expected.replace(/\D/g, '')) + 1
      const reply = page.waitForResponse('**/api/views/')
      blocked.resolve(views)
      await (await reply).finished()
      if (status === 200) {
        expected = views === 1 ? '1 view' : views.toLocaleString('en-US') + ' views'
        await waitForViews(page, expected)
      }
      assert.equal(await counter.textContent(), expected)
      assert.deepEqual(await first.boundingBox(), before)
    }
    console.log('Delayed view counts, failed refreshes and reloads kept the article in place.')
    await page.close()
  }
  {
    const page = await browser.newPage({colorScheme:'dark'})
    await page.route('**/api/views/',r=>r.fulfill({status:204}))
    await open(page,home)
    for (const label of ['RSS feed','Toggle dark mode','Mintlify','Han on X','Han on LinkedIn','Han on GitHub','schlep']) {
      await page.keyboard.press('Tab')
      assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label') || document.activeElement.textContent),label)
      assert.notEqual(await page.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle),'none')
      if (label === 'Toggle dark mode') await page.keyboard.press('Enter')
    }
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light')
    if (short) await page.locator('a[href="'+short+'"]').click()
    await page.reload()
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light')
    if (short) {
      await page.locator('a.back').click()
      assert(page.url().endsWith('/#writings'))
      await page.goBack()
      await page.locator('.name').click()
      assert.equal(page.url(),new URL('/',origin).href)
    }
    await page.close()
  }
  {
    const page = await browser.newPage({javaScriptEnabled:false,colorScheme:'dark',viewport:{width:320,height:680}})
    for(const path of pages) {
      await open(page,path)
      assert(await page.locator('main').isVisible())
      assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(18, 18, 19)')
      assert(!await page.locator('button#theme').isVisible())
      if (path.startsWith('/posts')) assert((await page.locator('article .prose').textContent()).trim())
      if (path === fastSoftware) {
        assert.equal(await page.locator('.screen-letter:visible').count(), 2)
        assert.equal(await page.locator('.keypress button:visible, .signups input:visible').count(), 0)
        assert.deepEqual(await page.locator('.signups td:last-child').allTextContents(), ['98', '51', '43', '35'])
        assert.equal(await page.locator('#prompt button:visible').count(), 0)
        assert(await page.locator('#prompt .prompt-body').evaluate(el => el.scrollHeight === el.clientHeight))
      }
    }
    if (long) await page.locator('a.back').click()
    assert(await page.locator('#writings + #interviews a').first().isVisible())
    if (long) {
      const link = page.locator('a[href="'+long+'"]')
      const title = await link.textContent()
      await link.click()
      assert.equal(await page.locator('article h1').textContent(),title)
      await page.locator('.back').click()
    }
    const external = page.locator('#writings a[href^="https://"]').first()
    if (await external.count()) {
      const url = await external.getAttribute('href')
      await page.route(url, r => r.fulfill({ contentType: 'text/html', body: '<p>Original</p>' }))
      await external.click()
      assert.equal(page.url(),url)
      await page.goBack()
      assert(await external.isVisible())
    }
    await page.close()
  }
  console.log('No-JS, focus order, keyboard toggle, refresh, back and forward passed.')
  if (pages.includes(fastSoftware)) {
    const page = await browser.newPage({viewport: {width: 320, height: 680}, reducedMotion: 'reduce'})
    await page.route('**/api/views/', r => r.fulfill({status: 204}))
    await page.clock.install({time: new Date('2026-12-28T12:00:00Z')})
    await page.clock.pauseAt(new Date('2026-12-28T12:01:00Z'))
    await open(page, fastSoftware)
    const visible = () => page.locator('.screen-letter:visible').count()
    for (const rate of [1, 10]) {
      await page.locator(`.keypress button[value="${rate}"]`).click()
      assert.equal(await visible(), 0)
      await page.clock.runFor(30 * rate)
      assert(await page.locator('.screen-letter').first().isVisible())
      assert.equal(await visible(), 1)
      await page.clock.runFor(70 * rate)
      assert.equal(await visible(), 2)
    }
    const slider = page.getByRole('slider', {name: 'Seven-day signup window'})
    for (const [key, first, values] of [
      ['Home', 1, ['45', '33', '21', '12']],
      ['ArrowRight', 2, ['46', '32', '23', '12']],
      ['End', 25, ['91', '30', '42', '20']],
    ]) {
      await slider.press(key)
      assert.equal(await slider.getAttribute('aria-valuetext'), `December ${first} through December ${first + 6}`)
      assert.equal(await page.locator('.days [data-in]').count(), 7)
      assert.deepEqual(await page.locator('.signups td:last-child').allTextContents(), values)
    }
    await page.close()
    console.log('Keystroke timing and weekly signups passed.')
  }
  if (pages.includes(fastSoftware)) {
    const page = await browser.newPage({viewport:{width:390,height:680}})
    await page.route('**/api/views/', r => r.fulfill({status:204}))
    // Never replace a developer's real clipboard during the test.
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: {
      async writeText(text) {
        if (window.denyCopy) throw new Error('Clipboard blocked')
        window.copied = text
      },
    }}))
    await open(page, fastSoftware + '#prompt')
    const expected = readFileSync('src/content/prompts/make-my-app-faster.txt', 'utf8').trim()
    const prompt = page.locator('#prompt')
    const copy = prompt.getByRole('button', {name:'Copy prompt'})
    assert(await copy.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
    await copy.press('Enter')
    assert.equal(await page.evaluate(() => window.copied), expected)
    assert.equal(await prompt.getByRole('status').textContent(), 'Copied')
    await prompt.getByRole('button', {name:'Prompt',exact:true}).press('Space')
    await prompt.locator('.prompt-body p').last().scrollIntoViewIfNeeded()
    assert(await copy.evaluate(el => el.getBoundingClientRect().top >= 0))
    await page.evaluate(() => { window.denyCopy = true })
    await copy.press('Enter')
    const field = prompt.locator('textarea')
    assert.equal(await field.inputValue(), expected)
    assert(await field.evaluate(el => el === document.activeElement &&
      el.selectionStart === 0 && el.selectionEnd === el.value.length))
    await page.close()
    console.log('Full prompt, keyboard copy, deep link and clipboard fallback passed.')
  }
  {
    const page = await browser.newPage({viewport:{width:320,height:660},reducedMotion:'reduce',timezoneId:'Asia/Tokyo'})
    await page.clock.install({time:new Date('2026-06-21T19:30:00Z')})
    await open(page,home)
    assert.equal(await page.locator('#disc').isVisible(),false)
    await page.locator('#bay').scrollIntoViewIfNeeded()
    for (const [when,day] of [
      ['2026-06-21T19:30:00Z',true], ['2026-06-22T03:00:00Z',true],
      ['2026-06-22T07:00:00Z',false], ['2026-12-21T14:40:00Z',false],
      ['2026-12-21T20:00:00Z',true], ['2026-12-22T03:00:00Z',false],
    ]) {
      await page.clock.setFixedTime(new Date(when))
      await page.clock.fastForward(61000)
      await page.waitForSelector(day?'#disc':'#windows',{state:'visible',timeout:1800})
      assert.equal(await page.locator('#disc').isVisible(),day)
      assert.equal(await page.locator('#windows').isVisible(),!day)
      assert(!await page.locator('#sail').isVisible())
    }
    await page.close()
  }
  console.log('SF daylight and winter time, local timezone independence and reduced motion passed.')
} finally {
  await browser.close()
}

import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { load } from 'cheerio'

const feed = load(readFileSync('.vercel/output/static/rss.xml'), { xml: true })
const origin = process.env.ORIGIN || feed('channel > link').text()
const output = process.env.REPORT_DIR || join(tmpdir(), 'han-performance-' + Date.now())
const paths = ['/', '/posts/its-not-a-race/', '/posts/ycombinator/']
const median = values => [...values].sort((a,b) => a-b)[1]
const cli = process.env.LIGHTHOUSE_BIN
const agent = 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse'
mkdirSync(output, { recursive: true })
console.log('Reports in',output)

for (const path of paths) {
  const lcp = [], cls = [], tbt = []
  for (let run = 1; run <= 3; run++) {
    const report = join(output, (path.split('/')[2] || 'index') + '-' + run + '.json')
    // A separate browser profile per invocation. Mark audits as bots to avoid inflating counts.
    execFileSync(cli || 'npx', [
      ...(cli ? [] : ['--yes','lighthouse@12.8.2']), new URL(path, origin).href,
      '--chrome-flags=--headless=new --disable-extensions --no-first-run',
      '--form-factor=mobile', '--throttling-method=simulate', '--emulated-user-agent=' + agent,
      '--only-categories=performance', '--output=json', '--output-path=' + report, '--quiet',
    ], { stdio: 'inherit' })
    const result = JSON.parse(readFileSync(report))
    if (result.runtimeError) throw new Error(result.runtimeError.message)
    const { audits } = result
    const value = key => {
      const metric = audits[key].numericValue
      if (!Number.isFinite(metric)) throw new Error('Missing ' + key)
      return metric
    }
    lcp.push(value('largest-contentful-paint'))
    cls.push(value('cumulative-layout-shift'))
    tbt.push(value('total-blocking-time'))
    console.log(path, run, Math.round(lcp.at(-1)), 'ms LCP', cls.at(-1), 'CLS', tbt.at(-1), 'ms TBT')
  }
  console.log('Median', path, Math.round(median(lcp)), median(cls), median(tbt))
  if (median(lcp) >= 1500 || median(cls) > 0 || median(tbt) >= 50) process.exitCode = 1
}

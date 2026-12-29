// Adapt Vessel's static export to Vercel's Build Output API v3. Only the
// view counter runs on request. Keep the original dist/ export intact.
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { load } from 'cheerio'
import { build } from 'esbuild'
import { site } from '../src/data/site.ts'
import { bot } from '../src/lib/bots.ts'
import { inline } from '../src/lib/inline.ts'

const output = '.vercel/output'
const root = join(output, 'static')
const counter = join(output, 'functions/api/views.func')
const { redirects } = JSON.parse(readFileSync('vessel.config.json'))
const token = process.env.PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()
const host = process.env.PUBLIC_POSTHOG_HOST?.trim().replace(/\/$/, '')
const analytics = process.env.VERCEL_ENV === 'production' &&
  /^phc_[a-zA-Z0-9_-]+$/.test(token ?? '') && /^https:\/\/(us|eu)\.i\.posthog\.com$/.test(host ?? '')

function page(file) {
  const $ = load(readFileSync(file, 'utf8'))
  // These pages use native scripts, so readers need neither React hydration
  // nor the duplicated loader data. Keep the HTML that Vessel rendered.
  assert.equal($('script#__bless').length, 1, 'Review the Vessel export format')
  $('script#__bless, script[src^="/_bless/"], link[rel=modulepreload]').remove()
  for (const el of $('link[data-bless-css]')) {
    const href = $(el).attr('href')
    assert.match(href, /^\/_bless\/[\w-]+\.css$/)
    const css = readFileSync(join('dist', href), 'utf8')
    $(el).replaceWith($('<style>').text(css))
  }
  $('head').append($('style[data-article]'))
  $('head').prepend($('script[data-theme-init]'))
  $('head meta[charset]').prependTo('head')
  if (analytics && (file === join(root, 'index.html') || $('article').length)) {
    const capture = readFileSync('src/scripts/analytics.js', 'utf8')
    $('body').append($('<script>').attr({ 'data-posthog': token, 'data-host': host, 'data-site': site })
      .text(inline(`const bot = ${bot}\n${capture}`)))
  }
  writeFileSync(file, $.html())
}

rmSync(root, { recursive: true, force: true })
rmSync(join(output, 'functions'), { recursive: true, force: true })
cpSync('dist', root, { recursive: true, filter: file => basename(file) !== '_bless' })
for (const file of readdirSync(root, { recursive: true })) {
  if (file.endsWith('.html')) page(join(root, file))
}

const json = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n')
mkdirSync(counter, { recursive: true })
await build({
  entryPoints: ['src/functions/views.ts'], outfile: join(counter, 'index.mjs'),
  bundle: true, platform: 'node', target: 'node24', format: 'esm', minify: true,
  // The Redis client uses require() for Node built-ins.
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
})
json(join(counter, '.vc-config.json'), {
  runtime: 'nodejs24.x', launcherType: 'Nodejs', handler: 'index.mjs',
})

json(join(output, 'config.json'), {
  version: 3,
  routes: [
    { src: '^/\\.well-known(?:/.*)?$' },
    { src: '^/((?:[^/]+/)*[^/.]+)$', headers: { Location: '/$1/' }, status: 308 },
    { src: '^/((?:[^/]+/)*[^/]+\\.\\w+)/$', headers: { Location: '/$1' }, status: 308 },
    ...redirects.map(({ source, destination }) => ({
      src: '^' + source + '/$', headers: { Location: destination }, status: 301,
    })),
    { src: '^/rss\\.xml$', headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' }, continue: true },
    { src: '^/api/views/$', dest: '/api/views' },
    { handle: 'filesystem' },
    { src: '^/.*$', dest: '/404.html', status: 404 },
  ],
})

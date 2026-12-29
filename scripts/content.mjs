import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join, parse as parsePath, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compile } from '@mdx-js/mdx'
import { load } from 'cheerio'
import { build } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { parse } from 'yaml'
import { z } from 'zod'
import { counterClient, viewKey } from '../src/lib/counter.ts'
import { prose } from '../src/lib/prose.ts'

const posts = 'src/content/posts'
const generated = 'src/generated'
const text = z.string().trim().min(1)
const url = z.url({ protocol: /^https?$/ })
const metadata = z.object({
  title: text,
  published: z.iso.date(),
  author: text.default('Han Wang'),
  description: text.optional(),
  preview: z.object({ art: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), alt: text }).optional(),
  draft: z.boolean().default(false),
  source: url.optional(),
  external: url.optional(),
})

// Figure and Film mark their own images. Only publish resized copies of these
// imports, using the hash from the source file in each variant's URL.
async function images(markup, media) {
  const $ = load(markup, null, false)
  $('link[rel=preload][as=image]').remove()
  for (const el of $('img[data-figure],video[data-film]')) {
    const item = $(el)
    const film = item.is('video')
    const src = item.attr(film ? 'poster' : 'src')
    if (!src?.startsWith('/media/')) throw Error('Import a local image for each Figure and Film poster.')
    const file = basename(src)
    const image = sharp(join(media, file))
    const { width, height } = await image.metadata()
    const photo = item.attr('data-figure') === 'photo'
    const format = photo ? 'avif' : 'webp'
    const quality = film ? 72 : photo ? 54 : 78
    const target = Math.min(width, film ? 540 : 864)
    const widths = film ? [target] : [...new Set([360, 432, 648, 756, 864, 1080, target].filter(w => w <= width))]
    const srcset = []
    for (const w of widths) {
      const name = parsePath(file).name + '-' + w + '-' + quality + '.' + format
      await image.clone().resize(w).toFormat(format, { quality }).toFile(join(media, name))
      srcset.push('/media/' + name + ' ' + w + 'w')
      if (w === target) item.attr(film ? 'poster' : 'src', '/media/' + name)
    }
    const displayWidth = film ? width : target
    item.removeAttr('data-figure data-film').attr({
      width: String(displayWidth), height: String(Math.round(height * displayWidth / width)),
    })
    if (film) item.attr('loading', 'lazy')
    else item.attr('srcset', srcset.join(', '))
  }
  return $.html()
}

async function render(id, body, tmp) {
  const compiled = await compile({ path: join(posts, id + '.mdx'), value: body })
  const outfile = resolve(tmp, id + '.mjs')
  await build({
    stdin: { contents: String(compiled), resolveDir: resolve(posts), sourcefile: id + '.mdx' },
    outfile, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic',
    loader: { '.webp': 'file', '.jpg': 'file', '.png': 'file', '.svg': 'file', '.mp4': 'file', '.vtt': 'file' },
    assetNames: 'media/[name]-[hash]', publicPath: '/', minifyWhitespace: true,
  })
  const { default: Content } = await import(pathToFileURL(outfile))
  const html = await images(renderToStaticMarkup(createElement(Content)), join(tmp, 'media'))
  // esbuild emits a sibling stylesheet only when the MDX imports CSS.
  const stylesheet = join(tmp, id + '.css')
  const css = existsSync(stylesheet) ? readFileSync(stylesheet, 'utf8') : undefined
  return { html, css }
}

async function readWriting(file, tmp) {
  const id = basename(file, '.mdx')
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw Error('Use a lowercase, hyphenated filename.')
  const source = readFileSync(join(posts, file), 'utf8')
  const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source)
  if (!header) throw Error('Missing YAML frontmatter.')
  const { draft, ...data } = metadata.parse(parse(header[1]))
  if (draft) return
  // Validate all entries, but never compile a draft or a remote article body.
  const external = data.source ?? data.external
  if (external) return { id, ...data, external, href: external }
  const { html, css } = await render(id, source.slice(header[0].length), tmp)
  const { minutes, summary } = prose(html)
  return { id, ...data, href: '/posts/' + id + '/', html, css, minutes, description: data.description ?? summary }
}

// Read only public totals. Publishing must still work if Redis is down.
export async function snapshotViews(entries, env = process.env, connect = counterClient) {
  const posts = entries.filter(entry => !entry.external)
  if (!posts.length || env.VERCEL_ENV !== 'production' || !env.REDIS_URL) return
  let client, timer
  const close = () => { if (client?.isOpen) client.destroy() }
  try {
    client = connect(env.REDIS_URL)
    client.on('error', () => {}) // Connection and command failures reject the promises below.
    timer = setTimeout(close, 3000)
    await client.connect()
    await Promise.allSettled(posts.map(async post => {
      const views = Number(await client.get(viewKey(post.id)))
      if (Number.isSafeInteger(views) && views > 0) post.views = views
    }))
  } catch {
    console.warn('View counts unavailable at build time. Using the live counter only.')
  } finally {
    clearTimeout(timer)
    close()
  }
}

export async function prepareContent() {
  mkdirSync(generated, { recursive: true })
  const tmp = mkdtempSync(join(generated, 'mdx-'))
  const media = join(tmp, 'media')
  mkdirSync(media)
  try {
    const entries = []
    for (const file of readdirSync(posts).filter(name => name.endsWith('.mdx'))) {
      try {
        const entry = await readWriting(file, tmp)
        if (entry) entries.push(entry)
      } catch (error) {
        throw new Error(file + ': ' + error.message, { cause: error })
      }
    }
    entries.sort((a, b) => b.published.localeCompare(a.published) || a.id.localeCompare(b.id))
    for (const file of readdirSync(media)) {
      const src = '/media/' + file
      if (!entries.some(entry => entry.html?.includes(src) || entry.css?.includes(src))) rmSync(join(media, file))
    }
    mkdirSync('public', { recursive: true })
    rmSync('public/media', { recursive: true, force: true })
    renameSync(media, 'public/media')
    await snapshotViews(entries)
    writeFileSync(join(generated, 'posts.json'), JSON.stringify(entries))
    return entries
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

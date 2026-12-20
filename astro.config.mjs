import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import vercel from '@astrojs/vercel'
import { parse } from 'yaml'

// Astro config runs before the collection is available. Preserve previously
// shared permalinks at the CDN using each post's own original URL.
const posts = new URL('./src/content/posts/', import.meta.url)
const redirects = { '/interviews/': '/#interviews' }
for (const file of readdirSync(posts)) {
  if (!file.endsWith('.mdx')) continue
  const frontmatter = readFileSync(new URL(file, posts), 'utf8').split(/^---\r?$/m, 2)[1]
  if (!frontmatter) continue
  const { source, draft } = parse(frontmatter) ?? {}
  if (source && !draft) redirects[`/posts/${file.slice(0, -4)}/`] = source
}

export default defineConfig({
  site: 'https://handotdev.vercel.app',
  output: 'static',
  trailingSlash: 'always',
  redirects,
  integrations: [mdx()],
  adapter: vercel({ imageService: false }),
  build: { inlineStylesheets: 'always' },
  markdown: { syntaxHighlight: false },
  vite: { build: { assetsInlineLimit: 0 } },
})

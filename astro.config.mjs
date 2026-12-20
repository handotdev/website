import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import vercel from '@astrojs/vercel'

export default defineConfig({
  site: 'https://handotdev.vercel.app',
  output: 'static',
  trailingSlash: 'always',
  redirects: { '/interviews/': '/#interviews' },
  integrations: [mdx()],
  adapter: vercel({ imageService: false }),
  build: { inlineStylesheets: 'always' },
  markdown: { syntaxHighlight: false },
  vite: { build: { assetsInlineLimit: 0 } },
})

import { defineCollection } from 'astro:content'
import { glob, type Loader } from 'astro/loaders'
import { z } from 'astro/zod'

const files = glob({
  base: './src/content/posts',
  pattern: '*.mdx',
  generateId: ({ entry }) => entry.slice(0, -'.mdx'.length),
  retainBody: false,
})

// Route filtering alone still bundles a draft's scripts and media. Validate
// frontmatter as usual, but keep drafts out of Astro's module import graph.
const publicFiles: Loader = {
  name: 'published-mdx',
  load(context) {
    const { store } = context
    return files.load({
      ...context,
      store: {
        ...store,
        set(entry) {
          if (!entry.data.draft) return store.set(entry)
          store.delete(entry.id)
          return false
        },
      },
    })
  },
}

const posts = defineCollection({
  loader: publicFiles,
  schema: z.object({
    title: z.string().trim().min(1),
    published: z.iso.date(),
    author: z.string().trim().min(1).default('Han Wang'),
    description: z.string().trim().min(1).optional(),
    draft: z.boolean().default(false),
    source: z.url({ protocol: /^https?$/ }).optional(),
    external: z.url({ protocol: /^https?$/ }).optional(),
  }),
})

export const collections = { posts }

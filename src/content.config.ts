import { defineCollection } from 'astro:content'
import { glob, type Loader } from 'astro/loaders'
import { z } from 'astro/zod'

const files = glob({
  base: './src/content/posts',
  pattern: '*.mdx',
  generateId: ({ entry }) => entry.slice(0, -'.mdx'.length),
  retainBody: false,
})

// Route filtering alone still bundles scripts and media. Only local essays
// need a renderable MDX module. External entries supply metadata alone.
const publicFiles: Loader = {
  name: 'published-mdx',
  load(context) {
    const { store } = context
    return files.load({
      ...context,
      store: {
        ...store,
        set(entry) {
          if (entry.data.draft) {
            store.delete(entry.id)
            return false
          }
          if (entry.data.external) {
            return store.set({ ...entry, filePath: undefined, deferredRender: false })
          }
          return store.set(entry)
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
  }).transform(({ source, external, ...data }) => ({
    ...data,
    // A former cross-post also links straight to its original.
    external: source ?? external,
  })),
})

export const collections = { posts }

import { getCollection, type CollectionEntry } from 'astro:content'

export async function publishedWritings() {
  const posts = await getCollection('posts', ({ data }) => !data.draft)
  return posts.sort((a, b) =>
    b.data.published.localeCompare(a.data.published) || a.id.localeCompare(b.id))
}

// Only locally hosted essays get a static route and a view counter.
export async function publishedPosts() {
  return (await publishedWritings()).filter(({ data }) => !data.external)
}

export const hrefFor = ({ id, data }: CollectionEntry<'posts'>) => data.external ?? `/posts/${id}/`

export function displayDate(date: string, full = false) {
  return new Date(date).toLocaleDateString('en-US', {
    timeZone: 'UTC', month: 'long', day: 'numeric', year: full ? 'numeric' : undefined,
  })
}

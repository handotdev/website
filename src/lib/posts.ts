import { getCollection } from 'astro:content'

export async function publishedPosts() {
  const posts = await getCollection('posts', ({ data }) => !data.draft)
  return posts.sort((a, b) =>
    b.data.published.localeCompare(a.data.published) || a.id.localeCompare(b.id))
}

export const pathFor = (id: string) => `/posts/${id}/`

export function displayDate(date: string, full = false) {
  return new Date(date).toLocaleDateString('en-US', {
    timeZone: 'UTC', month: 'long', day: 'numeric', year: full ? 'numeric' : undefined,
  })
}

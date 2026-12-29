import writings from '../generated/posts.json'

export type Writing = {
  id: string
  title: string
  published: string
  author: string
  href: string
  description?: string
  preview?: { art: string, alt: string }
  source?: string
  external?: string
  html?: string
  css?: string
  minutes?: number
}

export type Post = Writing & { html: string, minutes: number, description: string, views?: number }

export function publishedWritings(): Writing[] {
  return writings
}

// Only locally hosted essays get a static route and a view counter.
export function publishedPosts(): Post[] {
  return publishedWritings().filter((entry): entry is Post => !entry.external)
}

export function displayDate(date: string, full = false) {
  return new Date(date).toLocaleDateString('en-US', {
    timeZone: 'UTC', month: 'long', day: 'numeric', year: full ? 'numeric' : undefined,
  })
}

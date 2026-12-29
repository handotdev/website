import type { LoadContext, PageProps } from 'vessel-react'
import { displayDate, publishedPosts } from '../../../src/lib/posts'
import { Shell } from '../../../src/components/Shell'
import { views } from '../../../src/generated/browser'
import '../../../src/styles/article.css'

export function generateStaticParams() {
  return publishedPosts().map(({ id }) => ({ slug: id }))
}

export function load({ params }: LoadContext<'slug'>) {
  const post = publishedPosts().find(({ id }) => id === params.slug)
  if (!post) return null
  return { ...post, date: displayDate(post.published, true) }
}

export default function Article({ data }: PageProps<typeof load>) {
  if (!data) return <Shell title="Page not found" path="/404.html"><h1>Page not found</h1></Shell>
  const { id, title, author, href, published, description, html, minutes, date } = data
  return (
    <Shell path={href} title={title} author={author} published={published} description={description} preview={data.preview}>
      {data.css && <style data-article="">{data.css}</style>}
      <article>
        <h1>{title}</h1>
        <p className="meta">
          <span>By {author}</span>
          <time dateTime={published}>{date}</time>
          <span>{minutes} min read</span>
          <span id="views" data-id={id} data-count={data.views}>
            {data.views && data.views.toLocaleString('en-US') + (data.views === 1 ? ' view' : ' views')}
          </span>
        </p>
        <script dangerouslySetInnerHTML={{ __html: views }} />
        <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      </article>
      <a className="back" href="/#writings">← All writings</a>
    </Shell>
  )
}

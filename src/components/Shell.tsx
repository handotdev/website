import type { ReactNode } from 'react'
import { site } from '../data/site'
import { theme } from '../generated/browser'
import { Header } from './Header'
import '../styles/home.css'

type Props = {
  children: ReactNode
  path: string
  title?: string
  author?: string
  published?: string
  description?: string
  preview?: { art: string, alt: string }
}

const name = 'Han Wang'
const shareAlt = 'A pixel-art view of the San Francisco skyline and Bay Bridge from the water.'
const intro = "I'm Han Wang, co-founder of Mintlify. I write about building products, companies, and the future."

export function Shell({ children, path, title, author = name, published, description = intro, preview }: Props) {
  const image = site + (preview ? '/media/' + preview.art + '-og.png' : '/og.png')
  const alt = preview?.alt ?? shareAlt
  return (
    <>
      <meta name="generator" content="Vessel" />
      <meta name="color-scheme" content="light dark" />
      <title>{title ? title + ' · ' + name : name}</title>
      <meta name="description" content={description} />
      <meta name="author" content={author} />
      <link rel="canonical" href={site + path} />
      <link rel="alternate" type="application/rss+xml" title={name} href="/rss.xml" />
      <link rel="icon" type="image/png" sizes="64x64" href="/favicon.png" />
      <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
      <meta property="og:site_name" content={name} />
      <meta property="og:type" content={published ? 'article' : 'website'} />
      <meta property="og:url" content={site + path} />
      <meta property="og:title" content={title || name} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:type" content="image/png" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={alt} />
      {published && <meta property="article:published_time" content={published} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content={alt} />
      <meta name="twitter:creator" content="@handotdev" />
      <script data-theme-init="" dangerouslySetInnerHTML={{ __html: theme }} />
      <Header home={path === '/'} />
      <main>{children}</main>
    </>
  )
}

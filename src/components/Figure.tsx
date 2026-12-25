import type { ReactNode } from 'react'

interface Props {
  src: string
  alt: string
  eager?: boolean
  photo?: boolean
  children?: ReactNode
}

export default function Figure({ src, alt, eager, photo, children }: Props) {
  return <figure>
    <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'}
      data-figure={photo ? 'photo' : 'image'} sizes="(max-width: 480px) calc(100vw - 44px), 432px" />
    {children && <figcaption>{children}</figcaption>}
  </figure>
}

import type { PageProps } from 'vessel-react'
import { bio } from '../src/data/home'
import { interviews } from '../src/data/interviews'
import { displayDate, publishedWritings } from '../src/lib/posts'
import { Shell } from '../src/components/Shell'
import { Archive } from '../src/components/Archive'
import { Beliefs } from '../src/components/Beliefs'
import { SocialLinks } from '../src/components/SocialLinks'
import { Skyline } from '../src/components/Skyline'

export const prerender = true

export function load() {
  return {
    writings: publishedWritings().map(({ title, published, href }) => ({
      title, href, date: published, displayDate: displayDate(published),
    })),
    interviews: [...interviews].sort((a, b) => b.date.localeCompare(a.date)),
  }
}

export default function Home({ data }: PageProps<typeof load>) {
  return (
    <Shell path="/">
      <section>
        <h2>About me</h2>
        <p>{bio.before}<a href={bio.url}><strong>{bio.company}</strong></a>{bio.after}</p>
        <SocialLinks />
      </section>
      <Beliefs />
      <Archive id="writings" title="Writings" entries={data.writings} />
      <Archive id="interviews" title="Interviews and talks" entries={data.interviews} />
      <Skyline />
    </Shell>
  )
}

# Han Wang

A static Astro site. Vercel builds the production branch on push. The view counter is the only application endpoint that runs on request.

## Publish

Add one file such as `src/content/posts/a-weekend-project.mdx`. Use a unique, lowercase, hyphenated filename and keep it when editing. It determines the URL, feed ID and view key. This example stays private until you remove `draft: true` or set it to `false`.

```mdx
---
title: "A weekend project"
published: "2026-12-19"
draft: true
---

import Aside from '../../components/Aside.astro'

The whole thing started with a weekend.

<Aside>We gave ourselves two days to try it.</Aside>
```

For plain writing, omit the import and component. Only the title and quoted calendar date are required. Keep the original date when editing. The author defaults to Han Wang and the first paragraph supplies the default description. A date alone does not schedule publication.

For a piece hosted elsewhere, use [this MDX example](src/content/posts/the-future-is-proactive.mdx). Set `external` to the original URL and omit the body. Writings and RSS link directly to the original, with no local page or view counter. RSS uses the optional `description` or falls back to the title.

If a post previously had a local page, keep its filename and set `source` to the original URL instead of using `external`. This also creates a permanent redirect from the old `/posts/<slug>/` link. Both fields keep the body, its imports and its media out of the public build. The feed ID stays the same. Drafts never produce redirects.

Push to `main`. The article, archive, social tags, reading time and RSS are generated from the same MDX. The example above becomes `/posts/a-weekend-project/`. The loader validates drafts but excludes them before bundling. Keep private media under `src/assets`, imported from MDX. Everything in `public/` would be published unconditionally.

Use [Figure](src/components/Figure.astro) for local images and [Film](src/components/Film.astro) for playback on demand. See [the YC essay](src/content/posts/ycombinator.mdx). A component can use a local native script and enhance visible HTML. Keep the fallback readable with scripts disabled. If adding a framework later, configure its Astro integration and feed renderer, then use a component-scoped `client:visible` island. No framework is required today.

## Edit the site

- Edit the [bio and beliefs](src/data/home.ts) and [interviews and talks](src/data/interviews.ts) separately. Each belief starts with a medium-weight `lead` and optional `link`, followed by a period and the regular-weight `detail`. Appearances are grouped by year below Writings on the homepage. The former `/interviews/` address redirects to `/#interviews`.
- Replace [portrait.webp](src/assets/portrait.webp) with a square WebP to update the portrait everywhere. Each page displays the same 60px copy at 20px. The current photo matches the LinkedIn portrait and comes from [Mintlify](https://www.mintlify.com/new/knowledge-report/full-report/han-wang.webp).
- [The favicon source](src/assets/github-avatar.png) is the original [GitHub avatar](https://avatars.githubusercontent.com/u/44352119?v=4). The [build-time crop](src/lib/favicon.ts) preserves the white circle in both themes and makes the corners transparent. If the source changes, check the crop against its white rim. The PNG, ICO and touch icon are generated locally.
- Edit the [skyline SVG](src/assets/skyline.svg) once for both the homepage and shared links. The inline skyline uses [NOAA solar calculations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) at San Francisco’s longitude. Theme and time of day are independent.
- To switch addresses later, add han.dev in this project’s Vercel Domains settings, follow Vercel’s verification and DNS instructions when ready, and change only `site` in [astro.config.mjs](astro.config.mjs) to `https://han.dev`. Push and check the feed and counter on the primary address. External links keep their original destinations.

## Design system

Use [tokens.css](src/styles/tokens.css) for shared color, type, spacing, page dimensions and control sizes. [base.css](src/styles/base.css) sets the column, typography, focus treatment and section rhythm. Components own their layout. Keep visual changes in these shared rules so current and future pages inherit them.

- [Shell](src/components/Shell.astro) renders the same [Header](src/components/Header.astro) everywhere. The name aligns with the column on desktop, with the portrait hanging to its left. On phones the portrait comes inline. The name links home on interior pages.
- [Open Graph and X previews](src/pages/og.png.ts) use a static daylight view in the light theme’s ink and paper colors. The build centers the drawing at four times its native size on a 1200 × 630 PNG so it also fits a square crop. Shell supplies the image URL and alt text for every page.
- [IconRow](src/components/IconRow.astro) gives both rows the same tap targets and colors. Controls use `--quiet` at rest and `--ink` on hover and keyboard focus. The header contains RSS and theme controls. Only the homepage uses [SocialLinks](src/components/SocialLinks.astro), in a content row below the bio.
- All top-level homepage sections use `--space-section-heading` between the heading and its content. [PointList](src/components/PointList.astro) centers the Four points marker on the first line of each belief and preserves the hanging indent when text wraps. Opening phrases use `.list-lead` for medium emphasis between body text and headings.
- Use `--space-related` for controls attached to prose, `--space-section` between ordinary sections, `--space-major` for archives and `--space-footer` above the skyline. [Archive](src/components/Archive.astro) uses `--ink-title` and `--weight-title` for links. It keeps the same `--space-compact` gap between entries across all years.
- [Article styles](src/styles/article.css) use the same type and spacing scale. New posts inherit the header and typography automatically.

## Local checks

Use Node 24. Run `npm ci` and `npm run dev`. Drafts are excluded locally too. Use a local, unpushed edit to preview one.

- `npm run check` checks types. `npm test` checks reading time, RSS fallbacks and the PostHog collector against a simulated browser and network.
- `npm run build` generates HTML and the Vercel output, checks internal links, stable feed entries, media sizing, static routing and the 5 KiB gzip script budget. The check includes inline scripts and module preloads.
- `npm run test:publishing` tests a temporary MDX post as a static essay, an interactive essay, an external link with a redirect, and a draft. It checks for leaked scripts, removes the fixture and rebuilds. Do not run other builds concurrently.
- For browser checks, run `npx playwright install chromium`. Serve the built files with `python3 -m http.server 4186 --bind 127.0.0.1 --directory .vercel/output/static` in another terminal. Run `npm run test:browser` and `CHECK_BROWSER=http://127.0.0.1:4186 npm run test:publishing`. The browser suite also accepts `ORIGIN` for a deployed build and intercepts the counter.
- `npm run perf` needs Chrome and a completed build. It runs three isolated Lighthouse mobile tests on the homepage and the shortest and longest local posts, when available. It uses the feed origin or `ORIGIN`, writes JSON to a temporary directory and checks median LCP, CLS and TBT.

## Views

Only the production project has `REDIS_URL`. The browser waits for visibility and paint, then posts to `/api/views/`. A path-scoped session cookie is shared across tabs. Its temporary random value becomes the word `seen` after success. An atomic Redis script keeps one permanent integer per post and a one-hour receipt for duplicate requests. Repeat visits read the total. The counter stores no IP addresses or user agents. Storage failures, preview deployments, known bots, prefetches and invalid requests leave the count blank. Clearing session cookies starts a new session. The count is approximate when cookies or JavaScript are blocked.

## PostHog

Set `PUBLIC_POSTHOG_PROJECT_TOKEN` to the public project token from the personal **han.dev** project and `PUBLIC_POSTHOG_HOST` to its regional ingestion origin in Vercel’s **Production** environment. Redeploy after changing either value. These values appear in the HTML. Never use a personal API key. Without configuration the site ships no collector.

[Analytics](src/components/Analytics.astro) uses the [PostHog capture API](https://posthog.com/docs/api/capture) directly to stay within the 5 KiB script budget. The homepage and local posts send one `$pageview` after a visible paint and a best-effort `$pageleave` on exit. Opening an external writing or interview sends `archive link clicked` with the section, title and destination hostname. This records the click only. Article view counts stay independent.

The collector runs on the production site and its han.dev and www.han.dev aliases. It skips crawlers, previews, automated browsers, Global Privacy Control and Do Not Track. It sends the page path, title, referring origin and basic campaign tags without raw query strings or fragments. No replay, analytics cookies or person profiles. A random visit ID is kept in tab session storage for up to 30 minutes of inactivity and at most 24 hours. Treat visitor counts as visits, since a returning reader can receive a new ID.

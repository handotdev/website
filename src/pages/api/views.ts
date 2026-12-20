import type { APIRoute } from 'astro'
import { publishedPosts } from '../../lib/posts'
import { total } from '../../lib/counter'

export const prerender = false

const bot = /bot|spider|crawler|slurp|facebookexternalhit|preview|headless|lighthouse|pagespeed|monitor|curl|wget|python|whatsapp|archiver|googleother|google-inspectiontool|chatgpt-user|perplexity-user|claude-user|embedly|unfurl|prerender|vercel-screenshot/i
const token = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const headers = { 'Cache-Control': 'private, no-store' }
function omit() { return new Response(null, { status: 204, headers }) }

export const POST: APIRoute = async ({ request, site }) => {
  const h = request.headers
  const agent = h.get('user-agent')
  const url = process.env.REDIS_URL
  if (!url || process.env.VERCEL_ENV !== 'production' || h.get('origin') !== site?.origin ||
    h.get('sec-fetch-site') !== 'same-origin' || h.get('content-type') !== 'application/json' ||
    h.has('purpose') || h.has('sec-purpose') || h.has('x-moz') ||
    !agent || bot.test(agent) || Number(h.get('content-length')) > 1024) return omit()

  try {
    const { id, visit } = await request.json()
    if (typeof id !== 'string' || typeof visit !== 'string' ||
      (visit !== 'seen' && !token.test(visit)) ||
      !(await publishedPosts()).some(post => post.id === id)) return omit()
    const views = await total(url, id, visit)
    if (!Number.isSafeInteger(views) || views < 1) return omit()
    return Response.json({ views }, { headers })
  } catch {
    return omit()
  }
}

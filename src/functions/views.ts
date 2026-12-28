import type { IncomingMessage, ServerResponse } from 'node:http'
import { site } from '../data/site.ts'
import ids from '../generated/local-posts.json' with { type: 'json' }
import { bot } from '../lib/bots.ts'
import { countView } from '../lib/counter.ts'

// Ship only the IDs of published essays to this function.
const publication = {
  origins: [site, 'https://www.han.dev', 'https://handotdev.vercel.app'],
  posts: new Set<string>(ids),
  bot,
}

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  response.setHeader('Cache-Control', 'private, no-store')
  if (request.method !== 'POST') {
    response.statusCode = 404
    response.end()
    return
  }
  const views = await countView(request, publication)
  if (views === undefined) {
    response.statusCode = 204
    response.end()
    return
  }
  response.setHeader('Content-Type', 'application/json')
  response.end(JSON.stringify({ views }))
}

import type { IncomingMessage } from 'node:http'
import { createClient } from 'redis'

// Only a permanent total and a short-lived, random, per-article receipt.
// SET NX and INCR must happen in the same Redis operation across instances.
const record = `
  if redis.call('SET', KEYS[2], '1', 'EX', 3600, 'NX') then
    return redis.call('INCR', KEYS[1])
  end
  return tonumber(redis.call('GET', KEYS[1]))
`

export const viewKey = (id: string) => 'views:{' + id + '}'

export function counterClient(url: string) {
  return createClient({
    url,
    disableOfflineQueue: true,
    socket: { connectTimeout: 2200, reconnectStrategy: false },
  })
}

function open(url: string) {
  const client = counterClient(url)
  client.on('error', () => { connection = undefined })
  return client.connect()
}

let connection: ReturnType<typeof open> | undefined

export async function total(url: string, id: string, visit: string) {
  const key = viewKey(id)
  try {
    const client = await (connection ??= open(url))
    const result = visit === 'seen'
      ? await client.get(key)
      : await client.eval(record, { keys: [key, key + ':' + visit], arguments: [] })
    return Number(result)
  } catch (error) {
    connection = undefined
    throw error
  }
}

const token = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

type Publication = {
  origins: readonly string[]
  posts: ReadonlySet<string>
  bot: RegExp
}

// Vercel can supply parsed JSON. Raw Node requests carry a byte stream.
async function readBody(request: IncomingMessage & { body?: unknown }) {
  const parsed = request.body
  if (parsed !== undefined) {
    if (Buffer.isBuffer(parsed)) return parsed.toString()
    return typeof parsed === 'string' ? parsed : JSON.stringify(parsed)
  }
  let text = ''
  request.setEncoding('utf8')
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    text += chunk
    if (text.length > 1024) break
  }
  return text
}

export async function countView(request: IncomingMessage, { origins, posts, bot }: Publication,
  env = process.env, count = total) {
  const h = request.headers
  const agent = h['user-agent']
  const origin = 'https://' + h.host
  const url = env.REDIS_URL
  if (!url || env.VERCEL_ENV !== 'production' || !origins.includes(origin) || h.origin !== origin ||
    h['sec-fetch-site'] !== 'same-origin' || h['content-type'] !== 'application/json' ||
    'purpose' in h || 'sec-purpose' in h || 'x-moz' in h ||
    !agent || bot.test(agent) || Number(h['content-length']) > 1024) return

  try {
    const body = await readBody(request)
    if (Buffer.byteLength(body) > 1024) return
    const { id, visit } = JSON.parse(body)
    if (typeof id !== 'string' || !posts.has(id) || typeof visit !== 'string' ||
      (visit !== 'seen' && !token.test(visit))) return
    const views = await count(url, id, visit)
    if (Number.isSafeInteger(views) && views >= 1) return views
  } catch {
    // Leave the existing article metadata alone if the counter is unavailable.
  }
}

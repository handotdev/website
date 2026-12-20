import { createClient } from 'redis'

// Only a permanent total and a short-lived, random, per-article receipt.
// SET NX and INCR must happen in the same Redis operation across instances.
const record = `
  if redis.call('SET', KEYS[2], '1', 'EX', 3600, 'NX') then
    return redis.call('INCR', KEYS[1])
  end
  return tonumber(redis.call('GET', KEYS[1]))
`

function open(url: string) {
  const client = createClient({
    url,
    disableOfflineQueue: true,
    socket: { connectTimeout: 2200, reconnectStrategy: false },
  })
  client.on('error', () => { connection = undefined })
  return client.connect()
}

let connection: ReturnType<typeof open> | undefined

export async function total(url: string, id: string, visit: string) {
  const key = 'views:{' + id + '}'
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

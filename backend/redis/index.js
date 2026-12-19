const redis = require('redis')
const { REDIS_URL } = require('../util/config')

let client = null
let get
let set
let incr

const redisDisabled = () => null

if (!REDIS_URL || process.env.NODE_ENV === 'test') {
  if (!REDIS_URL) {
    console.log('No REDIS_URL set, Redis is disabled')
  }
  get = async () => redisDisabled()
  set = async () => redisDisabled()
  incr = async () => redisDisabled()
} else {
  client = redis.createClient({
    url: REDIS_URL
  })

  client.on('error', (err) => {
    console.error('Redis Client Error:', err.message)
  })

  client
    .connect()
    .then(() => {
      console.log('Connected to Redis')
    })
    .catch((err) => {
      console.error('Redis initial connection failed:', err.message)
    })

  get = async (...args) => {
    if (!client || !client.isReady) return null
    try {
      return await client.get(...args)
    } catch (err) {
      console.error('Redis get error:', err.message)
      return null
    }
  }

  set = async (...args) => {
    if (!client || !client.isReady) return null
    try {
      return await client.set(...args)
    } catch (err) {
      console.error('Redis set error:', err.message)
      return null
    }
  }

  incr = async (...args) => {
    if (!client || !client.isReady) return null
    try {
      return await client.incr(...args)
    } catch (err) {
      console.error('Redis incr error:', err.message)
      return null
    }
  }
}

const getRedisStatus = () => {
  if (!REDIS_URL) return 'disabled'
  if (client && client.isReady) return 'connected'
  return 'disconnected'
}

const disconnectRedis = async () => {
  if (!client || !client.isOpen) return
  try {
    await client.quit()
  } catch {
    client.disconnect()
  }
}

module.exports = {
  get,
  set,
  incr,
  getRedisStatus,
  disconnectRedis
}

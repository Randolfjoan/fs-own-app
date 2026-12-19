const express = require('express')
const defaultConfigs = require('../util/config')
const defaultRedis = require('../redis')
const { getMongoStatus: defaultGetMongoStatus } = require('../mongo')

const createIndexRouter = ({
  configs = defaultConfigs,
  redis = defaultRedis,
  getMongoStatus = defaultGetMongoStatus
} = {}) => {
  const router = express.Router()
  let visits = 0

  /* GET index data without exposing sensitive connection strings. */
  router.get('/', async (_req, res) => {
    visits += 1

    res.json({
      status: 'ok',
      visits,
      mongoConfigured: Boolean(configs.MONGO_URL),
      redisConfigured: Boolean(configs.REDIS_URL)
    })
  })

  /* GET health status for container orchestration. */
  router.get('/health', async (_req, res) => {
    const mongo = getMongoStatus()
    const redisStatus = redis.getRedisStatus ? redis.getRedisStatus() : 'disabled'
    const healthy =
      (mongo === 'disabled' || mongo === 'connected') &&
      (redisStatus === 'disabled' || redisStatus === 'connected')

    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ok' : 'degraded',
      mongo,
      redis: redisStatus
    })
  })

  /* GET statistics. */
  router.get('/statistics', async (_req, res) => {
    const added = await redis.get('added_todos')
    const parsed = Number(added || 0)

    res.json({
      added_todos: Number.isFinite(parsed) ? parsed : 0
    })
  })

  return router
}

module.exports = createIndexRouter()
module.exports.createIndexRouter = createIndexRouter

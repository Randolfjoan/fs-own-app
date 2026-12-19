const PORT = process.env.PORT || '3000'
const MONGO_URL = process.env.MONGO_URL || undefined
const REDIS_URL = process.env.REDIS_URL || undefined
const CORS_ORIGIN = process.env.CORS_ORIGIN || undefined
const JSON_LIMIT = process.env.JSON_LIMIT || '16kb'

module.exports = {
  PORT,
  MONGO_URL,
  REDIS_URL,
  CORS_ORIGIN,
  JSON_LIMIT
}

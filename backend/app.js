const express = require('express')
const logger = require('morgan')
const cors = require('cors')

const config = require('./util/config')
const indexRouter = require('./routes/index')
const todosRouter = require('./routes/todos')

const createCorsOptions = (corsOrigin) => {
  if (!corsOrigin) return {}
  const allowedOrigins = corsOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  if (allowedOrigins.length === 0) return {}

  return {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        const err = new Error('CORS origin not allowed')
        err.status = 403
        callback(err)
      }
    }
  }
}

const createApp = ({
  index = indexRouter,
  todos = todosRouter,
  corsOrigin = config.CORS_ORIGIN,
  jsonLimit = config.JSON_LIMIT
} = {}) => {
  const app = express()

  app.disable('x-powered-by')

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'no-referrer')
    next()
  })

  app.use(cors(createCorsOptions(corsOrigin)))

  if (process.env.NODE_ENV !== 'test') {
    app.use(logger(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))
  }

  app.use(express.json({ limit: jsonLimit }))

  app.use('/', index)
  app.use('/todos', todos)

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  app.use((err, _req, res, _next) => {
    if (err && (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400))) {
      return res.status(400).json({ error: 'Invalid JSON payload' })
    }

    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Payload too large' })
    }

    if (err && err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid identifier format' })
    }

    if (err && err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Validation failed' })
    }

    const status = err && Number.isInteger(err.status) && err.status >= 400 && err.status < 600
      ? err.status
      : 500

    if (status >= 500) {
      console.error('Unhandled request error:', err && err.message ? err.message : err)
    }

    return res.status(status).json({
      error: status < 500 && err && err.message ? err.message : 'Internal server error'
    })
  })

  return app
}

const app = createApp()

module.exports = app
module.exports.createApp = createApp

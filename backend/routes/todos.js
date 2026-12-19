const express = require('express')
const { Todo: defaultTodo } = require('../mongo')
const defaultRedis = require('../redis')

const MAX_TEXT_LENGTH = 200

const validateTodoText = (value) => {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > MAX_TEXT_LENGTH) return null
  return trimmed
}

const createTodosRouter = ({ Todo = defaultTodo, redis = defaultRedis } = {}) => {
  const router = express.Router()

  /* GET todos listing. */
  router.get('/', async (_req, res) => {
    const todos = await Todo.find({})
    res.json(todos)
  })

  /* POST todo to listing. */
  router.post('/', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const text = validateTodoText(body.text)
    if (!text) {
      return res.status(400).json({
        error: `Todo text must be a non-empty string (max ${MAX_TEXT_LENGTH} characters)`
      })
    }

    if (body.done !== undefined && typeof body.done !== 'boolean') {
      return res.status(400).json({ error: 'Todo done must be a boolean' })
    }

    const todo = await Todo.create({
      text,
      done: body.done === true
    })

    if (typeof redis.incr === 'function') {
      await redis.incr('added_todos')
    } else if (typeof redis.get === 'function' && typeof redis.set === 'function') {
      const added = await redis.get('added_todos')
      await redis.set('added_todos', Number(added || 0) + 1)
    }

    return res.status(201).json(todo)
  })

  const singleRouter = express.Router()

  const findByIdMiddleware = async (req, res, next) => {
    const { id } = req.params
    try {
      req.todo = await Todo.findById(id)
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({ error: 'Invalid todo id' })
      }
      throw err
    }

    if (!req.todo) {
      return res.status(404).json({ error: 'Todo not found' })
    }

    return next()
  }

  /* DELETE todo. */
  singleRouter.delete('/', async (req, res) => {
    await req.todo.deleteOne()
    res.status(200).json({ deleted: true, id: req.todo._id })
  })

  /* GET todo. */
  singleRouter.get('/', async (req, res) => {
    res.json(req.todo)
  })

  /* PUT todo. */
  singleRouter.put('/', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const hasText = body.text !== undefined
    const hasDone = body.done !== undefined

    if (!hasText && !hasDone) {
      return res.status(400).json({
        error: 'At least one of text or done must be provided'
      })
    }

    if (hasText) {
      const text = validateTodoText(body.text)
      if (!text) {
        return res.status(400).json({
          error: `Todo text must be a non-empty string (max ${MAX_TEXT_LENGTH} characters)`
        })
      }
      req.todo.text = text
    }

    if (hasDone) {
      if (typeof body.done !== 'boolean') {
        return res.status(400).json({ error: 'Todo done must be a boolean' })
      }
      req.todo.done = body.done
    }

    await req.todo.save()
    return res.json(req.todo)
  })

  router.use('/:id', findByIdMiddleware, singleRouter)

  return router
}

module.exports = createTodosRouter()
module.exports.createTodosRouter = createTodosRouter

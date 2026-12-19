process.env.NODE_ENV = 'test'

const test = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')

const { createApp } = require('../app')
const { createIndexRouter } = require('../routes/index')
const { createTodosRouter } = require('../routes/todos')

const createTestServer = async ({
  todosSeed = [],
  redisValue = null,
  mongoStatus = 'disabled',
  redisStatus = 'disabled',
  configs = { MONGO_URL: 'mongodb://user:secret@host:27017/db', REDIS_URL: 'redis://:secret@host:6379' },
  jsonLimit = '16kb'
} = {}) => {
  const store = todosSeed.map((item) => ({ ...item }))
  let counter = redisValue === null ? 0 : Number(redisValue)
  let nextId = store.length + 1

  const fakeRedis = {
    get: async (key) => (key === 'added_todos' && counter > 0 ? String(counter) : null),
    set: async (_key, value) => {
      counter = Number(value)
      return 'OK'
    },
    incr: async () => {
      counter += 1
      return counter
    },
    getRedisStatus: () => redisStatus
  }

  const wrapTodo = (record) => ({
    ...record,
    async save() {
      const idx = store.findIndex((t) => t._id === this._id)
      if (idx >= 0) {
        store[idx] = { _id: this._id, text: this.text, done: this.done }
      }
      return this
    },
    async deleteOne() {
      const idx = store.findIndex((t) => t._id === this._id)
      if (idx >= 0) store.splice(idx, 1)
      return { deletedCount: 1 }
    },
    toJSON() {
      return { _id: this._id, text: this.text, done: this.done }
    }
  })

  const fakeTodo = {
    find: async () => store.map((item) => ({ ...item })),
    create: async ({ text, done }) => {
      const created = { _id: String(nextId++), text, done }
      store.push(created)
      return { ...created }
    },
    findById: async (id) => {
      if (id === 'bad-id') {
        const err = new Error('Cast to ObjectId failed')
        err.name = 'CastError'
        throw err
      }
      if (id === 'boom') {
        throw new Error('Unexpected DB failure with internal details')
      }
      const found = store.find((t) => t._id === id)
      return found ? wrapTodo(found) : null
    }
  }

  const indexRouter = createIndexRouter({
    configs,
    redis: fakeRedis,
    getMongoStatus: () => mongoStatus
  })

  const todosRouter = createTodosRouter({
    Todo: fakeTodo,
    redis: fakeRedis
  })

  const app = createApp({
    index: indexRouter,
    todos: todosRouter,
    jsonLimit
  })

  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve))
  }
}

test('GET / sets security headers and does not expose credentials', async () => {
  const srv = await createTestServer()
  try {
    const res = await fetch(`${srv.baseUrl}/`)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('x-powered-by'), null)
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(res.headers.get('x-frame-options'), 'DENY')
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer')

    const body = await res.json()
    assert.equal(body.status, 'ok')
    assert.equal(body.visits, 1)
    assert.equal(body.mongoConfigured, true)
    assert.equal(body.redisConfigured, true)
    assert.equal('MONGO_URL' in body, false)
    assert.equal('REDIS_URL' in body, false)
  } finally {
    await srv.close()
  }
})

test('GET /health returns 200 when healthy and 503 when degraded', async () => {
  const healthySrv = await createTestServer({ mongoStatus: 'connected', redisStatus: 'connected' })
  const degradedSrv = await createTestServer({ mongoStatus: 'disconnected', redisStatus: 'connected' })
  try {
    const okRes = await fetch(`${healthySrv.baseUrl}/health`)
    assert.equal(okRes.status, 200)
    assert.deepEqual(await okRes.json(), { status: 'ok', mongo: 'connected', redis: 'connected' })

    const errRes = await fetch(`${degradedSrv.baseUrl}/health`)
    assert.equal(errRes.status, 503)
    assert.deepEqual(await errRes.json(), { status: 'degraded', mongo: 'disconnected', redis: 'connected' })
  } finally {
    await healthySrv.close()
    await degradedSrv.close()
  }
})

test('CRUD /todos and /statistics validate inputs and handle errors safely', async () => {
  const srv = await createTestServer({
    todosSeed: [{ _id: '1', text: 'Write code', done: false }]
  })

  try {
    const listRes = await fetch(`${srv.baseUrl}/todos`)
    assert.equal(listRes.status, 200)
    assert.equal((await listRes.json()).length, 1)

    const badCreate = await fetch(`${srv.baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: '   ' })
    })
    assert.equal(badCreate.status, 400)

    const createRes = await fetch(`${srv.baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: '  Learn containers  ' })
    })
    assert.equal(createRes.status, 201)
    const created = await createRes.json()
    assert.equal(created.text, 'Learn containers')
    assert.equal(created.done, false)

    const statsRes = await fetch(`${srv.baseUrl}/statistics`)
    assert.equal(statsRes.status, 200)
    assert.deepEqual(await statsRes.json(), { added_todos: 1 })

    const updateRes = await fetch(`${srv.baseUrl}/todos/${created._id}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ done: true })
    })
    assert.equal(updateRes.status, 200)
    assert.equal((await updateRes.json()).done, true)

    const badIdRes = await fetch(`${srv.baseUrl}/todos/bad-id`)
    assert.equal(badIdRes.status, 400)

    const notFoundRes = await fetch(`${srv.baseUrl}/todos/999`)
    assert.equal(notFoundRes.status, 404)

    const deleteRes = await fetch(`${srv.baseUrl}/todos/${created._id}`, {
      method: 'DELETE'
    })
    assert.equal(deleteRes.status, 200)

    const unknownRes = await fetch(`${srv.baseUrl}/non-existent`)
    assert.equal(unknownRes.status, 404)

    const malformedJsonRes = await fetch(`${srv.baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"text":'
    })
    assert.equal(malformedJsonRes.status, 400)

    const boomRes = await fetch(`${srv.baseUrl}/todos/boom`)
    assert.equal(boomRes.status, 500)
    const boomBody = await boomRes.json()
    assert.deepEqual(boomBody, { error: 'Internal server error' })
  } finally {
    await srv.close()
  }
})

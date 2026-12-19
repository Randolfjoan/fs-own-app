import { useCallback, useEffect, useState } from 'react'
import axios from '../util/apiClient'

import List from './List'
import Form from './Form'

const getErrorMessage = (err, fallback) => {
  const apiMessage = err?.response?.data?.error
  if (typeof apiMessage === 'string' && apiMessage.trim()) {
    return apiMessage
  }
  return fallback
}

const TodoView = () => {
  const [todos, setTodos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [busyTodoId, setBusyTodoId] = useState(null)

  const refreshTodos = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await axios.get('/todos')
      setTodos(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load todos. Please try again.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshTodos()
  }, [refreshTodos])

  const createTodo = async (todo) => {
    setIsSubmitting(true)
    setError('')
    setStatusMessage('')
    try {
      const { data } = await axios.post('/todos', todo)
      setTodos((prev) => [...prev, data])
      setStatusMessage(`Added "${data.text}".`)
      return true
    } catch (err) {
      setError(getErrorMessage(err, 'Could not add todo. Please try again.'))
      return false
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteTodo = async (todo) => {
    setBusyTodoId(todo._id)
    setError('')
    setStatusMessage('')
    try {
      await axios.delete(`/todos/${todo._id}`)
      setTodos((prev) => prev.filter((item) => item._id !== todo._id))
      setStatusMessage(`Deleted "${todo.text}".`)
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete todo. Please try again.'))
    } finally {
      setBusyTodoId(null)
    }
  }

  const completeTodo = async (todo) => {
    setBusyTodoId(todo._id)
    setError('')
    setStatusMessage('')
    try {
      const { data } = await axios.put(`/todos/${todo._id}`, {
        text: todo.text,
        done: true
      })
      setTodos((prev) => prev.map((item) => (item._id === todo._id ? data : item)))
      setStatusMessage(`Marked "${todo.text}" as done.`)
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update todo. Please try again.'))
    } finally {
      setBusyTodoId(null)
    }
  }

  const completedCount = todos.filter((todo) => todo.done).length

  return (
    <section className="todo-card" aria-labelledby="todos-heading">
      <header className="todo-card__header">
        <div>
          <h1 id="todos-heading">Todos</h1>
          <p className="todo-card__subtitle">
            {completedCount} of {todos.length} completed
          </p>
        </div>
      </header>

      <Form createTodo={createTodo} isSubmitting={isSubmitting} />

      {error && (
        <div className="feedback feedback--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secondary" onClick={refreshTodos}>
            Retry
          </button>
        </div>
      )}

      {statusMessage && !error && (
        <p className="feedback feedback--status" role="status">
          {statusMessage}
        </p>
      )}

      {loading ? (
        <p className="empty-state" role="status">
          Loading todos...
        </p>
      ) : todos.length === 0 ? (
        <p className="empty-state" role="status">
          No todos yet. Add one above!
        </p>
      ) : (
        <List
          todos={todos}
          deleteTodo={deleteTodo}
          completeTodo={completeTodo}
          busyTodoId={busyTodoId}
        />
      )}
    </section>
  )
}

export default TodoView

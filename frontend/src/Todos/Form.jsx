import { useState } from 'react'

const TodoForm = ({ createTodo, isSubmitting = false }) => {
  const [text, setText] = useState('')
  const [validationError, setValidationError] = useState('')

  const onChange = ({ target }) => {
    setText(target.value)
    if (validationError) {
      setValidationError('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) {
      setValidationError('Please enter a todo before submitting.')
      return
    }

    const created = await createTodo({ text: trimmed })
    if (created !== false) {
      setText('')
      setValidationError('')
    }
  }

  return (
    <form className="todo-form" onSubmit={handleSubmit} noValidate>
      <label className="todo-form__label" htmlFor="todo-text-input">
        New todo
      </label>
      <div className="todo-form__controls">
        <input
          id="todo-text-input"
          className="todo-form__input"
          type="text"
          name="text"
          value={text}
          onChange={onChange}
          placeholder="What needs to be done?"
          maxLength={200}
          disabled={isSubmitting}
          aria-invalid={Boolean(validationError)}
          aria-describedby={validationError ? 'todo-form-error' : undefined}
        />
        <button className="btn btn--primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Adding...' : 'Submit'}
        </button>
      </div>
      {validationError && (
        <p id="todo-form-error" className="form-error" role="alert">
          {validationError}
        </p>
      )}
    </form>
  )
}

export default TodoForm

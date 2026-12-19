const Todo = ({ todo, deleteTodo, completeTodo, isBusy = false }) => {
  const onClickDelete = () => {
    deleteTodo(todo)
  }

  const onClickComplete = () => {
    completeTodo(todo)
  }

  return (
    <div className={`todo-item ${todo.done ? 'todo-item--done' : ''}`}>
      <div className="todo-item__content">
        <span className="todo-item__text">{todo.text}</span>
        <span className={`todo-item__badge ${todo.done ? 'todo-item__badge--done' : 'todo-item__badge--pending'}`}>
          {todo.done ? 'This todo is done' : 'This todo is not done'}
        </span>
      </div>
      <div className="todo-item__actions">
        <button
          type="button"
          className="btn btn--danger"
          onClick={onClickDelete}
          disabled={isBusy}
        >
          Delete
        </button>
        {!todo.done && (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onClickComplete}
            disabled={isBusy}
          >
            Set as done
          </button>
        )}
      </div>
    </div>
  )
}

export default Todo

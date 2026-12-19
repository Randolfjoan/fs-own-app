import Todo from './Todo'

const TodoList = ({ todos, deleteTodo, completeTodo, busyTodoId = null }) => {
  return (
    <ul className="todo-list" aria-label="Todos">
      {todos.map((todo) => (
        <li key={todo._id} className="todo-list__item">
          <Todo
            todo={todo}
            deleteTodo={deleteTodo}
            completeTodo={completeTodo}
            isBusy={busyTodoId === todo._id}
          />
        </li>
      ))}
    </ul>
  )
}

export default TodoList

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, test, expect, vi } from 'vitest'
import TodoForm from './Form'

describe('TodoForm component', () => {
  test('renders accessible label and prevents empty submission', () => {
    const createTodo = vi.fn()
    render(<TodoForm createTodo={createTodo} />)

    const input = screen.getByLabelText('New todo')
    expect(input).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a todo before submitting.')
    expect(createTodo).not.toHaveBeenCalled()
  })

  test('submits trimmed text and clears input on success', async () => {
    const createTodo = vi.fn().mockResolvedValue(true)
    render(<TodoForm createTodo={createTodo} />)

    const input = screen.getByLabelText('New todo')
    fireEvent.change(input, { target: { value: '  Buy milk  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => {
      expect(createTodo).toHaveBeenCalledWith({ text: 'Buy milk' })
      expect(input).toHaveValue('')
    })
  })
})

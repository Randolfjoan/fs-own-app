import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, test, expect, vi, beforeEach } from 'vitest'
import TodoView from './TodoView'
import apiClient from '../util/apiClient'

vi.mock('../util/apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}))

describe('TodoView component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('shows loading state and then empty state when no todos exist', async () => {
    apiClient.get.mockResolvedValueOnce({ data: [] })
    render(<TodoView />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading todos...')
    expect(await screen.findByText('No todos yet. Add one above!')).toBeInTheDocument()
  })

  test('shows error alert with retry button and recovers on retry', async () => {
    apiClient.get
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({ data: [{ _id: '1', text: 'Recovered todo', done: false }] })

    render(<TodoView />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Could not load todos. Please try again.')

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Recovered todo')).toBeInTheDocument()
  })

  test('creates, completes, and deletes a todo', async () => {
    apiClient.get.mockResolvedValueOnce({ data: [] })
    apiClient.post.mockResolvedValueOnce({
      data: { _id: '42', text: 'Test containers', done: false }
    })
    apiClient.put.mockResolvedValueOnce({
      data: { _id: '42', text: 'Test containers', done: true }
    })
    apiClient.delete.mockResolvedValueOnce({ data: { deleted: true } })

    render(<TodoView />)
    await screen.findByText('No todos yet. Add one above!')

    fireEvent.change(screen.getByLabelText('New todo'), {
      target: { value: 'Test containers' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(await screen.findByText('Test containers')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Set as done' }))
    await waitFor(() => {
      expect(screen.getByText('This todo is done')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('No todos yet. Add one above!')).toBeInTheDocument()
  })
})

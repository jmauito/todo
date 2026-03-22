import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Dashboard from './Dashboard.jsx';
import { renderWithAuth } from '../test-utils/renderWithAuth.jsx';
import { getTodos, createTodo, updateTodo, deleteTodo } from '../services/api.js';

vi.mock('../services/api.js', () => ({
  getTodos: vi.fn(),
  createTodo: vi.fn(),
  updateTodo: vi.fn(),
  deleteTodo: vi.fn(),
  reorderTodos: vi.fn(),
}));

const TODO_A = { _id: '1', description: 'Comprar leche', completed: false, order: 0 };
const TODO_B = { _id: '2', description: 'Llamar al médico', completed: false, order: 1 };

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getTodos.mockResolvedValue({ data: [] });
  });

  // ── Saludo ──────────────────────────────────────────────────────────────
  it('muestra el saludo con el nickname del usuario', async () => {
    renderWithAuth(<Dashboard />, { nickname: 'María' });

    expect(screen.getByText(/hola, maría/i)).toBeInTheDocument();
  });

  // ── Carga inicial ────────────────────────────────────────────────────────
  it('muestra un mensaje cuando no hay tareas', async () => {
    getTodos.mockResolvedValue({ data: [] });
    renderWithAuth(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText(/no tienes tareas aún/i)).toBeInTheDocument();
    });
  });

  it('muestra la lista de tareas existentes al cargar', async () => {
    getTodos.mockResolvedValue({ data: [TODO_A, TODO_B] });
    renderWithAuth(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('Comprar leche')).toBeInTheDocument();
      expect(screen.getByText('Llamar al médico')).toBeInTheDocument();
    });
  });

  // ── Agregar tarea ────────────────────────────────────────────────────────
  it('agrega una nueva tarea y la muestra en la lista', async () => {
    const desc = 'Pagar facturas del mes';
    createTodo.mockResolvedValue({ data: { _id: '99', description: desc, completed: false, order: 0 } });
    const user = userEvent.setup();
    renderWithAuth(<Dashboard />);

    await waitFor(() => screen.getByPlaceholderText(/descripción de tu tarea/i));
    await user.type(screen.getByPlaceholderText(/descripción de tu tarea/i), desc);
    await user.click(screen.getByRole('button', { name: /agregar/i }));

    await waitFor(() => {
      expect(createTodo).toHaveBeenCalledWith(desc);
      expect(screen.getByText(desc)).toBeInTheDocument();
    });
  });

  it('limpia el campo de texto al agregar una tarea', async () => {
    createTodo.mockResolvedValue({
      data: { _id: '99', description: 'Comprar pan', completed: false, order: 0 },
    });
    const user = userEvent.setup();
    renderWithAuth(<Dashboard />);

    const input = screen.getByPlaceholderText(/descripción de tu tarea/i);
    await user.type(input, 'Comprar pan');
    await user.click(screen.getByRole('button', { name: /agregar/i }));

    await waitFor(() => {
      expect(input).toHaveValue('');
    });
  });

  // ── Marcar como completada ───────────────────────────────────────────────
  it('marca una tarea como completada al hacer clic en el checkbox', async () => {
    getTodos.mockResolvedValue({ data: [TODO_A] });
    updateTodo.mockResolvedValue({ data: { ...TODO_A, completed: true } });
    const user = userEvent.setup();
    renderWithAuth(<Dashboard />);

    await waitFor(() => screen.getByText('Comprar leche'));
    await user.click(screen.getByRole('checkbox'));

    await waitFor(() => {
      expect(updateTodo).toHaveBeenCalledWith('1', { completed: true });
    });
  });

  it('puede desmarcar una tarea ya completada', async () => {
    const completedTodo = { ...TODO_A, completed: true };
    getTodos.mockResolvedValue({ data: [completedTodo] });
    updateTodo.mockResolvedValue({ data: { ...completedTodo, completed: false } });
    const user = userEvent.setup();
    renderWithAuth(<Dashboard />);

    await waitFor(() => screen.getByText('Comprar leche'));
    await user.click(screen.getByRole('checkbox'));

    await waitFor(() => {
      expect(updateTodo).toHaveBeenCalledWith('1', { completed: false });
    });
  });

  // ── Eliminar tarea ───────────────────────────────────────────────────────
  it('elimina una tarea y la remueve de la lista', async () => {
    getTodos.mockResolvedValue({ data: [TODO_A] });
    deleteTodo.mockResolvedValue({ data: { message: 'Tarea eliminada' } });
    const user = userEvent.setup();
    renderWithAuth(<Dashboard />);

    await waitFor(() => screen.getByText('Comprar leche'));
    await user.click(screen.getByTitle(/eliminar/i));

    await waitFor(() => {
      expect(deleteTodo).toHaveBeenCalledWith('1');
      expect(screen.queryByText('Comprar leche')).not.toBeInTheDocument();
    });
  });

  // ── Editar tarea ─────────────────────────────────────────────────────────
  it('muestra campo de edición al hacer clic en editar', async () => {
    getTodos.mockResolvedValue({ data: [TODO_A] });
    const user = userEvent.setup();
    renderWithAuth(<Dashboard />);

    await waitFor(() => screen.getByText('Comprar leche'));
    await user.click(screen.getByTitle(/editar/i));

    expect(screen.getByDisplayValue('Comprar leche')).toBeInTheDocument();
  });

  it('guarda la edición al presionar Enter y llama a updateTodo', async () => {
    getTodos.mockResolvedValue({ data: [TODO_A] });
    updateTodo.mockResolvedValue({
      data: { ...TODO_A, description: 'Comprar leche y pan' },
    });
    const user = userEvent.setup();
    renderWithAuth(<Dashboard />);

    await waitFor(() => screen.getByText('Comprar leche'));
    await user.click(screen.getByTitle(/editar/i));

    const editInput = screen.getByDisplayValue('Comprar leche');
    await user.clear(editInput);
    await user.type(editInput, 'Comprar leche y pan');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(updateTodo).toHaveBeenCalledWith('1', { description: 'Comprar leche y pan' });
    });
  });

  it('cancela la edición al presionar Escape y restaura el texto original', async () => {
    getTodos.mockResolvedValue({ data: [TODO_A] });
    const user = userEvent.setup();
    renderWithAuth(<Dashboard />);

    await waitFor(() => screen.getByText('Comprar leche'));
    await user.click(screen.getByTitle(/editar/i));

    const editInput = screen.getByDisplayValue('Comprar leche');
    await user.clear(editInput);
    await user.type(editInput, 'Texto que no se guarda');
    await user.keyboard('{Escape}');

    expect(screen.getByText('Comprar leche')).toBeInTheDocument();
    expect(screen.queryByText('Texto que no se guarda')).not.toBeInTheDocument();
  });

  // ── Logout ───────────────────────────────────────────────────────────────
  it('llama a logout() del contexto al cerrar sesión', async () => {
    const logoutFn = vi.fn();
    const user = userEvent.setup();
    renderWithAuth(<Dashboard />, { logout: logoutFn });

    await user.click(screen.getByRole('button', { name: /cerrar sesión/i }));

    expect(logoutFn).toHaveBeenCalledOnce();
  });

  // ── Contador de pendientes ───────────────────────────────────────────────
  it('muestra el contador correcto de tareas pendientes', async () => {
    const todos = [
      { ...TODO_A, completed: false },
      { ...TODO_B, completed: true },
    ];
    getTodos.mockResolvedValue({ data: todos });
    renderWithAuth(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText(/1 pendiente/i)).toBeInTheDocument();
    });
  });
});

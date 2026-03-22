import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { getTodos, createTodo, updateTodo, deleteTodo, reorderTodos } from '../services/api.js';

function TaskItem({ todo, index, isDragging, isDragOver, onDragStart, onDragOver, onDrop, onDragEnd, onToggle, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(todo.description);

  const handleSave = () => {
    if (editValue.trim() && editValue.trim() !== todo.description) {
      onEdit(todo._id, editValue.trim());
    }
    setEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') {
      setEditValue(todo.description);
      setEditing(false);
    }
  };

  const classes = [
    'task-item',
    todo.completed ? 'completed' : '',
    isDragging ? 'dragging' : '',
    isDragOver ? 'drag-over' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classes}
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => { e.preventDefault(); onDragOver(index); }}
      onDrop={() => onDrop(index)}
      onDragEnd={onDragEnd}
    >
      <span className="drag-handle" title="Arrastrar para reordenar">⠿</span>
      <input
        type="checkbox"
        className="task-checkbox"
        checked={todo.completed}
        onChange={() => onToggle(todo._id, todo.completed)}
        title={todo.completed ? 'Marcar como pendiente' : 'Marcar como finalizada'}
      />
      {editing ? (
        <input
          className="task-edit-input"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
        />
      ) : (
        <span className="task-desc">{todo.description}</span>
      )}
      <div className="task-actions">
        {editing ? (
          <>
            <button className="btn btn-icon" title="Guardar" onClick={handleSave}>
              ✅
            </button>
            <button
              className="btn btn-icon"
              title="Cancelar"
              onClick={() => {
                setEditValue(todo.description);
                setEditing(false);
              }}
            >
              ❌
            </button>
          </>
        ) : (
          <>
            <button
              className="btn btn-icon"
              title="Editar"
              onClick={() => setEditing(true)}
              disabled={todo.completed}
            >
              ✏️
            </button>
            <button
              className="btn btn-icon"
              title="Eliminar"
              onClick={() => onDelete(todo._id)}
            >
              🗑️
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { nickname, logout } = useAuth();
  const [todos, setTodos] = useState([]);
  const [newDesc, setNewDesc] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    try {
      const { data } = await getTodos();
      setTodos(data);
    } catch {
      setError('No se pudieron cargar las tareas');
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newDesc.trim()) return;
    setAdding(true);
    try {
      const { data } = await createTodo(newDesc.trim());
      setTodos([data, ...todos]);
      setNewDesc('');
    } catch {
      setError('Error al agregar la tarea');
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (id, completed) => {
    try {
      const { data } = await updateTodo(id, { completed: !completed });
      setTodos(todos.map((t) => (t._id === id ? data : t)));
    } catch {
      setError('Error al actualizar la tarea');
    }
  };

  const handleEdit = async (id, description) => {
    try {
      const { data } = await updateTodo(id, { description });
      setTodos(todos.map((t) => (t._id === id ? data : t)));
    } catch {
      setError('Error al editar la tarea');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteTodo(id);
      setTodos(todos.filter((t) => t._id !== id));
    } catch {
      setError('Error al eliminar la tarea');
    }
  };

  const handleDragStart = (index) => setDragIndex(index);
  const handleDragOver = (index) => setDragOverIndex(index);
  const handleDragEnd = () => { setDragIndex(null); setDragOverIndex(null); };

  const handleDrop = async (toIndex) => {
    if (dragIndex === null || dragIndex === toIndex) {
      handleDragEnd();
      return;
    }
    const reordered = [...todos];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(toIndex, 0, moved);
    setTodos(reordered);
    setDragIndex(null);
    setDragOverIndex(null);
    try {
      await reorderTodos(reordered.map((t) => t._id));
    } catch {
      setError('Error al guardar el orden');
      fetchTodos();
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const pending = todos.filter((t) => !t.completed).length;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h2>¡Hola, {nickname}! 👋</h2>
        <button className="btn btn-ghost" onClick={handleLogout}>
          Cerrar sesión
        </button>
      </header>

      <div className="dashboard-content">
        {error && (
          <div className="error-msg" style={{ marginBottom: '1rem' }}>
            {error}
            <button
              style={{ marginLeft: '0.5rem', background: 'none', border: 'none', cursor: 'pointer', color: '#991b1b' }}
              onClick={() => setError('')}
            >
              ✕
            </button>
          </div>
        )}

        <div className="add-task-card">
          <h3>Nueva tarea</h3>
          <form onSubmit={handleAdd}>
            <div className="add-task-row">
              <input
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Escribe la descripción de tu tarea..."
                disabled={adding}
              />
              <button className="btn btn-primary" type="submit" disabled={adding || !newDesc.trim()}>
                {adding ? '...' : 'Agregar'}
              </button>
            </div>
          </form>
        </div>

        <div className="task-list-card">
          <div className="task-list-title">
            Mis tareas
            <span className="task-count">{pending} pendiente{pending !== 1 ? 's' : ''}</span>
          </div>
          {todos.length === 0 ? (
            <div className="task-empty">No tienes tareas aún. ¡Agrega una arriba!</div>
          ) : (
            todos.map((todo, index) => (
              <TaskItem
                key={todo._id}
                todo={todo}
                index={index}
                isDragging={dragIndex === index}
                isDragOver={dragOverIndex === index}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onDragEnd={handleDragEnd}
                onToggle={handleToggle}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

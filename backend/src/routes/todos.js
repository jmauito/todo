const express = require('express');
const Todo = require('../models/Todo');
const auth = require('../middleware/authMiddleware');

const router = express.Router();
router.use(auth);

// GET /api/todos
router.get('/', async (req, res) => {
  try {
    const todos = await Todo.find({ user: req.userId }).sort({ order: 1, createdAt: -1 });
    res.json(todos);
  } catch {
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// PUT /api/todos/reorder  — must be before /:id
router.put('/reorder', async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids)) {
    return res.status(400).json({ message: 'ids debe ser un arreglo' });
  }
  try {
    await Promise.all(
      ids.map((id, index) =>
        Todo.findOneAndUpdate({ _id: id, user: req.userId }, { order: index })
      )
    );
    res.json({ message: 'Orden actualizado' });
  } catch {
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// POST /api/todos
router.post('/', async (req, res) => {
  const { description } = req.body;
  if (!description || !description.trim()) {
    return res.status(400).json({ message: 'La descripción es requerida' });
  }
  try {
    const todo = await Todo.create({ user: req.userId, description: description.trim() });
    res.status(201).json(todo);
  } catch {
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// PUT /api/todos/:id
router.put('/:id', async (req, res) => {
  const { description, completed } = req.body;
  const update = {};
  if (description !== undefined) update.description = description.trim();
  if (completed !== undefined) update.completed = completed;

  try {
    const todo = await Todo.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      update,
      { new: true }
    );
    if (!todo) return res.status(404).json({ message: 'Tarea no encontrada' });
    res.json(todo);
  } catch {
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// DELETE /api/todos/:id
router.delete('/:id', async (req, res) => {
  try {
    const todo = await Todo.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!todo) return res.status(404).json({ message: 'Tarea no encontrada' });
    res.json({ message: 'Tarea eliminada' });
  } catch {
    res.status(500).json({ message: 'Error del servidor' });
  }
});

module.exports = router;

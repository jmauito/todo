import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { register as registerApi } from '../services/api.js';

export default function Register() {
  const navigate = useNavigate();
  const { token, login } = useAuth();
  const [form, setForm] = useState({ username: '', password: '', nickname: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (token) return <Navigate to="/dashboard" replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await registerApi(form);
      login(data.token, data.nickname);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear usuario');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-center">
      <div className="card">
        <h1>Crear usuario</h1>
        <p className="subtitle">Crea tu cuenta para comenzar</p>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Nombre (nickname)</label>
            <input
              name="nickname"
              value={form.nickname}
              onChange={handleChange}
              placeholder="¿Cómo quieres que te llamemos?"
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label>Usuario</label>
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="Elige un nombre de usuario"
              required
            />
          </div>
          <div className="form-group">
            <label>Contraseña</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Elige una contraseña"
              required
            />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        </form>
        <div className="link-text">
          ¿Ya tienes cuenta?{' '}
          <button onClick={() => navigate('/login')}>Ingresar</button>
        </div>
        <div className="link-text">
          <button onClick={() => navigate('/')}>← Volver al inicio</button>
        </div>
      </div>
    </div>
  );
}

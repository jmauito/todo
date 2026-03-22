import React from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Home() {
  const navigate = useNavigate();
  const { token } = useAuth();

  if (token) return <Navigate to="/dashboard" replace />;

  return (
    <div className="page-center">
      <div className="card">
        <h1>TODO App</h1>
        <p className="subtitle">Organiza tus tareas de forma simple</p>
        <div className="btn-group" style={{ flexDirection: 'column' }}>
          <button className="btn btn-primary" onClick={() => navigate('/login')}>
            Ingresar
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/register')}>
            Crear usuario
          </button>
        </div>
      </div>
    </div>
  );
}

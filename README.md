# TODO App

Aplicación web para gestión de tareas personales con autenticación de usuarios. Construida con una arquitectura cliente-servidor completamente dockerizada.

> Desarrollado con [Claude Code](https://claude.ai/claude-code) — el CLI oficial de Anthropic.

---

## Casos de uso implementados

- **Registro de usuario** — el usuario crea una cuenta proporcionando un nombre de usuario, contraseña y un nickname.
- **Inicio de sesión** — autenticación mediante usuario y contraseña con emisión de token JWT.
- **Saludo personalizado** — al ingresar, se muestra el mensaje "¡Hola, \<nickname\>!".
- **Agregar tarea** — el usuario escribe la descripción de una tarea y la registra.
- **Listar tareas** — se muestran todas las tareas del usuario con su estado.
- **Marcar como finalizada** — cada tarea puede marcarse o desmarcarse como completada.
- **Editar tarea** — la descripción de una tarea puede modificarse directamente en la lista.
- **Eliminar tarea** — una tarea puede eliminarse de forma permanente.
- **Reordenar tareas** — las tareas pueden arrastrarse y soltarse para cambiar su orden, que se persiste en la base de datos.
- **Cierre de sesión** — el usuario puede cerrar su sesión y es redirigido a la pantalla de inicio.

---

## Arquitectura

```
┌─────────────────────────────────────────────────┐
│                   Docker Network                │
│                                                 │
│  ┌──────────────┐      ┌──────────────────────┐ │
│  │   Frontend   │      │       Backend        │ │
│  │  React + Vite│─────▶│  Node.js + Express   │ │
│  │  Puerto 3000 │ HTTP │     Puerto 5000       │ │
│  │  (nginx)     │      │   API RESTful + JWT   │ │
│  └──────────────┘      └──────────┬───────────┘ │
│                                   │             │
│                         ┌─────────▼───────────┐ │
│                         │      MongoDB 7       │ │
│                         │   Con autenticación  │ │
│                         │   Puerto 27017       │ │
│                         └─────────────────────┘ │
└─────────────────────────────────────────────────┘
```

### Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | React 18, React Router v6, Axios, Vite |
| Backend | Node.js, Express, Mongoose |
| Base de datos | MongoDB 7 (con autenticación) |
| Autenticación | JWT + bcryptjs |
| Infraestructura | Docker, Docker Compose, nginx |
| Tests unitarios | Vitest, React Testing Library, jsdom |
| Tests E2E | Playwright |

### Estructura del proyecto

```
todo/
├── docker-compose.yml          # Stack de producción
├── docker-compose.dev.yml      # Stack de desarrollo (HMR)
├── .env.example                # Plantilla de variables de entorno
├── .gitignore
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── server.js
│       ├── models/
│       │   ├── User.js
│       │   └── Todo.js
│       ├── routes/
│       │   ├── auth.js         # POST /api/auth/register, /api/auth/login
│       │   └── todos.js        # GET, POST, PUT, DELETE /api/todos
│       └── middleware/
│           └── authMiddleware.js
└── frontend/
    ├── Dockerfile              # Build de producción (nginx)
    ├── Dockerfile.dev          # Servidor de desarrollo (Vite)
    ├── nginx.conf
    ├── playwright.config.js
    ├── vite.config.js
    ├── e2e/
    │   └── drag-and-drop.spec.js
    └── src/
        ├── contexts/AuthContext.jsx
        ├── services/api.js
        ├── pages/
        │   ├── Home.jsx
        │   ├── Login.jsx
        │   ├── Register.jsx
        │   └── Dashboard.jsx
        └── test-utils/
            └── renderWithAuth.jsx
```

---

## Requisitos previos

- [Docker](https://www.docker.com/) y Docker Compose
- [Node.js 18+](https://nodejs.org/) (solo para desarrollo local sin Docker)

---

## Ejecución del proyecto

### Producción

1. Copia el archivo de variables de entorno y completa los valores:

```bash
cp .env.example .env
```

Edita `.env` con credenciales seguras:

```env
MONGO_USER=mongoadmin
MONGO_PASSWORD=una_password_segura
JWT_SECRET=un_secreto_largo_y_aleatorio
```

2. Levanta el stack:

```bash
docker compose up --build
```

La aplicación estará disponible en **http://localhost:3000**.

> **Primera vez o si ya existía el volumen de Mongo sin autenticación:**
> ```bash
> docker compose down -v   # elimina el volumen anterior
> docker compose up --build
> ```

---

### Desarrollo (con Hot Module Replacement)

El stack de desarrollo monta el código fuente como volumen — cualquier cambio en `src/` se refleja en el navegador al instante sin reconstruir la imagen.

```bash
docker compose -f docker-compose.dev.yml up --build
```

| Servicio | URL |
|---|---|
| Frontend (HMR) | http://localhost:5173 |
| Backend API | http://localhost:5000 |

---

## Tests

### Tests unitarios e integración — Vitest + React Testing Library

No requieren el backend ni Docker. Todos los servicios externos están mockeados.

```bash
cd frontend
npm install --omit=""   # instala también devDependencies
```

```bash
# Modo CI (una sola ejecución)
npm run test

# Modo watch (re-ejecuta al guardar)
npm run test -- --watch

# UI visual en el navegador
npm run test:ui

# Con reporte de cobertura
npm run test:coverage
```

**Cobertura actual: 24 tests — 4 archivos**

| Archivo | Tests |
|---|---|
| `Home.test.jsx` | Renderizado, redirección con sesión activa |
| `Login.test.jsx` | Formulario, error de credenciales, éxito, loading |
| `Register.test.jsx` | Formulario, usuario duplicado, éxito, loading |
| `Dashboard.test.jsx` | Saludo, carga, agregar, completar, desmarcar, eliminar, editar, cancelar edición, logout, contador |

---

### Tests E2E — Playwright

Prueban el flujo completo de drag & drop sobre un navegador real. Requieren el backend y MongoDB corriendo.

```bash
# Terminal 1 — levantar la infraestructura
docker compose -f docker-compose.dev.yml up mongo backend

# Terminal 2 — instalar Playwright y correr los tests
cd frontend
npx playwright install chromium
npm run test:e2e

# Modo UI (visualización paso a paso)
npm run test:e2e:ui
```

**Tests E2E implementados:**

| Test | Descripción |
|---|---|
| Reordenar al final | Arrastra la primera tarea al final y verifica persistencia tras recargar |
| Reordenar al inicio | Arrastra la última tarea al inicio |
| Misma posición | Verificar que soltar en la misma posición no altera el orden |

---

## API Reference

### Autenticación

| Método | Endpoint | Descripción |
|---|---|---|
| `POST` | `/api/auth/register` | Crea un nuevo usuario |
| `POST` | `/api/auth/login` | Inicia sesión y devuelve JWT |

### Tareas (requieren `Authorization: Bearer <token>`)

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/todos` | Lista todas las tareas del usuario |
| `POST` | `/api/todos` | Crea una nueva tarea |
| `PUT` | `/api/todos/reorder` | Actualiza el orden de todas las tareas |
| `PUT` | `/api/todos/:id` | Actualiza descripción o estado de una tarea |
| `DELETE` | `/api/todos/:id` | Elimina una tarea |

---

## Licencia

MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

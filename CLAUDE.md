# CLAUDE.md — Contexto del proyecto TODO App

## Qué es este proyecto

Aplicación web de gestión de tareas personales con autenticación JWT. Stack completo dockerizado: React (frontend), Node.js/Express (backend), MongoDB (base de datos).

---

## Comandos esenciales

### Tests (SIEMPRE ejecutar tras modificar código)

```bash
cd frontend

# Requiere instalar devDependencies primero (ver sección "Gotchas")
npm install --omit=""

# Ejecutar tests
node_modules/.bin/vitest run
```

### Desarrollo

```bash
# Stack completo con HMR
docker compose -f docker-compose.dev.yml up --build

# Producción
cp .env.example .env   # completar con valores reales
docker compose up --build
```

### Tests E2E (Playwright — requiere mongo + backend corriendo)

```bash
cd frontend
npx playwright install chromium
npm run test:e2e
```

---

## Arquitectura

```
Frontend (React/Vite) → Backend (Express) → MongoDB
       :5173 / :3000          :5000           :27017
```

- El frontend se comunica con el backend únicamente a través de `/api/*`
- En Docker, nginx proxea `/api` → `http://backend:5000`
- En desarrollo, Vite proxea `/api` → `http://localhost:5000` (o `VITE_PROXY_TARGET`)
- Toda la autenticación es stateless: JWT en `localStorage`, enviado como `Authorization: Bearer <token>`

---

## Estructura clave de archivos

```
frontend/src/
  contexts/AuthContext.jsx      — exporta AuthContext (named) y AuthProvider, useAuth
  services/api.js               — todas las llamadas HTTP centralizadas aquí
  test-utils/renderWithAuth.jsx — helper para tests: envuelve con AuthContext + MemoryRouter
  pages/Dashboard.jsx           — lógica principal: CRUD + drag & drop

backend/src/
  server.js                     — entry point, conecta Mongoose
  routes/todos.js               — IMPORTANTE: /reorder debe estar ANTES de /:id
  middleware/authMiddleware.js   — valida JWT e inyecta req.userId
```

---

## Decisiones de diseño relevantes

### Autenticación
- JWT firmado con `JWT_SECRET` (variable de entorno obligatoria en producción)
- bcryptjs con salt 10 para passwords
- Token expira en 7 días

### Orden de tareas (drag & drop)
- Campo `order: Number` en el modelo Todo (default `0`)
- GET ordena por `{ order: 1, createdAt: -1 }` — nuevas tareas sin orden explícito aparecen primero por fecha
- Endpoint `PUT /api/todos/reorder` recibe `{ ids: [...] }` y asigna `order = index`
- **Crítico:** la ruta `/reorder` debe definirse ANTES de `/:id` en Express para evitar que "reorder" sea interpretado como un ID

### Seguridad MongoDB
- MongoDB requiere autenticación (`MONGO_INITDB_ROOT_USERNAME/PASSWORD`)
- En producción (`docker-compose.yml`): usa `${VAR:?mensaje}` — falla si la variable no existe
- En desarrollo (`docker-compose.dev.yml`): usa `${VAR:-default}` — tiene valores por defecto para facilitar el arranque local
- La conexión usa `?authSource=admin`

---

## Convenciones de código

- Componentes React: `.jsx`, archivos de lógica pura: `.js`
- Sin TypeScript — proyecto en JavaScript puro
- CSS global en `src/index.css` con clases BEM-like (`.task-item`, `.task-item.completed`, etc.)
- No se usa ninguna librería de UI — estilos propios
- Drag & drop implementado con HTML5 nativo (sin librerías externas)
- Los errores de API se muestran en un `<div className="error-msg">` descartable

---

## Setup de tests

### Vitest + RTL

- Config en `vite.config.js` sección `test:`
- **`env: { NODE_ENV: 'test' }`** es obligatorio — el entorno tiene `NODE_ENV=production` globalmente, lo que hace que React cargue su bundle de producción y rompa `act()`
- `exclude: ['**/e2e/**']` para que Vitest no intente ejecutar los specs de Playwright
- `vi.mock('../services/api.js', () => ({ ... }))` en cada test file — todos los tests son independientes del backend
- `renderWithAuth` disponible en `src/test-utils/` — usar siempre en lugar de `render` directamente

### Playwright

- Config en `frontend/playwright.config.js`
- Tests en `frontend/e2e/`
- `reuseExistingServer: true` — si el dev server ya está corriendo, no levanta uno nuevo
- Los tests E2E crean usuarios únicos con `user_${Date.now()}` para evitar conflictos entre ejecuciones

---

## Gotchas conocidos

### npm omit=dev
El entorno tiene `npm config get omit` → `dev`, lo que hace que `npm install` omita devDependencies automáticamente. Para instalar todo:
```bash
npm install --omit=""
```

### npx vitest
`npx vitest` intenta instalar la última versión (v4+) que requiere Node >=20. Usar siempre el binario local:
```bash
node_modules/.bin/vitest run
```

### Volumen de MongoDB
Si ya existe un volumen de Mongo sin autenticación y se agrega autenticación, el contenedor arranca pero rechaza conexiones. Solución:
```bash
docker compose down -v
docker compose up --build
```

### Textos que colisionan en tests
El Dashboard tiene un `<h3>Nueva tarea</h3>` como título de sección. Usar esa cadena en `getByText()` dentro de los tests del Dashboard causará `Found multiple elements`. Usar textos de tarea únicos en los tests.

---

## Variables de entorno

| Variable | Dónde | Descripción |
|---|---|---|
| `MONGO_USER` | docker-compose | Usuario root de MongoDB |
| `MONGO_PASSWORD` | docker-compose | Password de MongoDB (**obligatorio en prod**) |
| `JWT_SECRET` | backend | Secreto para firmar JWT (**obligatorio en prod**) |
| `VITE_PROXY_TARGET` | frontend (Docker dev) | URL del backend vista desde el contenedor |

El archivo `.env` está en `.gitignore`. Solo `.env.example` se versiona.

---

## API endpoints

```
POST   /api/auth/register       — { username, password, nickname }
POST   /api/auth/login          — { username, password }

GET    /api/todos               — lista tareas (auth requerida)
POST   /api/todos               — { description }
PUT    /api/todos/reorder       — { ids: [...] }   ← antes de /:id en el router
PUT    /api/todos/:id           — { description?, completed? }
DELETE /api/todos/:id
```

import { test, expect } from '@playwright/test';

// Helpers
async function register(page, { username, password, nickname }) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Crear usuario' }).click();
  await page.getByPlaceholder('¿Cómo quieres que te llamemos?').fill(nickname);
  await page.getByPlaceholder('Elige un nombre de usuario').fill(username);
  await page.getByPlaceholder('Elige una contraseña').fill(password);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText(new RegExp(`hola, ${nickname}`, 'i'))).toBeVisible();
}

async function addTask(page, description) {
  await page.getByPlaceholder('Escribe la descripción de tu tarea...').fill(description);
  await page.getByRole('button', { name: 'Agregar' }).click();
  await expect(page.getByText(description)).toBeVisible();
}

// ── Tests ────────────────────────────────────────────────────────────────────

test.describe('Drag & Drop de tareas', () => {
  let username;

  test.beforeEach(async ({ page }) => {
    // Usuario único por ejecución para evitar conflictos entre tests
    username = `e2e_user_${Date.now()}`;
    await register(page, { username, password: 'Test1234', nickname: 'Tester' });
  });

  test('reordena tareas arrastrando y el nuevo orden persiste al recargar', async ({ page }) => {
    // 1. Agregar 3 tareas (se muestran más nuevas primero: C → B → A)
    await addTask(page, 'Tarea A');
    await addTask(page, 'Tarea B');
    await addTask(page, 'Tarea C');

    const items = page.locator('.task-item');
    await expect(items).toHaveCount(3);

    // 2. Verificar orden inicial: C (0), B (1), A (2)
    await expect(items.nth(0)).toContainText('Tarea C');
    await expect(items.nth(1)).toContainText('Tarea B');
    await expect(items.nth(2)).toContainText('Tarea A');

    // 3. Arrastrar Tarea C (posición 0) a la última posición (2)
    await items.nth(0).dragTo(items.nth(2));

    // 4. Verificar nuevo orden: B (0), A (1), C (2)
    await expect(items.nth(0)).toContainText('Tarea B');
    await expect(items.nth(1)).toContainText('Tarea A');
    await expect(items.nth(2)).toContainText('Tarea C');

    // 5. Recargar y verificar que el orden se persistió en la base de datos
    await page.reload();
    await expect(page.getByText(/hola, tester/i)).toBeVisible();

    await expect(items.nth(0)).toContainText('Tarea B');
    await expect(items.nth(1)).toContainText('Tarea A');
    await expect(items.nth(2)).toContainText('Tarea C');
  });

  test('reordena una tarea al inicio de la lista', async ({ page }) => {
    await addTask(page, 'Tarea A');
    await addTask(page, 'Tarea B');
    await addTask(page, 'Tarea C');

    const items = page.locator('.task-item');

    // Orden inicial: C (0), B (1), A (2)
    // Arrastrar Tarea A (última) a la primera posición
    await items.nth(2).dragTo(items.nth(0));

    // Nuevo orden esperado: A (0), C (1), B (2)
    await expect(items.nth(0)).toContainText('Tarea A');
  });

  test('no cambia el orden si se suelta en la misma posición', async ({ page }) => {
    await addTask(page, 'Tarea A');
    await addTask(page, 'Tarea B');

    const items = page.locator('.task-item');

    // Drag sobre sí mismo
    await items.nth(0).dragTo(items.nth(0));

    // Orden no cambia
    await expect(items.nth(0)).toContainText('Tarea B');
    await expect(items.nth(1)).toContainText('Tarea A');
  });
});

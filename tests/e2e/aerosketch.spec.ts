import { expect, test } from '@playwright/test';

test.describe('AeroSketch 3D E2E', () => {
  test('renders home, draws on canvas, converts to 3D, saves and views in My Creations', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('AeroSketch 3D').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Launch Workspace/i })).toBeVisible();

    // Go to Workspace
    await page.getByRole('button', { name: /Launch Workspace/i }).click();
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();

    // Draw a square on the canvas using mouse
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      const cx = box.x + box.width * 0.5;
      const cy = box.y + box.height * 0.5;
      await page.mouse.move(cx - 60, cy - 60);
      await page.mouse.down();
      await page.mouse.move(cx + 60, cy - 60, { steps: 5 });
      await page.mouse.move(cx + 60, cy + 60, { steps: 5 });
      await page.mouse.move(cx - 60, cy + 60, { steps: 5 });
      await page.mouse.move(cx - 60, cy - 60, { steps: 5 });
      await page.mouse.up();
    }

    // Convert to 3D
    await page.getByRole('button', { name: /Convert to 3D/i }).click();
    await expect(page.getByText('3D Object Studio')).toBeVisible();
    await expect(page.getByRole('button', { name: /Export GLB/i })).toBeVisible();

    // Save 3D Creation
    await page.getByRole('button', { name: /Save 3D Creation/i }).click();
    await page.getByRole('button', { name: /Save to Creations/i }).click();

    // Navigate to My Creations
    await page.getByRole('button', { name: /My Creations/i }).click();
    await expect(page.getByText('AeroSketch 3D Model')).toBeVisible();

    // Check Settings and Help pages
    await page.getByRole('button', { name: /^Settings$/i }).click();
    await expect(page.getByText('Studio Settings')).toBeVisible();

    await page.getByRole('button', { name: /^Help$/i }).click();
    await expect(page.getByText('AeroSketch 3D Guide')).toBeVisible();

    expect(errors).toEqual([]);
  });
});

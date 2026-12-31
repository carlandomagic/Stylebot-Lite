import { test, expect } from './fixtures';
import { openEditor } from './helpers';

const PAGE_HTML = '<!doctype html><html><body><h1>Test page</h1></body></html>';

test('docked width, height, and side persist across mode changes and reopening', async ({
  context,
  extension,
  openPopup,
}) => {
  await context.route('http://localhost/**', route =>
    route.fulfill({ contentType: 'text/html', body: PAGE_HTML })
  );

  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://localhost/');

  let editorRoot = await openEditor(page, openPopup);
  let panel = editorRoot.locator('.stylebot-docked');

  // Move the panel to the hard left dock using its existing keyboard shortcut.
  await page.locator('body').click({ position: { x: 700, y: 600 } });
  await page.keyboard.press('l');
  await expect(panel).toHaveClass(/left/);

  // Increase width, then reduce height using the two docked resize edges.
  let box = (await panel.boundingBox())!;
  const widthEdge = panel.locator('.width-edge');
  const widthHandle = await widthEdge.boundingBox();
  await page.mouse.move(
    widthHandle!.x + widthHandle!.width / 2,
    box.y + 200
  );
  await page.mouse.down();
  await page.mouse.move(
    widthHandle!.x + widthHandle!.width / 2 + 70,
    box.y + 200
  );
  await page.mouse.up();

  const heightHandle = await panel.locator('.height-edge').boundingBox();
  await page.mouse.move(
    heightHandle!.x + heightHandle!.width / 2,
    heightHandle!.y + heightHandle!.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    heightHandle!.x + heightHandle!.width / 2,
    heightHandle!.y + heightHandle!.height / 2 - 110
  );
  await page.mouse.up();

  await expect(panel).not.toHaveClass(/floating/);
  const resized = (await panel.boundingBox())!;
  expect(resized.width).toBeGreaterThan(420);
  expect(resized.height).toBeLessThan(650);
  expect(resized.height).toBeGreaterThan(450);

  // Switching editor modes must not remount or reset the docked geometry.
  await page.keyboard.press('c');
  await expect(panel).toBeVisible();
  await page.keyboard.press('b');
  await expect(panel).toBeVisible();

  const beforeReload = (await panel.boundingBox())!;
  await expect
    .poll(async () =>
      extension.evaluate(async () => {
        const { options } = await chrome.storage.local.get('options');
        return options.layout;
      })
    )
    .toMatchObject({
      dockLocation: 'left',
      width: Math.round(resized.width),
      height: Math.round(resized.height),
    });
  await page.reload();

  editorRoot = await openEditor(page, openPopup);
  panel = editorRoot.locator('.stylebot-docked');
  await expect(panel).toHaveClass(/left/);
  const afterReload = (await panel.boundingBox())!;

  expect(afterReload.x).toBeCloseTo(beforeReload.x, 0);
  expect(afterReload.width).toBeCloseTo(beforeReload.width, 0);
  expect(afterReload.height).toBeCloseTo(beforeReload.height, 0);
});

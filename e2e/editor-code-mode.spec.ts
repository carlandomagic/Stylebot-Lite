import { test, expect } from './fixtures';
import {
  PAGE_URL,
  openEditor,
  servePage,
  switchEditorMode,
} from './helpers';

const PAGE_HTML = `
  <!doctype html>
  <html>
    <body>
      <h1>Test page</h1>
    </body>
  </html>
`;

test(
  'typing CSS into the code editor applies live and persists',
  async ({ context, openPopup }) => {
    await servePage(context, PAGE_HTML);
    const page = await context.newPage();
    await page.goto(PAGE_URL);

    const editorRoot = await openEditor(page, openPopup);
    await switchEditorMode(editorRoot, 'code');
    const editor = page
      .frameLocator('#stylebot iframe')
      .locator('.stylebot-plain-text-editor');

    await editor.fill('h1 { color: rgb(255, 0, 128); }');
    await expect(page.locator('h1')).toHaveCSS('color', 'rgb(255, 0, 128)');

    await page.reload();
    await expect(page.locator('h1')).toHaveCSS('color', 'rgb(255, 0, 128)');
  }
);

test(
  'changing the panel appearance updates the text editor immediately',
  async ({ context, openPopup }) => {
    await servePage(context, PAGE_HTML);
    const page = await context.newPage();
    await page.goto(PAGE_URL);

    const editorRoot = await openEditor(page, openPopup);
    await switchEditorMode(editorRoot, 'code');
    const editor = page
      .frameLocator('#stylebot iframe')
      .locator('.stylebot-plain-text-editor');

    await expect(editor).toBeVisible();
    await editorRoot.locator('.more-action-anchor button').click();
    await editorRoot.getByRole('button', { name: 'Dark' }).click();
    await expect(editor).toHaveCSS('background-color', 'rgb(26, 27, 30)');

    await editorRoot.getByRole('button', { name: 'Light' }).click();
    await expect(editor).toHaveCSS('background-color', 'rgb(252, 252, 253)');
  }
);

test(
  'Tab inserts indentation in the code editor without affecting panel controls',
  async ({ context, openPopup }) => {
    await servePage(context, PAGE_HTML);
    const page = await context.newPage();
    await page.goto(PAGE_URL);

    const editorRoot = await openEditor(page, openPopup);
    await switchEditorMode(editorRoot, 'code');
    const editor = page
      .frameLocator('#stylebot iframe')
      .locator('.stylebot-plain-text-editor');

    await editor.click();
    await page.keyboard.press('Tab');
    await page.keyboard.type('h1 { color: rgb(0, 0, 255); }');

    await expect(editor).toHaveValue('  h1 { color: rgb(0, 0, 255); }');
    await expect(editorRoot.locator('.stylebot-content')).toBeVisible();
    await expect(page.locator('h1')).toHaveCSS('color', 'rgb(0, 0, 255)');
  }
);

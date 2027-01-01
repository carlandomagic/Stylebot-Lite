import { test, expect } from './fixtures';

test.skip(
  ({ engine }) => !engine.opensExtensionPages,
  "Playwright can't open the options page as a page on this engine"
);

test('Tab indents in the options code editor and Escape hands Tab back to the page', async ({
  context,
  extension,
}) => {
  const page = await context.newPage();
  await page.goto(
    `chrome-extension://${extension.id}/options.html#/styles/edit`
  );

  const frame = page.frameLocator('.stylebot-code-editor-iframe iframe');
  const editor = frame.locator('.stylebot-plain-text-editor');

  await editor.click();
  await page.keyboard.press('Tab');
  await page.keyboard.type('h1 { color: blue; }');
  await expect(editor).toHaveValue('  h1 { color: blue; }');

  await page.keyboard.press('Escape');

  const exit = page.locator('.stylebot-code-editor-iframe .exit');
  await expect(exit).toBeFocused();
  expect(await exit.evaluate(el => el.matches(':focus-visible'))).toBe(true);

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Discard' })).toBeFocused();
});

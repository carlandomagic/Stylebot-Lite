import PlainTextEditorIframe from './PlainTextEditorIframe';

describe('PlainTextEditorIframe', () => {
  let posted: Array<{ type: string; css?: string }>;
  let editor: HTMLTextAreaElement;

  beforeEach(() => {
    posted = [];
    document.documentElement.classList.remove('theme-dark');
    document.body.innerHTML = '<div id="container"></div>';
    jest
      .spyOn(window.parent, 'postMessage')
      .mockImplementation(message => posted.push(message));

    new PlainTextEditorIframe();
    editor = document.querySelector(
      '.stylebot-plain-text-editor'
    ) as HTMLTextAreaElement;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const send = (data: object) =>
    window.dispatchEvent(new MessageEvent('message', { data }));

  it('creates the native editor and announces readiness', () => {
    expect(editor).toBeTruthy();
    expect(posted).toContainEqual({ type: 'stylebotCodeEditorLoaded' });
  });

  it('receives CSS without echoing it as a user edit', () => {
    send({ type: 'stylebotCssUpdate', css: 'a { color: red; }', focus: false });

    expect(editor.value).toBe('a { color: red; }');
    expect(
      posted.filter(message => message.type === 'stylebotCodeEditorCssUpdated')
    ).toEqual([]);
  });

  it('reports text edits to the parent', () => {
    editor.value = 'a { color: blue; }';
    editor.dispatchEvent(new Event('input', { bubbles: true }));

    expect(posted).toContainEqual({
      type: 'stylebotCodeEditorCssUpdated',
      css: 'a { color: blue; }',
    });
  });

  it('inserts two spaces for Tab and reports the edit', () => {
    editor.value = 'a{}';
    editor.focus();
    editor.setSelectionRange(2, 2);
    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      })
    );

    expect(editor.value).toBe('a{  }');
    expect(posted).toContainEqual({
      type: 'stylebotCodeEditorCssUpdated',
      css: 'a{  }',
    });
  });

  it('moves the caret into the selected CSS rule', () => {
    const css = 'h1 {\n  color: red;\n}\n\nli {\n  \n}';

    send({ type: 'stylebotCssUpdate', css, selector: 'li', focus: false });

    expect(editor.selectionStart).toBe(css.indexOf('{', css.indexOf('li')) + 5);
  });

  it('updates the editor theme and gutter', () => {
    send({ type: 'stylebotThemeUpdate', theme: 'dark', gutter: '8px' });

    expect(document.documentElement.classList.contains('theme-dark')).toBe(
      true
    );
    expect(
      document.documentElement.style.getPropertyValue('--panel-gutter')
    ).toBe('8px');
  });

  it('reports Escape for Options-page focus navigation', () => {
    editor.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );

    expect(posted).toContainEqual({ type: 'stylebotEscapePressed' });
  });
});

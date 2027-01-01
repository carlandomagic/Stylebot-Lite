import type { IframeMessage, ParentMessage } from '@stylebot/code-editor';

class PlainTextEditorIframe {
  plainTextEditor?: HTMLTextAreaElement;
  populated = false;

  constructor() {
    window.addEventListener('message', (message: { data: ParentMessage }) => {
      if (message.data.type !== 'stylebotThemeUpdate') {
        return;
      }

      document.documentElement.classList.toggle(
        'theme-dark',
        message.data.theme === 'dark'
      );

      if (message.data.gutter) {
        document.documentElement.style.setProperty(
          '--panel-gutter',
          message.data.gutter
        );
      }
    });

    this.initPlainTextEditor();
    this.attachMessageListener();
    this.postMessage({ type: 'stylebotCodeEditorLoaded' });
  }

  initPlainTextEditor(): void {
    const editor = document.createElement('textarea');

    editor.className = 'stylebot-plain-text-editor';
    editor.setAttribute('aria-label', 'CSS editor');
    editor.setAttribute('autocapitalize', 'off');
    editor.setAttribute('autocomplete', 'off');
    editor.setAttribute('autocorrect', 'off');
    editor.spellcheck = false;
    editor.wrap = 'soft';
    this.getContainer().appendChild(editor);
    this.plainTextEditor = editor;

    editor.addEventListener('input', () => {
      this.postMessage({
        css: editor.value,
        type: 'stylebotCodeEditorCssUpdated',
      });
    });

    editor.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        this.postMessage({ type: 'stylebotEscapePressed' });
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      event.preventDefault();
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      editor.setRangeText('  ', start, end, 'end');
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  attachMessageListener(): void {
    window.addEventListener('message', (message: { data: ParentMessage }) => {
      if (message.data.type === 'stylebotCssUpdate') {
        this.handleCssUpdate(
          message.data.css,
          message.data.selector,
          message.data.focus ?? true
        );
      } else if (message.data.type === 'stylebotFocusEditor') {
        this.plainTextEditor?.focus();
      }
    });
  }

  handleCssUpdate(css: string, selector?: string, focus = true): void {
    const editor = this.plainTextEditor;

    if (!editor) {
      return;
    }

    if (!this.populated || editor.value !== css) {
      editor.value = css;
    }

    this.populated = true;

    if (focus) {
      editor.focus();
    }

    if (selector) {
      const selectorStart = css.indexOf(selector);
      const brace =
        selectorStart < 0
          ? -1
          : css.indexOf('{', selectorStart + selector.length);

      if (brace >= 0) {
        const body = css.slice(brace + 1);
        const whitespace = body.match(/^\s*/)?.[0].length ?? 0;
        const position = brace + 1 + whitespace;

        editor.setSelectionRange(position, position);
      }
    }
  }

  getContainer(): HTMLDivElement {
    return document.getElementById('container') as HTMLDivElement;
  }

  postMessage(message: IframeMessage): void {
    window.parent.postMessage(message, '*');
  }
}

export default PlainTextEditorIframe;

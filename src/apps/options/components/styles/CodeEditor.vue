<template>
  <code-editor-iframe />
</template>

<script lang="ts">
import Vue from 'vue';

import type {
  IframeMessage,
  ParentUpdateCssMessage,
} from '@stylebot/code-editor';

import CodeEditorIframe from './CodeEditorIframe.vue';

export default Vue.extend({
  name: 'CodeEditor',

  components: {
    CodeEditorIframe,
  },

  props: {
    css: {
      type: String,
      required: true,
    },

    // False for a brand-new style, so the URL field (which still needs
    // filling in) keeps focus instead of the editor stealing it on load.
    autofocus: {
      type: Boolean,
      default: true,
    },
  },

  data(): { iframeCss: string } {
    return { iframeCss: '' };
  },

  watch: {
    // Edits made outside the editor, such as the Force !important switch.
    css(css: string): void {
      if (css !== this.iframeCss) {
        this.sendCss(false);
      }
    },
  },

  created() {
    window.addEventListener('message', this.handleMessage);
  },

  beforeDestroy() {
    window.removeEventListener('message', this.handleMessage);
  },

  methods: {
    getIframeContentWindow(): Window | null | undefined {
      return this.$el.querySelector('iframe')?.contentWindow;
    },

    handleMessage(message: {
      source: Window | MessagePort | ServiceWorker | null;
      data: IframeMessage;
    }): void {
      switch (message.data.type) {
        case 'stylebotCodeEditorLoaded':
          this.handleIframeLoaded();
          break;

        case 'stylebotCodeEditorCssUpdated':
          this.handleIframeCssUpdate(message.data.css);
          break;

      }
    },

    handleIframeLoaded(): void {
      this.sendCss(this.autofocus);
    },

    sendCss(focus: boolean): void {
      const message: ParentUpdateCssMessage = {
        css: this.css,
        type: 'stylebotCssUpdate',
        focus,
      };

      const contentWindow = this.getIframeContentWindow();

      if (!contentWindow) {
        return;
      }

      this.iframeCss = this.css;
      contentWindow.postMessage(message, chrome.runtime.getURL('*'));
    },

    handleIframeCssUpdate(css: string): void {
      this.iframeCss = css;
      this.$emit('update', css);
    },
  },
});
</script>

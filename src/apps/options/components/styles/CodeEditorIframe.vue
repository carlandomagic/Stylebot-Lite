<template>
  <div class="stylebot-code-editor-iframe" :class="{ ready }">
    <iframe ref="iframe" :src="src" />
    <span ref="exit" class="exit" tabindex="-1" />
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import type {
  IframeMessage,
  ParentThemeUpdateMessage,
} from '@stylebot/code-editor';
import { resolveAppearance, getSystemPreference } from '@stylebot/utils';
import type { StylebotAppearance } from '@stylebot/types';

export default Vue.extend({
  name: 'CodeEditorIframe',

  data(): {
    src: string;
    ready: boolean;
    systemPreference: 'light' | 'dark';
    mql: MediaQueryList | null;
  } {
    const appearance = this.$store.state.options?.appearance ?? 'system';
    const theme = resolveAppearance(appearance, getSystemPreference());

    return {
      src: chrome.runtime.getURL(
        `code-editor/iframe/index.html?theme=${theme}`
      ),
      ready: false,
      systemPreference: getSystemPreference(),
      mql: null,
    };
  },

  computed: {
    appearance(): StylebotAppearance {
      return this.$store.state.options?.appearance ?? 'system';
    },

    resolvedTheme(): 'light' | 'dark' {
      return resolveAppearance(this.appearance, this.systemPreference);
    },
  },

  watch: {
    resolvedTheme(theme: 'light' | 'dark') {
      this.postTheme(theme);
    },
  },

  created() {
    window.addEventListener('message', this.handleMessage);
  },

  mounted() {
    this.mql = window.matchMedia('(prefers-color-scheme: dark)');
    this.mql.addEventListener('change', this.onSystemThemeChange);
  },

  beforeDestroy() {
    window.removeEventListener('message', this.handleMessage);
    this.mql?.removeEventListener('change', this.onSystemThemeChange);
  },

  methods: {
    onSystemThemeChange(event: MediaQueryListEvent): void {
      this.systemPreference = event.matches ? 'dark' : 'light';
    },

    handleMessage(message: { data: IframeMessage }): void {
      if (message.data.type === 'stylebotCodeEditorLoaded') {
        this.ready = true;
        this.postTheme(this.resolvedTheme);
      } else if (message.data.type === 'stylebotEscapePressed') {
        (this.$refs.exit as HTMLElement).focus();
      }
    },

    postTheme(theme: 'light' | 'dark'): void {
      const message: ParentThemeUpdateMessage = {
        type: 'stylebotThemeUpdate',
        theme,
      };

      (this.$refs.iframe as HTMLIFrameElement).contentWindow?.postMessage(
        message,
        '*'
      );
    },
  },
});
</script>

<style lang="scss">
.stylebot-code-editor-iframe {
  height: 100%;
  position: relative;

  iframe {
    width: 100%;
    height: 100%;
    border: none;
    position: relative;
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  &.ready iframe {
    opacity: 1;
  }

  .exit {
    position: absolute;
    inset: 0;
    pointer-events: none;

    @include focus-ring;
  }
}
</style>

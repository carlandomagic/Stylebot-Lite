<template>
  <the-stylebot-resizer>
    <div class="stylebot-content">
      <the-header />

      <div
        class="stylebot-body"
        :class="{ 'stable-gutter': mode === 'basic' }"
        :style="colorPickerVisible ? 'pointer-events: none' : ''"
      >
        <the-basic-editor v-if="mode === 'basic'" />

        <!-- Stays mounted (just hidden) once opened — Monaco is too expensive to reload on every mode switch. -->
        <the-code-editor v-if="codeEditorMounted" v-show="mode === 'code'" />
      </div>
    </div>
  </the-stylebot-resizer>
</template>

<script lang="ts">
import Vue from 'vue';

import TheHeader from './TheHeader.vue';
import TheCodeEditor from './TheCodeEditor.vue';
import TheBasicEditor from './TheBasicEditor.vue';
import TheStylebotResizer from './TheStylebotResizer.vue';

import type { StylebotEditingMode } from '@stylebot/types';

export default Vue.extend({
  name: 'TheStylebot',

  components: {
    TheHeader,
    TheBasicEditor,
    TheCodeEditor,
    TheStylebotResizer,
  },

  data(): { codeEditorMounted: boolean } {
    return {
      codeEditorMounted: false,
    };
  },

  computed: {
    mode(): StylebotEditingMode {
      return this.$store.state.options.mode;
    },

    colorPickerVisible(): boolean {
      return this.$store.state.colorPickerVisible;
    },

  },

  watch: {
    mode: {
      immediate: true,
      handler(mode: StylebotEditingMode): void {
        if (mode === 'code') {
          this.codeEditorMounted = true;
        }
      },
    },
  },

});
</script>

<style lang="scss">
.stylebot {
  --panel-gutter: 8px;

  top: 0;
  padding: 0;
  color: var(--text-primary);
  line-height: 20px;
  background: var(--panel-surface);
}

.stylebot-content {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  overflow: hidden;
  border-radius: inherit;
}

.stylebot-body {
  box-sizing: border-box;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;

  &.stable-gutter {
    --scrollbar-gutter: 8px;

    scrollbar-gutter: stable;
    background: var(--tab-surface);
  }

  @include thin-scrollbar;
}
</style>

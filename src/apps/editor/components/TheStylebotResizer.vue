<template>
  <div
    class="stylebot stylebot-docked"
    :class="[
      placement,
      { 'stylebot-resizing': busy, 'stylebot-capturing': capturing },
    ]"
    :style="panelStyle"
  >
    <slot></slot>

    <panel-resize-handles
      :height="height"
      :min="minHeight"
      :max="maxHeight"
      @start="onHeightStart"
      @preview="previewHeight = $event"
      @change="saveHeight"
    />

    <panel-width-edge
      :width="width"
      :min="minWidth"
      :max="maxWidth"
      :side="placement === 'right' ? 'left' : 'right'"
      @start="onWidthStart"
      @preview="previewWidth = $event"
      @change="saveWidth"
      @reset="saveWidth(defaultWidth)"
    />
  </div>
</template>

<script lang="ts">
import Vue from 'vue';

import { defaultOptions } from '@stylebot/settings';
import type { StylebotLayout } from '@stylebot/types';

import PanelResizeHandles from './panel/PanelResizeHandles.vue';
import PanelWidthEdge from './panel/PanelWidthEdge.vue';
import { reservePageSpace } from './panel/page-layout';

const MARGIN = 12;
const MIN_WIDTH = 360;
const MIN_HEIGHT = 280;
const MAX_WIDTH_RATIO = 0.6;

type Viewport = { width: number; height: number };

export default Vue.extend({
  name: 'TheStylebotResizer',

  components: {
    PanelResizeHandles,
    PanelWidthEdge,
  },

  data(): {
    viewport: Viewport;
    previewWidth: number | null;
    previewHeight: number | null;
  } {
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      previewWidth: null,
      previewHeight: null,
    };
  },

  computed: {
    layout(): StylebotLayout {
      return this.$store.state.options.layout;
    },

    visible(): boolean {
      return this.$store.state.visible;
    },

    capturing(): boolean {
      return this.$store.state.capturing;
    },

    busy(): boolean {
      return this.previewWidth !== null || this.previewHeight !== null;
    },

    placement(): 'left' | 'right' {
      return this.layout.dockLocation === 'left' ? 'left' : 'right';
    },

    panelStyle(): Record<string, string> {
      return {
        width: \`\${this.width}px\`,
        height: \`\${this.height}px\`,
      };
    },

    defaultWidth(): number {
      return defaultOptions.layout.width;
    },

    defaultHeight(): number {
      return this.maxHeight;
    },

    minWidth(): number {
      const minimum = this.viewport.width <= 600 ? 240 : MIN_WIDTH;

      return Math.min(minimum, Math.max(1, this.viewport.width - MARGIN * 2));
    },

    maxWidth(): number {
      if (this.viewport.width <= 600) {
        return Math.max(this.minWidth, this.viewport.width - MARGIN * 2);
      }

      return Math.max(
        this.minWidth,
        Math.round(this.viewport.width * MAX_WIDTH_RATIO) - MARGIN * 2
      );
    },

    minHeight(): number {
      return Math.min(MIN_HEIGHT, this.maxHeight);
    },

    maxHeight(): number {
      return Math.max(1, this.viewport.height - MARGIN * 2);
    },

    width(): number {
      return this.clampWidth(this.previewWidth ?? this.layout.width);
    },

    height(): number {
      return this.clampHeight(
        this.previewHeight ?? this.layout.height ?? this.defaultHeight
      );
    },
  },

  watch: {
    layout() {
      this.adjustPageLayout();
    },

    width() {
      this.adjustPageLayout();
    },

    capturing() {
      this.adjustPageLayout();
    },
  },

  created() {
    this.adjustPageLayout();
    window.addEventListener('resize', this.onWindowResize);
  },

  destroyed() {
    this.adjustPageLayout();
    window.removeEventListener('resize', this.onWindowResize);
  },

  methods: {
    onHeightStart(): void {
      this.$store.commit('setInspecting', false);
    },

    onWidthStart(): void {
      this.$store.commit('setInspecting', false);
    },

    clampWidth(width: number): number {
      return Math.min(
        Math.max(Math.round(width), this.minWidth),
        this.maxWidth
      );
    },

    clampHeight(height: number): number {
      return Math.min(
        Math.max(Math.round(height), this.minHeight),
        this.maxHeight
      );
    },

    saveWidth(width: number): void {
      const layout = {
        ...this.layout,
        width: this.clampWidth(width),
      };

      this.$store.dispatch('setLayout', layout).finally(() => {
        this.previewWidth = null;
      });
    },

    saveHeight(height: number): void {
      const layout = {
        ...this.layout,
        height: this.clampHeight(height),
      };

      this.$store.dispatch('setLayout', layout).finally(() => {
        this.previewHeight = null;
      });
    },

    onWindowResize(): void {
      this.viewport = { width: window.innerWidth, height: window.innerHeight };
      this.adjustPageLayout();
    },

    adjustPageLayout(): void {
      const reserve =
        this.layout.adjustPageLayout && this.visible && !this.capturing;

      reservePageSpace(
        reserve ? this.placement : null,
        this.width + MARGIN
      );
    },
  },
});
</script>

<style lang="scss">
.stylebot {
  &.stylebot-docked {
    position: fixed;
    box-sizing: border-box;
    top: 12px;
    bottom: auto;
    z-index: 100000000;
    border: 1px solid var(--panel-border);
    border-radius: 14px;
    box-shadow: var(--panel-shadow);
    transition: transform 0.22s ease;

    &.left {
      left: 12px;
    }

    &.right {
      right: 12px;
    }
  }

  &.stylebot-capturing {
    &.right {
      transform: translateX(calc(100% + 64px));
    }

    &.left {
      transform: translateX(calc(-100% - 64px));
    }
  }

  &.stylebot-resizing {
    user-select: none;

    .stylebot-content {
      pointer-events: none;
    }
  }
}
</style>

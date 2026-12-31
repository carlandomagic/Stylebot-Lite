<template>
  <div
    class="height-edge"
    role="separator"
    tabindex="0"
    aria-orientation="horizontal"
    :aria-label="t('resize_the_panel')"
    :aria-valuenow="height"
    :aria-valuemin="min"
    :aria-valuemax="max"
    @pointerdown.stop="onPointerDown"
    @pointermove.stop="onPointerMove"
    @pointerup.stop="onPointerUp"
    @pointercancel.stop="onPointerUp"
    @lostpointercapture.stop="onPointerUp"
    @keydown="onKeydown"
  ></div>
</template>

<script lang="ts">
import Vue from 'vue';

const DRAG_THRESHOLD = 4;
const KEYBOARD_STEP = 16;

type Press = { y: number; height: number; resizing: boolean };

export default Vue.extend({
  name: 'PanelResizeHandles',

  props: {
    height: {
      type: Number,
      required: true,
    },
    min: {
      type: Number,
      required: true,
    },
    max: {
      type: Number,
      required: true,
    },
  },

  data(): { press: Press | null; latest: number } {
    return { press: null, latest: 0 };
  },

  methods: {
    onPointerDown(event: PointerEvent): void {
      if (event.button !== 0) {
        return;
      }

      event.preventDefault();
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      this.press = {
        y: event.clientY,
        height: this.height,
        resizing: false,
      };
      this.latest = this.height;
    },

    onPointerMove(event: PointerEvent): void {
      const { press } = this;
      if (!press) {
        return;
      }

      if (!(event.buttons & 1)) {
        this.onPointerUp();

        return;
      }

      const delta = event.clientY - press.y;

      if (!press.resizing) {
        if (Math.abs(delta) < DRAG_THRESHOLD) {
          return;
        }

        press.resizing = true;
        this.$emit('start');
      }

      this.latest = Math.min(
        this.max,
        Math.max(this.min, Math.round(press.height + delta))
      );
      this.$emit('preview', this.latest);
    },

    onPointerUp(): void {
      const { press } = this;
      if (!press) {
        return;
      }

      this.press = null;

      if (press.resizing) {
        this.$emit('change', this.latest);
      }
    },

    onKeydown(event: KeyboardEvent): void {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const grows = event.key === 'ArrowDown';
      this.$emit(
        'change',
        Math.min(
          this.max,
          Math.max(
            this.min,
            this.height + (grows ? KEYBOARD_STEP : -KEYBOARD_STEP)
          )
        )
      );
    },
  },
});
</script>

<style lang="scss" scoped>
.height-edge {
  position: absolute;
  right: 14px;
  bottom: -5px;
  left: 14px;
  height: 10px;
  cursor: ns-resize;
  touch-action: none;
  z-index: 2;
  outline: none;

  &::after {
    position: absolute;
    right: 0;
    bottom: 4px;
    left: 0;
    height: 2px;
    background: var(--accent);
    border-radius: 1px;
    opacity: 0;
    content: '';
  }

  &:focus-visible::after {
    opacity: 1;
  }
}
</style>

<template>
  <div class="mode-actions">
    <s-tabs ref="tabs" :value="mode" :tabs="tabs" @change="setMode" />
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import { STabs } from '@stylebot/components';

export default Vue.extend({
  name: 'TheEditorModeActions',

  components: {
    STabs,
  },

  computed: {
    mode(): string {
      return this.$store.state.options.mode;
    },

    readability(): boolean {
      return this.$store.getters.readabilityActive;
    },

    tabs(): Array<{
      value: string;
      label: string;
      title: string;
      disabled: boolean;
    }> {
      return [
        {
          value: 'basic',
          label: this.t('basic_mode'),
          title: this.t('basic_mode_description'),
          disabled: this.readability,
        },
        {
          value: 'code',
          label: this.t('code_mode'),
          title: this.t('code_mode_description'),
          disabled: this.readability,
        },
      ];
    },
  },

  methods: {
    setMode(mode: string): void {
      this.$store.dispatch('setMode', mode);
    },
  },
});
</script>

<style lang="scss" scoped>
.mode-actions {
  margin-top: 4px;
  margin-bottom: -1px;
}

.mode-actions .tabs {
  margin: 0 var(--panel-gutter);
}

.mode-actions ::v-deep .tab {
  padding: 5px 6px 7px;
  font-size: 13px;
}
</style>

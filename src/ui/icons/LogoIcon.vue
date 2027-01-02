<template>
  <img :src="logoIcon" :width="size" :height="size" alt="Stylebot" />
</template>

<script lang="ts">
import Vue from 'vue';

export default Vue.extend({
  name: 'LogoIcon',
  props: {
    size: {
      type: Number,
      default: 28,
    },
  },
  data() {
    const runtime = typeof chrome !== 'undefined' ? chrome.runtime : undefined;
    const logoIcon =
      runtime && typeof runtime.getURL === 'function'
        ? runtime.getURL('img/icon128.png')
        : '/img/icon128.png';

    return { logoIcon };
  },
});
</script>

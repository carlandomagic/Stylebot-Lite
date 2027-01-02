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
    return { logoIcon: chrome.runtime.getURL('img/icon128.png') };
  },
});
</script>

<template>
  <img :src="logoIcon" :width="size" :height="size" alt="Stylebot" />
</template>

<script lang="ts">
import Vue from 'vue';
import logoIcon from '../../assets/icon/icon128.png';

export default Vue.extend({
  name: 'LogoIcon',
  props: {
    size: {
      type: Number,
      default: 28,
    },
  },
  data() {
    return { logoIcon };
  },
});
</script>

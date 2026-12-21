<template>
  <q-badge class="status-badge" :class="color">{{ status }}</q-badge>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ status: { type: String, required: true } })
const color = computed(
  () =>
    ({
      Опубликовано: 'status-published',
      Запланировано: 'status-scheduled',
      Черновик: 'status-draft',
    })[props.status],
)
</script>

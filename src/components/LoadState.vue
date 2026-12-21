<template>
  <div v-if="loading" class="surface row items-center q-gutter-sm q-pa-lg" role="status">
    <q-spinner color="primary" size="24px" aria-hidden="true" />
    <span>Загрузка публикаций…</span>
  </div>
  <q-banner v-else-if="error" class="surface text-negative" role="alert">
    {{ error }}
    <template #action>
      <q-btn flat no-caps color="primary" label="Повторить" @click="$emit('retry')" />
    </template>
  </q-banner>
</template>

<script setup>
defineProps({
  loading: Boolean,
  error: { type: String, default: '' },
})
defineEmits(['retry'])
</script>

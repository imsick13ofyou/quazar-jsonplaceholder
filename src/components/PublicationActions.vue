<template>
  <div class="row items-center no-wrap publication-actions">
    <q-btn
      flat
      round
      color="primary"
      icon="visibility"
      :aria-label="'Просмотреть: ' + publication.title"
      title="Просмотреть"
      :to="{ name: 'publication', params: { id: publication.id } }"
    />
    <q-btn
      flat
      round
      color="primary"
      icon="edit"
      :aria-label="'Редактировать: ' + publication.title"
      title="Редактировать"
      :disable="disabled"
      @click="$emit('edit', publication)"
    />
    <q-btn
      flat
      round
      color="negative"
      icon="delete_outline"
      :aria-label="'Удалить: ' + publication.title"
      title="Удалить"
      :disable="disabled"
      @click="$emit('remove', publication)"
    />
  </div>
</template>

<script setup>
defineProps({
  publication: { type: Object, required: true },
  disabled: Boolean,
})
defineEmits(['edit', 'remove'])
</script>

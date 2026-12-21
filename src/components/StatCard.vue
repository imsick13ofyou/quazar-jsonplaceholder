<template>
  <q-card flat class="surface stat-card">
    <q-card-section class="row items-start justify-between no-wrap">
      <div>
        <div class="muted">{{ label }}</div>
        <div class="stat-value">{{ count }}</div>
      </div>
      <q-icon :name="icon" size="24px" color="primary" aria-hidden="true" />
    </q-card-section>
  </q-card>
</template>

<script setup>
defineProps({
  label: { type: String, required: true },
  count: { type: Number, required: true },
  icon: { type: String, required: true },
})
</script>

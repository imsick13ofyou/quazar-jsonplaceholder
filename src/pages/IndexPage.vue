<template>
  <q-page class="editor-page">
    <div class="page-heading row items-start justify-between">
      <div>
        <h1>Главная</h1>
        <p class="muted q-mb-none">Обзор публикаций</p>
      </div>
      <q-btn
        unelevated
        no-caps
        color="primary"
        icon-right="arrow_forward"
        label="К публикациям"
        :to="{ name: 'publications' }"
      />
    </div>
    <LoadState
      v-if="loading || error || !loaded"
      :loading="loading"
      :error="error"
      @retry="reload"
    />
    <div v-else class="row q-col-gutter-md" aria-label="Статистика публикаций">
      <div v-for="stat in stats" :key="stat.label" class="col-12 col-sm-6 col-lg-3">
        <StatCard v-bind="stat" />
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { usePublicationsStore } from '../stores/publications.js'
import LoadState from '../components/LoadState.vue'
import StatCard from '../components/StatCard.vue'

const store = usePublicationsStore()
const { loading, error, loaded, totalCount, publishedCount, draftCount, scheduledCount } =
  storeToRefs(store)
const stats = computed(() => [
  { label: 'Всего публикаций', count: totalCount.value, icon: 'article' },
  { label: 'Опубликовано', count: publishedCount.value, icon: 'check_circle_outline' },
  { label: 'Черновики', count: draftCount.value, icon: 'edit_note' },
  { label: 'Запланировано', count: scheduledCount.value, icon: 'schedule' },
])
function reload() {
  store.load().catch(() => {})
}
reload()
</script>

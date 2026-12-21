<template>
  <q-page class="editor-page article-page">
    <q-btn
      flat
      no-caps
      color="primary"
      icon="arrow_back"
      label="Назад к списку"
      :to="{ name: 'publications' }"
      class="q-mb-lg"
    />
    <LoadState v-if="loading || error" :loading="loading" :error="error" @retry="reload" />
    <template v-else-if="publication">
      <div class="page-heading row items-start justify-between">
        <div class="col">
          <PublicationStatus :status="publication.status" />
          <h1 class="article-title q-mt-sm">{{ publication.title }}</h1>
        </div>
        <q-btn
          outline
          no-caps
          color="primary"
          icon="edit"
          label="Редактировать"
          :disable="saving"
          @click="openEditor(publication)"
        />
      </div>
      <q-card flat class="surface">
        <q-card-section class="q-pa-lg">
          <dl class="article-meta">
            <div>
              <dt>Автор</dt>
              <dd>{{ authorNames[publication.authorId] || 'Автор не найден' }}</dd>
            </div>
            <div>
              <dt>Категория</dt>
              <dd>{{ publication.category }}</dd>
            </div>
            <div>
              <dt>Дата публикации</dt>
              <dd>
                {{
                  publication.publishedAt
                    ? date.formatDate(publication.publishedAt, 'DD.MM.YYYY')
                    : '—'
                }}
              </dd>
            </div>
            <div>
              <dt>Время чтения</dt>
              <dd>{{ publication.readingTime }} мин</dd>
            </div>
          </dl>
          <q-separator class="q-my-lg" />
          <article class="article-content">{{ publication.content }}</article>
        </q-card-section>
      </q-card>
    </template>
    <q-banner v-else class="surface" role="status"
      >Публикация не найдена или была удалена.</q-banner
    >
    <PublicationDialog v-model="editorOpen" :publication="editingPublication" />
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute } from 'vue-router'
import { date } from 'quasar'
import { usePublicationsStore } from '../stores/publications.js'
import { usePublicationEditor } from '../composables/usePublicationEditor.js'
import LoadState from '../components/LoadState.vue'
import PublicationStatus from '../components/PublicationStatus.vue'
import PublicationDialog from '../components/PublicationDialog.vue'

const route = useRoute()
const store = usePublicationsStore()
const { authorNames, saving } = storeToRefs(store)
const { editorOpen, editingPublication, openEditor } = usePublicationEditor()
const loading = ref(true)
const error = ref('')
const missing = ref(false)
const publication = computed(() => (missing.value ? null : store.findPublication(route.params.id)))
let requestId = 0

async function reload() {
  const current = ++requestId
  loading.value = true
  error.value = ''
  missing.value = false
  try {
    const item = await store.loadPublication(route.params.id)
    if (current === requestId) missing.value = !item
  } catch (failure) {
    if (current === requestId) {
      if (failure.response?.status === 404) missing.value = true
      else
        error.value = 'Не удалось загрузить публикацию. Проверьте подключение и повторите попытку.'
    }
  } finally {
    if (current === requestId) loading.value = false
  }
}
watch(
  () => route.params.id,
  () => {
    editorOpen.value = false
    reload()
  },
  { immediate: true },
)
</script>

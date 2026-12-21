<template>
  <q-page class="editor-page">
    <div class="page-heading row items-start justify-between">
      <div>
        <h1>Публикации</h1>
        <p class="muted q-mb-none" v-if="loaded">Всего материалов: {{ publications.length }}</p>
      </div>
      <q-btn
        unelevated
        no-caps
        color="primary"
        icon="add"
        label="Добавить публикацию"
        :disable="!loaded || saving"
        @click="openEditor()"
      />
    </div>
    <LoadState
      v-if="loading || error || !loaded"
      :loading="loading"
      :error="error"
      @retry="reload"
    />
    <q-table
      v-else
      v-model:pagination="pagination"
      :rows="filteredPublications"
      :columns="columns"
      row-key="id"
      flat
      class="surface publication-table"
      :grid="$q.screen.lt.md"
      :rows-per-page-options="[10, 20, 50]"
      :loading="saving && !editorOpen"
      loading-label="Выполняется запрос…"
      :no-data-label="
        publications.length
          ? 'Публикации не найдены. Измените запрос.'
          : 'Публикаций пока нет. Добавьте первую.'
      "
    >
      <template #top>
        <q-input
          v-model="search"
          outlined
          dense
          clearable
          label="Поиск по заголовку"
          class="publication-search"
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <div v-if="$q.screen.lt.md" class="row items-center no-wrap mobile-sort">
          <q-select
            v-model="pagination.sortBy"
            :options="sortOptions"
            outlined
            dense
            emit-value
            map-options
            label="Сортировка"
            class="col"
          />
          <q-btn
            flat
            round
            color="primary"
            :icon="pagination.descending ? 'arrow_downward' : 'arrow_upward'"
            :aria-label="pagination.descending ? 'По убыванию' : 'По возрастанию'"
            @click="pagination.descending = !pagination.descending"
          />
        </div>
      </template>
      <template #loading>
        <q-inner-loading
          :showing="saving && !editorOpen"
          color="primary"
          label="Выполняется запрос…"
          role="status"
        />
      </template>
      <template #body-cell-title="cell">
        <q-td :props="cell"
          ><router-link
            class="publication-title-link"
            :to="{ name: 'publication', params: { id: cell.row.id } }"
            >{{ cell.value }}</router-link
          ></q-td
        >
      </template>
      <template #body-cell-status="cell">
        <q-td :props="cell"><PublicationStatus :status="cell.value" /></q-td>
      </template>
      <template #body-cell-actions="cell">
        <q-td :props="cell"
          ><PublicationActions
            :publication="cell.row"
            :disabled="saving"
            @edit="openEditor"
            @remove="confirmDelete"
        /></q-td>
      </template>
      <template #item="cell">
        <div class="col-12 col-sm-6 q-pa-sm">
          <q-card flat class="surface publication-card">
            <q-card-section>
              <PublicationStatus :status="cell.row.status" />
              <h2 class="publication-card-title">
                <router-link
                  class="publication-title-link"
                  :to="{ name: 'publication', params: { id: cell.row.id } }"
                  >{{ cell.row.title }}</router-link
                >
              </h2>
              <div class="muted">{{ authorNames[cell.row.authorId] || 'Автор не найден' }}</div>
              <div class="muted q-mt-sm">
                {{ cell.row.category }} · {{ formatDate(cell.row.publishedAt) }} ·
                {{ cell.row.readingTime }} мин
              </div>
            </q-card-section>
            <q-separator />
            <q-card-actions align="right"
              ><PublicationActions
                :publication="cell.row"
                :disabled="saving"
                @edit="openEditor"
                @remove="confirmDelete"
            /></q-card-actions>
          </q-card>
        </div>
      </template>
    </q-table>
    <PublicationDialog v-model="editorOpen" :publication="editingPublication" />
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { date, useQuasar } from 'quasar'
import { usePublicationsStore } from '../stores/publications.js'
import { usePublicationEditor } from '../composables/usePublicationEditor.js'
import LoadState from '../components/LoadState.vue'
import PublicationStatus from '../components/PublicationStatus.vue'
import PublicationActions from '../components/PublicationActions.vue'
import PublicationDialog from '../components/PublicationDialog.vue'

const $q = useQuasar()
const store = usePublicationsStore()
const { publications, authorNames, loading, error, loaded, saving } = storeToRefs(store)
const { editorOpen, editingPublication, openEditor } = usePublicationEditor()
const search = ref('')
const pagination = ref({ sortBy: 'title', descending: false, page: 1, rowsPerPage: 10 })
const formatDate = (value) => (value ? date.formatDate(value, 'DD.MM.YYYY') : '—')
const columns = [
  {
    name: 'title',
    label: 'Заголовок',
    field: 'title',
    align: 'left',
    sortable: true,
    classes: 'title-cell',
  },
  {
    name: 'author',
    label: 'Автор',
    field: (row) => authorNames.value[row.authorId] || 'Автор не найден',
    align: 'left',
    sortable: true,
    classes: 'author-cell',
  },
  { name: 'category', label: 'Категория', field: 'category', align: 'left', sortable: true },
  { name: 'status', label: 'Статус', field: 'status', align: 'left', sortable: true },
  {
    name: 'publishedAt',
    label: 'Дата публикации',
    field: 'publishedAt',
    align: 'left',
    sortable: true,
    format: formatDate,
  },
  {
    name: 'readingTime',
    label: 'Время чтения',
    field: 'readingTime',
    align: 'right',
    sortable: true,
    format: (value) => value + ' мин',
  },
  { name: 'actions', label: 'Действия', field: 'id', align: 'right' },
]
const sortOptions = columns
  .filter((column) => column.sortable)
  .map(({ label, name }) => ({ label, value: name }))
const filteredPublications = computed(() => {
  const query = (search.value || '').trim().toLocaleLowerCase('ru')
  return publications.value.filter((item) => item.title.toLocaleLowerCase('ru').includes(query))
})
watch(search, () => {
  pagination.value.page = 1
})
function reload() {
  store.load().catch(() => {})
}
reload()

function confirmDelete(publication) {
  $q.dialog({
    title: 'Удалить публикацию?',
    message: publication.title,
    cancel: { label: 'Отмена', flat: true, noCaps: true },
    ok: { label: 'Удалить', color: 'negative', noCaps: true },
  }).onOk(async () => {
    try {
      await store.removePublication(publication.id)
      $q.notify({ type: 'positive', message: 'Публикация удалена.' })
    } catch {
      $q.notify({ type: 'negative', message: 'Не удалось удалить публикацию. Повторите попытку.' })
    }
  })
}
</script>

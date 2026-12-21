<template>
  <q-dialog
    :model-value="modelValue"
    :persistent="saving"
    aria-labelledby="publication-dialog-title"
    transition-show="fade"
    transition-hide="fade"
    :transition-duration="160"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <q-card class="surface publication-dialog">
      <q-card-section class="q-pb-sm">
        <h2 id="publication-dialog-title" class="card-title">
          {{ publication ? 'Редактировать публикацию' : 'Добавить публикацию' }}
        </h2>
      </q-card-section>
      <q-form greedy @submit="submit">
        <q-card-section class="q-pt-sm">
          <q-input
            v-model="draft.title"
            autofocus
            outlined
            label="Заголовок"
            :rules="[required]"
            :disable="saving"
            aria-required="true"
          />
          <q-input
            v-model="draft.content"
            outlined
            type="textarea"
            label="Содержание"
            :rules="[required]"
            :disable="saving"
            aria-required="true"
          />
          <div class="row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <q-select
                v-model="draft.authorId"
                outlined
                :options="authors"
                option-value="id"
                option-label="name"
                emit-value
                map-options
                label="Автор"
                :rules="[required]"
                :disable="saving"
                aria-required="true"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-select
                v-model="draft.category"
                outlined
                :options="categories"
                label="Категория"
                :rules="[required]"
                :disable="saving"
                aria-required="true"
              />
            </div>
          </div>
          <fieldset class="status-field q-mb-md">
            <legend>Статус</legend>
            <q-option-group
              v-model="draft.status"
              :options="statusOptions"
              color="primary"
              inline
              :disable="saving"
            />
          </fieldset>
          <div class="row q-col-gutter-md">
            <div class="col-12 col-sm-7">
              <q-input
                v-model="draft.publishedAt"
                outlined
                clearable
                label="Дата публикации"
                placeholder="ГГГГ-ММ-ДД"
                :rules="[dateRule]"
                reactive-rules
                :disable="saving"
                :aria-required="draft.status !== 'Черновик'"
              >
                <template #append>
                  <q-btn
                    flat
                    round
                    icon="event"
                    color="primary"
                    aria-label="Выбрать дату публикации"
                    :disable="saving"
                  >
                    <q-popup-proxy cover transition-show="fade" transition-hide="fade">
                      <q-date v-model="draft.publishedAt" mask="YYYY-MM-DD" :options="dateOptions">
                        <div class="row justify-end">
                          <q-btn v-close-popup flat no-caps color="primary" label="Готово" />
                        </div>
                      </q-date>
                    </q-popup-proxy>
                  </q-btn>
                </template>
              </q-input>
            </div>
            <div class="col-12 col-sm-5">
              <q-input
                v-model="draft.readingTime"
                outlined
                type="number"
                min="1"
                step="1"
                label="Время чтения, мин"
                :rules="[readingRule]"
                :disable="saving"
                aria-required="true"
              />
            </div>
          </div>
          <q-banner v-if="saveError" class="text-negative" role="alert">{{ saveError }}</q-banner>
          <p v-if="saving" class="muted q-mb-none" role="status">Сохранение публикации…</p>
        </q-card-section>
        <q-card-actions align="right" class="q-px-md q-pb-md">
          <q-btn
            flat
            no-caps
            color="primary"
            label="Отмена"
            :disable="saving"
            @click="$emit('update:modelValue', false)"
          />
          <q-btn
            unelevated
            no-caps
            type="submit"
            color="primary"
            label="Сохранить"
            :loading="saving"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { date, useQuasar } from 'quasar'
import { categories, statuses, usePublicationsStore } from '../stores/publications.js'

const props = defineProps({
  modelValue: { type: Boolean, required: true },
  publication: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue', 'saved'])
const store = usePublicationsStore()
const { authors, saving } = storeToRefs(store)
const $q = useQuasar()
const draft = ref({})
const saveError = ref('')
const statusOptions = statuses.map((status) => ({ label: status, value: status }))
const required = (value) => Boolean(String(value ?? '').trim()) || 'Заполните поле.'
const readingRule = (value) =>
  (Number.isInteger(Number(value)) && Number(value) > 0) || 'Введите целое число больше нуля.'
const today = () => date.formatDate(new Date(), 'YYYY-MM-DD')
const dateRule = computed(() => {
  const status = draft.value.status
  return (value) => {
    if (!value) return status === 'Черновик' || 'Укажите дату публикации.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || date.formatDate(value, 'YYYY-MM-DD') !== value)
      return 'Введите корректную дату.'
    return status !== 'Запланировано' || value > today() || 'Дата должна быть в будущем.'
  }
})

function dateOptions(value) {
  return draft.value.status !== 'Запланировано' || value.replaceAll('/', '-') > today()
}

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    draft.value = props.publication
      ? { ...props.publication }
      : {
          title: '',
          content: '',
          authorId: null,
          category: null,
          status: 'Черновик',
          publishedAt: null,
          readingTime: 1,
        }
    saveError.value = ''
  },
  { immediate: true },
)

async function submit() {
  if (saving.value) return
  saveError.value = ''
  const { title, content, authorId, category, status, publishedAt, readingTime } = draft.value
  try {
    const item = await store.savePublication(
      {
        title: title.trim(),
        content: content.trim(),
        authorId,
        category,
        status,
        publishedAt: publishedAt || null,
        readingTime: Number(readingTime),
      },
      props.publication?.id,
    )
    $q.notify({
      type: 'positive',
      message: props.publication ? 'Публикация обновлена.' : 'Публикация добавлена.',
    })
    emit('saved', item)
    emit('update:modelValue', false)
  } catch {
    saveError.value = 'Не удалось сохранить публикацию. Проверьте подключение и повторите попытку.'
    $q.notify({ type: 'negative', message: 'Не удалось сохранить публикацию.' })
  }
}
</script>

<style scoped>
.publication-dialog {
  width: 720px;
  max-width: 100%;
}
.status-field {
  min-width: 0;
  border: 0;
  padding: 0;
  margin-inline: 0;
}
.status-field legend {
  color: var(--muted);
  font-weight: 600;
  margin-bottom: 4px;
}
</style>

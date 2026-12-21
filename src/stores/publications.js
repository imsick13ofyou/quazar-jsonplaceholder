import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { uid } from 'quasar'
import * as posts from '../services/publications.js'
import { getAuthors } from '../services/authors.js'

export const categories = ['Технологии', 'Дизайн', 'Бизнес', 'Образование']
export const statuses = ['Черновик', 'Запланировано', 'Опубликовано']

function mapPost(post) {
  const status = statuses[post.id % 3]
  const day = String((post.id % 28) + 1).padStart(2, '0')
  const year = status === 'Запланировано' ? new Date().getFullYear() + 1 : 2025
  return {
    id: String(post.id),
    remoteId: post.id,
    title: post.title,
    content: post.body,
    authorId: post.userId,
    category: categories[Math.floor(post.id / 3) % categories.length],
    status,
    publishedAt: status === 'Черновик' ? null : `${year}-06-${day}`,
    readingTime: 2 + (post.id % 7),
  }
}

export const usePublicationsStore = defineStore('publications', () => {
  const publications = ref([])
  const authors = ref([])
  const loading = ref(false)
  const saving = ref(false)
  const loaded = ref(false)
  const error = ref('')
  const changed = new Set()
  const detailsLoaded = new Set()
  let pending

  const totalCount = computed(() => publications.value.length)
  const publishedCount = computed(
    () => publications.value.filter((item) => item.status === 'Опубликовано').length,
  )
  const draftCount = computed(
    () => publications.value.filter((item) => item.status === 'Черновик').length,
  )
  const scheduledCount = computed(
    () => publications.value.filter((item) => item.status === 'Запланировано').length,
  )
  const authorNames = computed(() =>
    Object.fromEntries(authors.value.map(({ id, name }) => [id, name])),
  )

  function load() {
    if (loaded.value) return Promise.resolve()
    if (pending) return pending
    loading.value = true
    error.value = ''
    pending = Promise.all([posts.getPosts(), getAuthors()])
      .then(([postData, authorData]) => {
        publications.value = postData.map(mapPost)
        authors.value = authorData.map(({ id, name }) => ({ id, name }))
        loaded.value = true
      })
      .catch(() => {
        error.value =
          'Не удалось загрузить публикации и авторов. Проверьте подключение к интернету и повторите попытку.'
        throw new Error(error.value)
      })
      .finally(() => {
        loading.value = false
        pending = undefined
      })
    return pending
  }

  function findPublication(id) {
    return publications.value.find((item) => item.id === String(id))
  }

  async function loadPublication(id) {
    await load()
    const item = findPublication(id)
    if (!item || item.remoteId === null || changed.has(item.id) || detailsLoaded.has(item.id))
      return item
    const post = await posts.getPost(item.remoteId)
    if (!changed.has(item.id) && findPublication(id) === item) {
      Object.assign(item, mapPost(post))
      detailsLoaded.add(item.id)
    }
    return findPublication(id)
  }

  async function savePublication(draft, id) {
    if (saving.value) throw new Error('Сохранение уже выполняется.')
    saving.value = true
    try {
      if (id === undefined) {
        const response = await posts.createPost(draft)
        const item = {
          ...draft,
          title: response.title,
          content: response.body,
          authorId: response.userId,
          id: 'local-' + uid(),
          remoteId: null,
        }
        publications.value.unshift(item)
        return item
      }
      const item = findPublication(id)
      if (!item) throw new Error('Публикация не найдена.')
      if (item.remoteId !== null) await posts.updatePost(item.remoteId, draft)
      Object.assign(item, draft)
      changed.add(item.id)
      return item
    } finally {
      saving.value = false
    }
  }

  async function removePublication(id) {
    if (saving.value) throw new Error('Запрос уже выполняется.')
    saving.value = true
    try {
      const item = findPublication(id)
      if (!item) return
      if (item.remoteId !== null) await posts.deletePost(item.remoteId)
      publications.value = publications.value.filter((publication) => publication.id !== item.id)
      changed.add(item.id)
    } finally {
      saving.value = false
    }
  }

  return {
    publications,
    authors,
    authorNames,
    loading,
    saving,
    loaded,
    error,
    totalCount,
    publishedCount,
    draftCount,
    scheduledCount,
    load,
    findPublication,
    loadPublication,
    savePublication,
    removePublication,
  }
})

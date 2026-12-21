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

function compareTitles(first, second, descending) {
  const order = first.title < second.title ? -1 : first.title > second.title ? 1 : 0
  if (order) return descending ? -order : order
  return (
    (first.remoteId ?? Infinity) - (second.remoteId ?? Infinity) ||
    first.id.localeCompare(second.id)
  )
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
  let authorsPending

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

  function findPublication(id) {
    return publications.value.find((item) => item.id === String(id))
  }

  function rememberPost(post) {
    const id = String(post.id)
    const existing = findPublication(id)
    if (changed.has(id)) return existing
    const mapped = mapPost(post)
    if (existing) {
      Object.assign(existing, mapped)
      return existing
    }
    publications.value.push(mapped)
    return findPublication(id)
  }

  function loadAuthors() {
    if (authors.value.length) return Promise.resolve()
    if (authorsPending) return authorsPending
    authorsPending = getAuthors()
      .then((data) => {
        authors.value = data.map(({ id, name }) => ({ id, name }))
      })
      .finally(() => {
        authorsPending = undefined
      })
    return authorsPending
  }

  function load() {
    if (loaded.value) return Promise.resolve()
    if (pending) return pending
    loading.value = true
    error.value = ''
    pending = Promise.all([posts.getPosts(), loadAuthors()])
      .then(([postData]) => {
        postData.forEach(rememberPost)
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

  function getLocalMatches(search) {
    const query = search.toLocaleLowerCase('ru')
    return publications.value.filter(
      (item) =>
        (item.remoteId === null || changed.has(item.id)) &&
        item.title.toLocaleLowerCase('ru').includes(query),
    )
  }

  async function loadPage(pagination, filter = '', signal) {
    await loadAuthors()
    const { page, rowsPerPage, sortBy, descending } = pagination
    const search = (filter || '').trim()
    const excludeIds = [...changed]
    const local = getLocalMatches(search)
    const offset = (page - 1) * rowsPerPage
    const options = { search, excludeIds, signal }

    if (sortBy === 'title') {
      // Local additions can shift the requested page by at most their count.
      const start = local.length ? Math.max(0, offset - local.length) : offset
      const range = local.length ? { start, end: offset + rowsPerPage } : { page, rowsPerPage }
      const result = await posts.getPostsPage({ ...options, ...range, descending })
      const remote = result.items.map(rememberPost).filter(Boolean)
      if (!local.length) return { rows: remote, total: result.total }
      const rows = [...remote, ...local].sort((a, b) => compareTitles(a, b, descending))
      return {
        rows: rows.slice(offset - start, offset - start + rowsPerPage),
        total: result.total + local.length,
      }
    }

    // JSONPlaceholder has no editorial metadata or author names on posts.
    const remote = (await posts.getPosts(options)).map(rememberPost).filter(Boolean)
    const getValue = (item) =>
      sortBy === 'author' ? authorNames.value[item.authorId] || '' : (item[sortBy] ?? '')
    const rows = [...remote, ...local].sort((a, b) => {
      const first = getValue(a)
      const second = getValue(b)
      const order =
        typeof first === 'number' && typeof second === 'number'
          ? first - second
          : String(first).localeCompare(String(second), 'ru')
      return descending ? -order : order
    })
    return { rows: rows.slice(offset, offset + rowsPerPage), total: rows.length }
  }

  async function loadPublication(id) {
    await loadAuthors()
    const key = String(id)
    const item = findPublication(key)
    if (item?.remoteId === null || changed.has(key) || detailsLoaded.has(key)) return item
    if (!/^[1-9]\d*$/.test(key)) return undefined
    const post = await posts.getPost(key)
    const publication = rememberPost(post)
    detailsLoaded.add(key)
    return publication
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
      if (item.remoteId !== null) {
        await posts.updatePost(item.remoteId, draft)
        changed.add(item.id)
      }
      Object.assign(item, draft)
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
      if (item.remoteId !== null) {
        await posts.deletePost(item.remoteId)
        changed.add(item.id)
      }
      publications.value = publications.value.filter((publication) => publication.id !== item.id)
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
    loadPage,
    findPublication,
    loadPublication,
    savePublication,
    removePublication,
  }
})

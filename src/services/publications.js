import { api } from './client.js'

function toPost(publication) {
  return {
    title: publication.title,
    body: publication.content,
    userId: publication.authorId,
    category: publication.category,
    status: publication.status,
    publishedAt: publication.publishedAt,
    readingTime: publication.readingTime,
  }
}

function filterParams(search = '', excludeIds = []) {
  const params = new URLSearchParams()
  if (search) params.set('title_like', search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  for (const id of excludeIds) params.append('id_ne', id)
  return params
}

export async function getPosts({ search, excludeIds, signal } = {}) {
  const params = filterParams(search, excludeIds)
  return (await api.get('/posts', { params, signal })).data
}

export async function getPostsPage({
  search,
  excludeIds,
  page,
  rowsPerPage,
  descending,
  start,
  end,
  signal,
}) {
  const params = filterParams(search, excludeIds)
  params.set('_sort', 'title,id')
  params.set('_order', descending ? 'desc,asc' : 'asc,asc')
  if (start === undefined) {
    params.set('_page', page)
    params.set('_limit', rowsPerPage)
  } else {
    params.set('_start', start)
    params.set('_end', end)
  }
  const response = await api.get('/posts', { params, signal })
  const total = Number(response.headers['x-total-count'])
  if (!Number.isInteger(total) || total < 0)
    throw new Error('Сервер не вернул количество публикаций.')
  return { items: response.data, total }
}

export const getPost = async (id) => (await api.get('/posts/' + encodeURIComponent(id))).data
export const createPost = async (publication) =>
  (await api.post('/posts', toPost(publication))).data
export const updatePost = async (id, publication) =>
  (await api.patch('/posts/' + encodeURIComponent(id), toPost(publication))).data
export const deletePost = async (id) => api.delete('/posts/' + encodeURIComponent(id))

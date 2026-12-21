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

export const getPosts = async () => (await api.get('/posts')).data
export const getPost = async (id) => (await api.get('/posts/' + encodeURIComponent(id))).data
export const createPost = async (publication) =>
  (await api.post('/posts', toPost(publication))).data
export const updatePost = async (id, publication) =>
  (await api.patch('/posts/' + encodeURIComponent(id), toPost(publication))).data
export const deletePost = async (id) => api.delete('/posts/' + encodeURIComponent(id))

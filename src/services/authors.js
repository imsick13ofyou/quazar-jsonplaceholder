import { api } from './client.js'

export const getAuthors = async () => (await api.get('/users')).data

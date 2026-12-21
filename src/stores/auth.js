import { defineStore } from 'pinia'
import { ref } from 'vue'

const key = 'editorial-authenticated'

export const useAuthStore = defineStore('auth', () => {
  const authenticated = ref(false)
  try {
    authenticated.value = localStorage.getItem(key) === 'true'
  } catch {
    // A session remains usable when browser storage is unavailable.
  }

  function login(username, password) {
    if (username !== 'editor' || password !== '12345') return false
    authenticated.value = true
    try {
      localStorage.setItem(key, 'true')
    } catch {
      // The current session is still authenticated.
    }
    return true
  }

  function logout() {
    authenticated.value = false
    try {
      localStorage.removeItem(key)
    } catch {
      // Authentication is cleared in memory.
    }
  }

  return { authenticated, login, logout }
})

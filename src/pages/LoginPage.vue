<template>
  <q-page class="editor-page login-page">
    <h1>Вход в редакцию</h1>
    <q-form greedy class="surface q-pa-lg q-mt-lg" @submit="submit">
      <q-input
        v-model.trim="username"
        outlined
        label="Логин"
        autocomplete="username"
        :rules="[required]"
        aria-required="true"
      />
      <q-input
        v-model="password"
        outlined
        label="Пароль"
        type="password"
        autocomplete="current-password"
        :rules="[required]"
        aria-required="true"
      />
      <q-banner v-if="error" class="text-negative q-mb-md" role="alert">{{ error }}</q-banner>
      <q-btn unelevated no-caps type="submit" color="primary" label="Войти" class="full-width" />
      <p class="muted q-mb-none q-mt-lg">Учебная учётная запись: editor / 12345.</p>
    </q-form>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const username = ref('')
const password = ref('')
const error = ref('')
const required = (value) => Boolean(value?.trim()) || 'Заполните поле.'

function submit() {
  if (!auth.login(username.value, password.value)) {
    error.value = 'Неверный логин или пароль.'
    return
  }
  const redirect = route.query.redirect
  const destination =
    typeof redirect === 'string' &&
    redirect.startsWith('/') &&
    !redirect.startsWith('//') &&
    router.resolve(redirect).meta.requiresAuth
      ? redirect
      : { name: 'home' }
  router.replace(destination)
}
</script>

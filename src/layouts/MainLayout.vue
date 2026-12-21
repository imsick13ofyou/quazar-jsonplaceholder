<template>
  <q-layout view="lHh Lpr lFf">
    <q-header bordered class="editor-header">
      <a href="#main-content" class="skip-link" @click.prevent="mainContent?.focus()"
        >Перейти к содержимому</a
      >
      <q-toolbar>
        <q-btn
          v-if="auth.authenticated"
          flat
          round
          icon="menu"
          aria-label="Меню навигации"
          aria-controls="navigation"
          :aria-expanded="drawerOpen"
          @click="drawerOpen = !drawerOpen"
        />
        <q-toolbar-title class="brand">
          <q-icon name="edit_note" size="30px" color="primary" />
          Редакция
        </q-toolbar-title>
        <q-btn
          v-if="auth.authenticated"
          flat
          no-caps
          color="primary"
          icon="logout"
          label="Выйти"
          @click="logout"
        />
      </q-toolbar>
    </q-header>
    <q-drawer
      v-if="auth.authenticated"
      v-model="drawerOpen"
      show-if-above
      bordered
      :width="224"
      :breakpoint="1100"
    >
      <nav id="navigation" aria-label="Основная навигация" class="q-pa-sm">
        <q-list>
          <q-item
            v-for="link in links"
            :key="link.name"
            :to="{ name: link.name }"
            exact
            active-class="nav-active"
            class="nav-link"
            :class="{ 'nav-active': link.name === 'publications' && route.name === 'publication' }"
          >
            <q-item-section avatar><q-icon :name="link.icon" /></q-item-section>
            <q-item-section>{{ link.label }}</q-item-section>
          </q-item>
        </q-list>
      </nav>
    </q-drawer>
    <q-page-container>
      <main id="main-content" ref="mainContent" tabindex="-1">
        <router-view />
      </main>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const drawerOpen = ref(false)
const mainContent = ref(null)
const links = [
  { name: 'home', label: 'Главная', icon: 'space_dashboard' },
  { name: 'publications', label: 'Публикации', icon: 'article' },
]

function logout() {
  auth.logout()
  drawerOpen.value = false
  router.replace({ name: 'login' })
}

watch(
  () => route.fullPath,
  () => mainContent.value?.focus(),
  { flush: 'post' },
)
</script>

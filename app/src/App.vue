<script setup>
import { computed } from 'vue'
import Auth from './components/auth.vue'
import Dashboard from './components/dashboard.vue'

// Déterminer quelle route afficher selon l'URL
const currentRoute = computed(() => {
  return window.location.pathname === '/dashboard' ? 'dashboard' : 'auth'
})
</script>

<template>
  <Auth v-if="currentRoute === 'auth'" />
  <Dashboard v-else-if="currentRoute === 'dashboard'" />
</template>

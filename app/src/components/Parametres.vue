<template>
  <div class="parametres-container">
    <div class="page-header">
      <div class="header-left">
        <button 
          v-if="!sidebarCollapsed && windowWidth <= 768"
          class="sidebar-close-btn"
          @click="toggleSidebar"
        >
          <i class="pi pi-times"></i>
        </button>
        <h2>Paramètres</h2>
      </div>
    </div>

    <div class="page-content">
      <!-- Section Apparence -->
      <div class="settings-section">
        <div class="section-header">
          <i class="pi pi-palette section-icon"></i>
          <h3>Apparence</h3>
        </div>
        <div class="section-content">
          <div class="setting-item">
            <div class="setting-info">
              <label class="setting-label">Thème</label>
              <p class="setting-description">Choisissez entre le thème clair et le thème sombre</p>
            </div>
            <div class="theme-selector">
              <button
                class="theme-option"
                :class="{ active: theme === 'light' }"
                @click="setTheme('light')"
              >
                <i class="pi pi-sun"></i>
                <span>Clair</span>
              </button>
              <button
                class="theme-option"
                :class="{ active: theme === 'dark' }"
                @click="setTheme('dark')"
              >
                <i class="pi pi-moon"></i>
                <span>Sombre</span>
              </button>
              <button
                class="theme-option"
                :class="{ active: theme === 'auto' }"
                @click="setTheme('auto')"
              >
                <i class="pi pi-desktop"></i>
                <span>Automatique</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Section Compte -->
      <div class="settings-section">
        <div class="section-header">
          <i class="pi pi-user section-icon"></i>
          <h3>Compte</h3>
        </div>
        <div class="section-content">
          <div class="setting-item">
            <div class="setting-info">
              <label class="setting-label">Email</label>
              <p class="setting-description">{{ user?.email || 'Non disponible' }}</p>
            </div>
          </div>
          <div class="setting-item">
            <div class="setting-info">
              <label class="setting-label">Nom</label>
              <p class="setting-description">{{ user?.name || 'Non disponible' }}</p>
            </div>
          </div>
          <div class="setting-item">
            <div class="setting-info">
              <label class="setting-label">Membre depuis</label>
              <p class="setting-description">{{ formatDate(user?.createdAt) }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Section Données -->
      <div class="settings-section">
        <div class="section-header">
          <i class="pi pi-database section-icon"></i>
          <h3>Données</h3>
        </div>
        <div class="section-content">
          <div class="setting-item">
            <div class="setting-info">
              <label class="setting-label">Exporter mes données</label>
              <p class="setting-description">Téléchargez toutes vos données au format JSON</p>
            </div>
            <button class="btn-action" @click="exportData">
              <i class="pi pi-download"></i>
              <span>Exporter</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Section Danger -->
      <div class="settings-section danger-section">
        <div class="section-header">
          <i class="pi pi-exclamation-triangle section-icon danger-icon"></i>
          <h3>Zone de danger</h3>
        </div>
        <div class="section-content">
          <div class="setting-item">
            <div class="setting-info">
              <label class="setting-label">Supprimer mon compte</label>
              <p class="setting-description">Cette action est irréversible. Toutes vos données seront définitivement supprimées.</p>
            </div>
            <button class="btn-danger" @click="confirmDeleteAccount">
              <i class="pi pi-trash"></i>
              <span>Supprimer le compte</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <ConfirmModal
      :visible="confirmModal.visible"
      :title="confirmModal.title"
      :message="confirmModal.message"
      @confirm="handleConfirmDelete"
      @cancel="handleCancelDelete"
    />

    <ToastNotification
      :visible="toast.visible"
      :message="toast.message"
      :type="toast.type"
      :duration="toast.duration"
      @close="hideToast"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed, inject, onUnmounted } from 'vue'
import ConfirmModal from './ConfirmModal.vue'
import ToastNotification from './ToastNotification.vue'
import { useToast } from '../composables/useToast'

const API_URL = 'http://localhost:5000'

const props = defineProps({
  user: {
    type: Object,
    default: null
  }
})

const { toast, showSuccess, showError, hideToast } = useToast()

const sidebarCollapsed = inject('sidebarCollapsed', ref(true))
const toggleSidebar = inject('toggleSidebar', () => {})

const windowWidth = ref(window.innerWidth)

function handleResize() {
  windowWidth.value = window.innerWidth
}

const theme = ref('dark')
const confirmModal = ref({
  visible: false,
  title: '',
  message: '',
  callback: null
})

// Appliquer le thème
function applyTheme(themeValue) {
  const root = document.documentElement
  
  if (themeValue === 'auto') {
    // Utiliser la préférence système
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    root.setAttribute('data-theme', prefersDark ? 'dark' : 'light')
  } else {
    root.setAttribute('data-theme', themeValue)
  }
}

// Charger le thème depuis localStorage
onMounted(() => {
  const savedTheme = localStorage.getItem('theme') || 'dark'
  theme.value = savedTheme
  applyTheme(savedTheme)

  // Écouter les changements de préférence système pour le mode auto
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  const handleChange = () => {
    if (theme.value === 'auto') {
      applyTheme('auto')
    }
  }
  mediaQuery.addEventListener('change', handleChange)
  
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})

// Définir le thème
function setTheme(themeValue) {
  theme.value = themeValue
  localStorage.setItem('theme', themeValue)
  applyTheme(themeValue)
  // Forcer le re-render en déclenchant un événement
  window.dispatchEvent(new Event('themechange'))
  showSuccess('Thème mis à jour')
}

// Formater la date
function formatDate(dateString) {
  if (!dateString) return 'Non disponible'
  const date = new Date(dateString)
  return date.toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

// Exporter les données
async function exportData() {
  try {
    const [documentsRes, subscriptionsRes, cardsRes] = await Promise.all([
      fetch(`${API_URL}/api/documents`, { credentials: 'include' }),
      fetch(`${API_URL}/api/subscriptions`, { credentials: 'include' }),
      fetch(`${API_URL}/api/credit-cards`, { credentials: 'include' })
    ])

    const documents = await documentsRes.json()
    const subscriptions = await subscriptionsRes.json()
    const creditCards = await cardsRes.json()

    const data = {
      exportDate: new Date().toISOString(),
      user: {
        id: props.user?.id,
        email: props.user?.email,
        name: props.user?.name
      },
      documents,
      subscriptions,
      creditCards
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `reminder-app-export-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    showSuccess('Données exportées avec succès')
  } catch (error) {
    console.error('Erreur export données:', error)
    showError('Erreur lors de l\'export des données')
  }
}

// Confirmer la suppression du compte
function confirmDeleteAccount() {
  confirmModal.value = {
    visible: true,
    title: 'Supprimer mon compte',
    message: 'Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible et toutes vos données seront définitivement supprimées.',
    callback: deleteAccount
  }
}

// Supprimer le compte
async function deleteAccount() {
  try {
    const response = await fetch(`${API_URL}/api/user/delete`, {
      method: 'DELETE',
      credentials: 'include'
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression')
    }

    showSuccess('Compte supprimé avec succès')
    
    // Rediriger vers la page d'accueil après un court délai
    setTimeout(() => {
      window.location.href = '/'
    }, 2000)
  } catch (error) {
    console.error('Erreur suppression compte:', error)
    showError('Erreur lors de la suppression du compte')
  }
}

function handleConfirmDelete() {
  if (confirmModal.value.callback) {
    confirmModal.value.callback()
  }
  confirmModal.value.visible = false
}

function handleCancelDelete() {
  confirmModal.value.visible = false
}
</script>

<style scoped>
.parametres-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.page-header {
  padding: 1.5rem 2rem;
  border-bottom: 1px solid #e0e0e0;
  background: #f5f5f5;
  flex-shrink: 0;
  height: 72px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.header-left h2 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
  color: #1a1a1a;
}

.sidebar-close-btn {
  background: transparent;
  border: none;
  color: #666;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.sidebar-close-btn:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #4285f4;
}

.sidebar-close-btn i {
  font-size: 1.25rem;
}

.page-content {
  flex: 1;
  overflow-y: auto;
  padding: 2rem;
}

.settings-section {
  background: #ffffff;
  border-radius: 12px;
  margin-bottom: 1.5rem;
  border: 1px solid #e0e0e0;
  overflow: hidden;
}

.section-header {
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: #fafafa;
}

.section-icon {
  font-size: 1.25rem;
  color: #4285f4;
}

.section-header h3 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
}

.danger-section .section-icon {
  color: #dc3545;
}

.section-content {
  padding: 1.5rem;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 0;
  border-bottom: 1px solid #f0f0f0;
}

.setting-item:last-child {
  border-bottom: none;
}

.setting-info {
  flex: 1;
}

.setting-label {
  display: block;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 0.25rem;
}

.setting-description {
  margin: 0;
  font-size: 0.875rem;
  color: #666;
}

.theme-selector {
  display: flex;
  gap: 0.5rem;
}

.theme-option {
  padding: 0.625rem 1rem;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  background: #ffffff;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: #666;
}

.theme-option:hover {
  border-color: #4285f4;
  background: #f8f9ff;
}

.theme-option.active {
  border-color: #4285f4;
  background: #4285f4;
  color: #ffffff;
}

.theme-option i {
  font-size: 1rem;
}

.btn-action {
  padding: 0.625rem 1.25rem;
  border: 1px solid #4285f4;
  border-radius: 8px;
  background: #4285f4;
  color: #ffffff;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
}

.btn-action:hover {
  background: #357ae8;
  border-color: #357ae8;
}

.btn-danger {
  padding: 0.625rem 1.25rem;
  border: 1px solid #dc3545;
  border-radius: 8px;
  background: #dc3545;
  color: #ffffff;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
}

.btn-danger:hover {
  background: #c82333;
  border-color: #c82333;
}

@media (max-width: 768px) {
  .page-header {
    padding: 1rem 1.5rem;
  }

  .page-content {
    padding: 1rem;
  }

  .setting-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .theme-selector {
    width: 100%;
    flex-direction: column;
  }

  .theme-option {
    width: 100%;
    justify-content: center;
  }

  .btn-action,
  .btn-danger {
    width: 100%;
    justify-content: center;
  }
}

@media (prefers-color-scheme: dark) {
  .parametres-container {
    background: #1a1a1a;
  }

  .page-header {
    background: #1a1a1a;
    border-bottom-color: #333;
  }

  .header-left h2 {
    color: #ffffff;
  }

  .settings-section {
    background: #1e1e1e;
    border-color: #333;
  }

  .section-header {
    background: #252525;
    border-bottom-color: #333;
  }

  .section-header h3 {
    color: #ffffff;
  }

  .section-icon {
    color: #60a5fa;
  }

  .danger-section .section-icon {
    color: #f87171;
  }

  .setting-item {
    border-bottom-color: #333;
  }

  .setting-label {
    color: #ffffff;
  }

  .setting-description {
    color: #b0b0b0;
  }

  .theme-option {
    background: #2a2a2a;
    border-color: #333;
    color: #b0b0b0;
  }

  .theme-option:hover {
    border-color: #60a5fa;
    background: #2a3a4a;
  }

  .theme-option.active {
    border-color: #60a5fa;
    background: #60a5fa;
    color: #ffffff;
  }
}

/* Support pour data-theme */
[data-theme="dark"] .parametres-container {
  background: #1a1a1a;
}

[data-theme="dark"] .page-header {
  background: #1a1a1a;
  border-bottom-color: #333;
}

[data-theme="dark"] .header-left h2 {
  color: #ffffff;
}

[data-theme="dark"] .settings-section {
  background: #1e1e1e;
  border-color: #333;
}

[data-theme="dark"] .section-header {
  background: #252525;
  border-bottom-color: #333;
}

[data-theme="dark"] .section-header h3 {
  color: #ffffff;
}

[data-theme="dark"] .section-icon {
  color: #60a5fa;
}

[data-theme="dark"] .danger-section .section-icon {
  color: #f87171;
}

[data-theme="dark"] .setting-item {
  border-bottom-color: #333;
}

[data-theme="dark"] .setting-label {
  color: #ffffff;
}

[data-theme="dark"] .setting-description {
  color: #b0b0b0;
}

[data-theme="dark"] .theme-option {
  background: #2a2a2a;
  border-color: #333;
  color: #b0b0b0;
}

[data-theme="dark"] .theme-option:hover {
  border-color: #60a5fa;
  background: #2a3a4a;
}

[data-theme="dark"] .theme-option.active {
  border-color: #60a5fa;
  background: #60a5fa;
  color: #ffffff;
}
</style>


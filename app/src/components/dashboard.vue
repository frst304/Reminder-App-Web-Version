<script setup>
import { ref, onMounted, provide } from 'vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Accueil from './Accueil.vue'
import Administratifs from './Administratifs.vue'
import Abonnements from './Abonnements.vue'
import CarteDeCredits from './CarteDeCredits.vue'
import Parametres from './Parametres.vue'
import Pricing from './Pricing.vue'

const API_URL = 'http://localhost:5000'

const user = ref(null)
const loading = ref(true)
const error = ref(null)
const activeNavItem = ref('accueil')
const showUserMenu = ref(false)
const sidebarCollapsed = ref(window.innerWidth <= 768)

// Vérifier si l'utilisateur est connecté
async function checkAuth() {
  try {
    const response = await fetch(`${API_URL}/auth/user`, {
      credentials: 'include' // Important pour envoyer les cookies de session
    })
    
    if (response.ok) {
      user.value = await response.json()
      console.log('Utilisateur connecté:', user.value)
    } else {
      user.value = null
      // Rediriger vers la page d'authentification si non connecté
      window.location.href = '/'
    }
  } catch (err) {
    console.error('Erreur vérification auth:', err)
    user.value = null
    window.location.href = '/'
  } finally {
    loading.value = false
  }
}

// Déconnexion
async function logout() {
  try {
    const response = await fetch(`${API_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include'
    })
    
    if (response.ok) {
      user.value = null
      error.value = null
      console.log('Déconnecté avec succès')
      // Rediriger vers la page d'authentification
      window.location.href = '/'
    }
  } catch (err) {
    console.error('Erreur déconnexion:', err)
    error.value = 'Erreur lors de la déconnexion'
  }
}

// Formater la date
function formatDate(dateString) {
  const date = new Date(dateString)
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Fermer le menu utilisateur si on clique en dehors
function handleClickOutside(event) {
  const footer = event.target.closest('.sidebar-footer')
  if (!footer && showUserMenu.value) {
    showUserMenu.value = false
  }
}

// Gérer le clic sur un élément de navigation
function handleNavClick(navItem) {
  activeNavItem.value = navItem
  // Replier la sidebar en mode responsive après le clic
  if (window.innerWidth <= 768) {
    sidebarCollapsed.value = true
  }
}

// Appliquer le thème au chargement
function applyTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark'
  const root = document.documentElement
  
  if (savedTheme === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    root.setAttribute('data-theme', prefersDark ? 'dark' : 'light')
  } else {
    root.setAttribute('data-theme', savedTheme)
  }
}

// Gérer le responsive
function handleResize() {
  if (window.innerWidth <= 768) {
    if (!sidebarCollapsed.value) {
      sidebarCollapsed.value = true
    }
  }
}

// Partager l'état de la sidebar avec les composants enfants
provide('sidebarCollapsed', sidebarCollapsed)
provide('toggleSidebar', () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
})

// Vérifier l'authentification au chargement
onMounted(() => {
  applyTheme()
  checkAuth()
  document.addEventListener('click', handleClickOutside)
  
  // Gérer le responsive au chargement
  if (window.innerWidth <= 768) {
    sidebarCollapsed.value = true
  }
  
  // Écouter les changements de taille d'écran
  window.addEventListener('resize', handleResize)
  
  // Écouter les changements de préférence système pour le mode auto
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  const handleChange = () => {
    const savedTheme = localStorage.getItem('theme') || 'dark'
    if (savedTheme === 'auto') {
      applyTheme()
    }
  }
  mediaQuery.addEventListener('change', handleChange)
  
  return () => {
    window.removeEventListener('resize', handleResize)
    mediaQuery.removeEventListener('change', handleChange)
  }
})
</script>

<template>
  <div class="dashboard-layout">
    <!-- Sidebar -->
    <aside v-if="user && !loading" class="sidebar" :class="{ collapsed: sidebarCollapsed }">
      <!-- Logo en haut -->
      <div class="sidebar-header">
        <h1 class="logo" v-show="!sidebarCollapsed">Reminder App</h1>
        <button 
          class="sidebar-toggle" 
          @click="sidebarCollapsed = !sidebarCollapsed"
        >
          <i class="pi pi-times" v-show="!sidebarCollapsed"></i>
          <i class="pi pi-bars" v-show="sidebarCollapsed"></i>
        </button>
      </div>

      <!-- Contenu principal de la sidebar -->
      <div class="sidebar-content">
        <nav class="sidebar-nav">
            <div class="nav-section">
                <div 
                  class="nav-item" 
                  :class="{ active: activeNavItem === 'accueil' }"
                  @click="handleNavClick('accueil')"
                >
                  <i class="pi pi-home nav-icon"></i>
                  <span class="nav-label" v-show="!sidebarCollapsed">Accueil</span>
                </div>
            </div>

            <div class="nav-section">
                <div 
                  class="nav-item"
                  :class="{ active: activeNavItem === 'administratifs' }"
                  @click="handleNavClick('administratifs')"
                >
                  <i class="pi pi-file nav-icon"></i>
                  <span class="nav-label" v-show="!sidebarCollapsed">Administratifs</span>
                </div>
            </div>
            
            <div class="nav-section">
                <div 
                  class="nav-item"
                  :class="{ active: activeNavItem === 'abonnements' }"
                  @click="handleNavClick('abonnements')"
                >
                  <i class="pi pi-star nav-icon"></i>
                  <span class="nav-label" v-show="!sidebarCollapsed">Abonnements</span>
                </div>
            </div>

            <div class="nav-section">
                <div 
                  class="nav-item"
                  :class="{ active: activeNavItem === 'carte-credits' }"
                  @click="handleNavClick('carte-credits')"
                >
                  <i class="pi pi-credit-card nav-icon"></i>
                  <span class="nav-label" v-show="!sidebarCollapsed">Cartes bancaires</span>
                </div>
            </div>
        </nav>
      </div>

      <!-- Footer avec profil utilisateur et menu -->
      <div class="sidebar-footer">
        <div class="user-profile-container">
          <div class="user-profile" @click="showUserMenu = !showUserMenu">
            <Avatar 
              :image="user.picture" 
              shape="circle"
              size="large"
              class="user-avatar"
            />
            <div class="user-info" v-show="!sidebarCollapsed">
              <span class="user-name">{{ user.name }}</span>
              <span class="user-email">{{ user.email }}</span>
            </div>
            <div class="user-menu-arrows">
              <i class="pi pi-chevron-up user-menu-icon"></i>
              <i class="pi pi-chevron-down user-menu-icon"></i>
            </div>
          </div>
          
          <!-- Menu déroulant -->
          <div v-if="showUserMenu" class="user-menu-dropdown">
            <div class="menu-item" @click="handleNavClick('parametres'); showUserMenu = false">
              <i class="pi pi-cog menu-icon"></i>
              <span>Paramètres</span>
            </div>
            <div class="menu-item" @click="handleNavClick('pricing'); showUserMenu = false">
              <i class="pi pi-dollar menu-icon"></i>
              <span>Tarifs</span>
            </div>
            <div class="menu-divider"></div>
            <div class="menu-item logout-item" @click="logout">
              <i class="pi pi-sign-out menu-icon"></i>
              <span>Déconnexion</span>
            </div>
          </div>
        </div>
      </div>
    </aside>


    <!-- Contenu principal -->
    <main class="dashboard-container">
      <!-- État de chargement -->
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <p>Chargement...</p>
      </div>

      <!-- Message d'erreur -->
      <div v-else-if="error" class="error-box">
        <p>{{ error }}</p>
        <button @click="error = null" class="btn-dismiss">OK</button>
      </div>

      <!-- Contenu selon la section active -->
      <div v-else-if="user" class="dashboard-content">
        <!-- Bouton pour ouvrir la sidebar sur mobile quand elle est repliée -->
        <button 
          v-if="sidebarCollapsed" 
          class="mobile-sidebar-toggle"
          @click="sidebarCollapsed = false"
        >
          <i class="pi pi-bars"></i>
        </button>
        
        <Accueil v-if="activeNavItem === 'accueil'" />
        <Administratifs v-else-if="activeNavItem === 'administratifs'" />
        <Abonnements v-else-if="activeNavItem === 'abonnements'" />
        <CarteDeCredits v-else-if="activeNavItem === 'carte-credits'" />
        <Parametres v-else-if="activeNavItem === 'parametres'" :user="user" />
        <Settings v-else-if="activeNavItem === 'settings'" />
        <Pricing v-else-if="activeNavItem === 'pricing'" />
      </div>
    </main>
  </div>
</template>

<style scoped>
.dashboard-layout {
  display: flex;
  min-height: 100vh;
  background: #f5f5f5;
}

/* Sidebar */
.sidebar {
  width: 280px;
  background: #ffffff;
  border-right: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.05);
  transition: width 0.3s ease, transform 0.3s ease;
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  height: 100vh;
  z-index: 100;
  overflow-y: auto;
}

.sidebar.collapsed {
  width: 60px;
  background: transparent;
  border-right: 1px solid #e0e0e0;
  box-shadow: none;
  transform: translateX(0);
}

.sidebar.collapsed .sidebar-header {
  background: transparent;
  border-bottom: none;
  justify-content: center;
  align-items: center;
  padding: 0.5rem;
  min-height: auto;
  height: 60px;
}

.sidebar-header {
  background: transparent;
}

.sidebar.collapsed .sidebar-footer {
  background: transparent;
  border-top: none;
  padding: 0.5rem;
}

.sidebar-header {
  flex-shrink: 0;
  position: sticky;
  top: 0;
  z-index: 10;
  background: transparent;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
}

.sidebar-footer {
  flex-shrink: 0;
  position: sticky;
  bottom: 0;
  z-index: 10;
  background: #ffffff;
}

.sidebar.collapsed .nav-item {
  justify-content: center;
  padding: 0.625rem;
  gap: 0;
}

.sidebar.collapsed .nav-label {
  display: none;
}

.sidebar.collapsed .user-menu-arrows {
  display: none;
}

.sidebar.collapsed .sidebar-toggle {
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sidebar.collapsed .user-profile {
  justify-content: center;
  padding: 0.5rem;
  flex-direction: column;
  gap: 0;
}

.sidebar.collapsed .user-profile-container {
  display: flex;
  justify-content: center;
}

.sidebar.collapsed .user-avatar {
  margin: 0 auto;
  width: 40px;
  height: 40px;
}


@media (max-width: 768px) {
  .logo {
    font-size: 1.1rem;
  }

  .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    height: 100vh;
    z-index: 1000;
    transform: translateX(-100%);
    transition: transform 0.3s ease;
  }

  .sidebar.collapsed {
    transform: translateX(-100%);
    width: 60px;
  }

  .sidebar:not(.collapsed) {
    transform: translateX(0);
    width: 280px;
  }

  .dashboard-container {
    margin-left: 0 !important;
    width: 100% !important;
  }

  .dashboard-layout {
    position: relative;
  }

  .dashboard-layout::before {
    content: '';
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 999;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.3s ease;
  }

  .dashboard-layout:has(.sidebar:not(.collapsed))::before {
    opacity: 1;
    pointer-events: all;
  }

  .sidebar-toggle {
    display: block !important;
  }
}

.sidebar-header {
  padding: 1.5rem;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 72px;
  box-sizing: border-box;
  position: relative;
}

.sidebar-header .logo {
  flex: 1;
  text-align: center;
}

.sidebar-toggle {
  display: none;
  background: transparent;
  border: none;
  color: #666;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 4px;
  transition: background 0.15s ease;
  font-size: 1.25rem;
  flex-shrink: 0;
}

.sidebar-toggle:hover {
  background: #f5f5f5;
}

.logo {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 600;
  color: #666;
  text-align: center;
  letter-spacing: -0.5px;
}

.sidebar-content {
  flex: 1;
  padding: 0.5rem;
  padding-top: 2rem;
  overflow-y: visible;
  overflow-x: hidden;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.nav-section {
  margin-bottom: 0;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.625rem 0.75rem;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
  color: #1a1a1a;
  position: relative;
}

.nav-item:hover {
  background: #f8f9fa;
}

.nav-item.active {
  background: #f0f4ff;
  color: #4285f4;
}

.nav-item.active .nav-icon {
  color: #4285f4;
}

.nav-icon {
  font-size: 1.125rem;
  color: #666;
  width: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.15s ease;
}

.nav-label {
  font-size: 0.875rem;
  font-weight: 500;
  flex: 1;
}

.sidebar-footer {
  padding: 0.5rem;
  border-top: 1px solid #e0e0e0;
  background: #fafafa;
  position: sticky;
  bottom: 0;
  z-index: 10;
  margin-top: auto;
}

.user-profile-container {
  position: relative;
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  cursor: pointer;
  padding: 0.2rem;
  border-radius: 8px;
  transition: background 0.15s ease;
}

.user-profile:hover {
  background: #f0f0f0;
}

.user-avatar {
  flex-shrink: 0;
}

.user-info {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.user-name {
  font-weight: 600;
  font-size: 0.9rem;
  color: #1a1a1a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-email {
  font-size: 0.75rem;
  color: #666;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-menu-arrows {
  display: flex;
  flex-direction: column;
  gap: 0;
  flex-shrink: 0;
  line-height: 0.5;
  margin-left: 0.7rem;
  margin-right: 0.7rem;
}

.user-menu-icon {
  font-size: 0.625rem;
  color: #666;
  transition: color 0.15s ease;
}

.user-menu-dropdown {
  position: absolute;
  bottom: 100%;
  left: 0;
  right: 0;
  margin-bottom: 0.5rem;
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  z-index: 100;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  cursor: pointer;
  transition: background 0.15s ease;
  color: #1a1a1a;
}

.menu-item:hover {
  background: #f5f5f5;
}

.menu-divider {
  height: 1px;
  background: #e0e0e0;
  margin: 0.25rem 0;
}

.menu-item.logout-item {
  color: #dc3545;
}

.menu-item.logout-item:hover {
  background: #fee;
}

.menu-icon {
  font-size: 0.875rem;
  width: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dashboard-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  margin-left: 280px;
  width: calc(100% - 280px);
  position: relative;
}

.mobile-sidebar-toggle {
  position: absolute;
  top: 50%;
  left: 1rem;
  transform: translateY(-50%);
  z-index: 1001;
  background: transparent;
  color: #666;
  border: none;
  border-radius: 8px;
  padding: 0.5rem;
  cursor: pointer;
  display: none;
  transition: all 0.2s ease;
  align-items: center;
  justify-content: center;
}

.mobile-sidebar-toggle:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #4285f4;
}

.mobile-sidebar-toggle i {
  font-size: 1.25rem;
}

@media (max-width: 768px) {
  .mobile-sidebar-toggle {
    display: flex;
  }
  
  .dashboard-content {
    position: relative;
  }
  
  .page-header {
    padding-left: 3.5rem !important;
  }
}

[data-theme="dark"] .mobile-sidebar-toggle {
  color: #9ca3af;
}

[data-theme="dark"] .mobile-sidebar-toggle:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #60a5fa;
}

.dashboard-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* Loading */
.loading {
  text-align: center;
  padding: 3rem 2rem;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #4285f4;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Error */
.error-box {
  text-align: center;
  padding: 2rem;
  background: #fee;
  border-radius: 8px;
  color: #c33;
}

.btn-dismiss {
  margin-top: 1rem;
  padding: 0.5rem 2rem;
  background: #c33;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

button {
  outline: none;
}

/* Support pour data-theme="dark" */
[data-theme="dark"] .dashboard-layout {
  background: #1a1a1a;
}

[data-theme="dark"] .sidebar {
  background: #1e1e1e;
  border-right-color: #333;
}

[data-theme="dark"] .sidebar.collapsed {
  background: transparent;
  border-right: none;
}

[data-theme="dark"] .sidebar-header {
  border-bottom-color: #333;
}

[data-theme="dark"] .sidebar-toggle {
  color: #9ca3af;
}

[data-theme="dark"] .sidebar-toggle:hover {
  background: #2a2a2a;
}

[data-theme="dark"] .logo {
  color: #e0e0e0;
}

[data-theme="dark"] .sidebar-footer {
  background: #252525;
  border-top-color: #333;
}

[data-theme="dark"] .user-name {
  color: #ffffff;
}

[data-theme="dark"] .user-email {
  color: #b0b0b0;
}

[data-theme="dark"] .user-profile:hover {
  background: #2a2a2a;
}

[data-theme="dark"] .user-menu-arrows .user-menu-icon {
  color: #9ca3af;
}

[data-theme="dark"] .user-menu-dropdown {
  background: #1e1e1e;
  border-color: #333;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

[data-theme="dark"] .menu-item {
  color: #e0e0e0;
}

[data-theme="dark"] .menu-item:hover {
  background: #2a2a2a;
}

[data-theme="dark"] .menu-divider {
  background: #333;
}

[data-theme="dark"] .menu-item.logout-item {
  color: #f87171;
}

[data-theme="dark"] .menu-item.logout-item:hover {
  background: #3a2525;
}

[data-theme="dark"] .nav-item {
  color: #e0e0e0;
}

[data-theme="dark"] .nav-item:hover {
  background: #2a2a2a;
}

[data-theme="dark"] .nav-item.active {
  background: #2a3a4a;
  color: #60a5fa;
}

[data-theme="dark"] .nav-item.active .nav-icon {
  color: #60a5fa;
}

[data-theme="dark"] .nav-icon {
  color: #9ca3af;
}

/* Support pour data-theme="light" */
[data-theme="light"] .dashboard-layout {
  background: #f5f5f5;
}

[data-theme="light"] .sidebar {
  background: #ffffff;
  border-right-color: #e0e0e0;
}

[data-theme="light"] .sidebar-header {
  border-bottom-color: #e0e0e0;
}

[data-theme="light"] .sidebar-toggle {
  color: #666;
}

[data-theme="light"] .sidebar-toggle:hover {
  background: #f5f5f5;
}

[data-theme="light"] .logo {
  color: #666;
}

[data-theme="light"] .sidebar-footer {
  background: #fafafa;
  border-top-color: #e0e0e0;
}

[data-theme="light"] .user-name {
  color: #1a1a1a;
}

[data-theme="light"] .user-email {
  color: #666;
}

[data-theme="light"] .user-profile:hover {
  background: #f5f5f5;
}

[data-theme="light"] .user-menu-arrows .user-menu-icon {
  color: #666;
}

[data-theme="light"] .user-menu-dropdown {
  background: #ffffff;
  border-color: #e0e0e0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

[data-theme="light"] .menu-item {
  color: #1a1a1a;
}

[data-theme="light"] .menu-item:hover {
  background: #f5f5f5;
}

[data-theme="light"] .menu-divider {
  background: #e0e0e0;
}

[data-theme="light"] .menu-item.logout-item {
  color: #dc3545;
}

[data-theme="light"] .menu-item.logout-item:hover {
  background: #fee;
}

[data-theme="light"] .nav-item {
  color: #1a1a1a;
}

[data-theme="light"] .nav-item:hover {
  background: #f8f9fa;
}

[data-theme="light"] .nav-item.active {
  background: #f0f4ff;
  color: #4285f4;
}

[data-theme="light"] .nav-item.active .nav-icon {
  color: #4285f4;
}

[data-theme="light"] .nav-icon {
  color: #666;
}
</style>


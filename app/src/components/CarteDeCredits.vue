<template>
  <div class="carte-credits-container">
    <div class="page-header">
      <div class="header-left">
        <button 
          v-if="!sidebarCollapsed && windowWidth <= 768"
          class="sidebar-close-btn"
          @click="toggleSidebar"
        >
          <i class="pi pi-times"></i>
        </button>
        <h2>Cartes bancaires</h2>
      </div>
      <button class="btn-add" @click="showModal = true">
        <i class="pi pi-plus"></i>
        <span class="btn-text">Ajouter une carte</span>
      </button>
    </div>
    <div class="page-content">
      <div v-if="loading" class="loading-container">
        <p>Chargement des cartes...</p>
      </div>
      <div v-else-if="creditCards.length === 0" class="empty-state">
        <i class="pi pi-credit-card empty-icon"></i>
        <p>Aucune carte bancaire</p>
      </div>
      <div v-else class="cards-grid">
        <div 
          v-for="card in creditCards" 
          :key="card._id" 
          class="credit-card"
        >
          <div class="card-header">
            <div class="card-icon">
              <i class="pi pi-credit-card"></i>
            </div>
            <button 
              class="btn-delete" 
              @click="deleteCard(card._id)"
              title="Supprimer"
            >
              <i class="pi pi-trash"></i>
            </button>
          </div>
          <div class="card-body">
            <div class="card-bank">
              <span class="bank-name">{{ card.bank }}</span>
            </div>
            <div class="card-number">
              <span class="card-number-display">{{ getCardNumberDisplay(card.cardNumber) }}</span>
            </div>
            <div class="card-expiration">
              <div class="expiration-badge">
                <i class="pi pi-calendar"></i>
                <div class="expiration-content">
                  <span class="expiration-label">Expire le</span>
                  <span class="expiration-value">{{ formatExpirationDate(card.expirationDate) }}</span>
                </div>
              </div>
            </div>
            <div v-if="card.expirationDate" class="card-actions">
              <a 
                v-if="card.googleCalendarEventId"
                :href="getGoogleCalendarDateUrl(card.expirationDate)"
                target="_blank"
                class="btn-google-calendar btn-google-calendar-link"
                title="Ouvrir Google Calendar à la date du rappel"
              >
                <i class="pi pi-calendar"></i>
                <span>Ouvrir Google Calendar</span>
              </a>
              <button 
                v-else
                @click="addToGoogleCalendar(card._id)"
                class="btn-google-calendar"
                :disabled="addingToCalendar === card._id"
                title="Ajouter un rappel à Google Calendar (1er du mois avant l'expiration)"
              >
                <i class="pi pi-calendar-plus"></i>
                <span v-if="addingToCalendar !== card._id">Ajouter à Google Calendar</span>
                <span v-else>Ajout en cours...</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <AddCreditCardModal 
      :visible="showModal" 
      @close="showModal = false"
      @success="handleCardAdded"
      @error="handleCardError"
    />

    <ToastNotification
      :visible="toast.visible"
      :message="toast.message"
      :type="toast.type"
      :duration="toast.duration"
      @close="hideToast"
    />

    <ConfirmModal
      :visible="confirmModal.visible"
      :title="confirmModal.title"
      :message="confirmModal.message"
      @confirm="handleConfirmDelete"
      @cancel="handleCancelDelete"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, inject, onUnmounted } from 'vue'
import AddCreditCardModal from './AddCreditCardModal.vue'
import ToastNotification from './ToastNotification.vue'
import ConfirmModal from './ConfirmModal.vue'
import { useToast } from '../composables/useToast'

const API_URL = 'http://localhost:5000'

const showModal = ref(false)
const creditCards = ref([])
const loading = ref(true)
const addingToCalendar = ref(null)
const { toast, showSuccess, showError, hideToast } = useToast()

const sidebarCollapsed = inject('sidebarCollapsed', ref(true))
const toggleSidebar = inject('toggleSidebar', () => {})

const windowWidth = ref(window.innerWidth)

function handleResize() {
  windowWidth.value = window.innerWidth
}

const confirmModal = ref({
  visible: false,
  title: 'Confirmation',
  message: '',
  cardId: null
})

// Récupérer les cartes de crédit
async function fetchCreditCards() {
  loading.value = true
  try {
    const response = await fetch(`${API_URL}/api/credit-cards`, {
      credentials: 'include'
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des cartes')
    }

    creditCards.value = await response.json()
  } catch (error) {
    console.error('Erreur récupération cartes:', error)
    showError('Erreur lors du chargement des cartes')
  } finally {
    loading.value = false
  }
}

// Supprimer une carte
function deleteCard(cardId) {
  confirmModal.value = {
    visible: true,
    title: 'Supprimer la carte',
    message: 'Êtes-vous sûr de vouloir supprimer cette carte ?',
    cardId
  }
}

async function handleConfirmDelete() {
  const cardId = confirmModal.value.cardId
  confirmModal.value.visible = false

  try {
    const response = await fetch(`${API_URL}/api/credit-cards/${cardId}`, {
      method: 'DELETE',
      credentials: 'include'
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression')
    }

    showSuccess('Carte supprimée avec succès !')
    await fetchCreditCards()
  } catch (error) {
    console.error('Erreur suppression carte:', error)
    showError('Erreur lors de la suppression de la carte')
  }
}

function handleCancelDelete() {
  confirmModal.value.visible = false
}

// Afficher le numéro de carte avec étoiles
function getCardNumberDisplay(cardNumber) {
  // Le numéro est stocké au format "1234****5678"
  // On extrait les 4 premiers chiffres et on affiche avec des étoiles
  const match = cardNumber.match(/^(\d{4})/)
  if (match) {
    return `${match[1]} **** **** ****`
  }
  const firstFour = cardNumber.substring(0, 4)
  return `${firstFour} **** **** ****`
}

// Formater la date d'expiration
function formatExpirationDate(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long'
  })
}

function handleCardAdded(card) {
  showSuccess('Carte ajoutée avec succès !')
  fetchCreditCards()
}

function handleCardError(errorMessage) {
  showError(errorMessage)
}

// Ajouter un rappel à Google Calendar
async function addToGoogleCalendar(cardId) {
  if (addingToCalendar.value === cardId) return
  
  addingToCalendar.value = cardId
  try {
    const response = await fetch(`${API_URL}/api/calendar/add-card-reminder/${cardId}`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json'
      }
    })

    const data = await response.json()

    if (!response.ok) {
      if (data.needsReauth) {
        showError('Votre session Google a expiré. Veuillez vous reconnecter avec Google.')
        // Optionnel: rediriger vers la reconnexion
        setTimeout(() => {
          window.location.href = `${API_URL}/auth/google`
        }, 2000)
      } else if (data.needsApiActivation) {
        const message = data.error || 'L\'API Google Calendar n\'est pas activée. Voulez-vous l\'activer maintenant ?'
        if (confirm(message + '\n\nCliquez sur OK pour ouvrir la page d\'activation.')) {
          window.open(data.activationUrl || 'https://console.cloud.google.com/apis/library/calendar-json.googleapis.com', '_blank')
        }
        showError('L\'API Google Calendar doit être activée dans votre projet Google Cloud.')
      } else {
        throw new Error(data.error || 'Erreur lors de l\'ajout à Google Calendar')
      }
      return
    }

    showSuccess('Rappel ajouté à Google Calendar avec succès !')
    
    // Si l'événement existe déjà, ouvrir Google Calendar à la date du rappel
    if (data.alreadyExists) {
      const card = creditCards.value.find(c => c._id === cardId)
      if (card && card.expirationDate) {
        window.open(getGoogleCalendarDateUrl(card.expirationDate), '_blank')
      }
      return
    }
    
    // Mettre à jour la carte avec l'ID de l'événement
    if (data.event && data.event.id) {
      const cardIndex = creditCards.value.findIndex(c => c._id === cardId)
      if (cardIndex !== -1) {
        creditCards.value[cardIndex].googleCalendarEventId = data.event.id
      }
    }
  } catch (error) {
    console.error('Erreur lors de l\'ajout à Google Calendar:', error)
    showError(error.message || 'Erreur lors de l\'ajout à Google Calendar')
  } finally {
    addingToCalendar.value = null
  }
}

// Générer l'URL pour ouvrir Google Calendar à la semaine du rappel
function getGoogleCalendarDateUrl(expirationDate) {
  const expiration = new Date(expirationDate)
  // Pour les cartes : 1er du mois avant l'expiration
  const reminderDate = new Date(expiration.getFullYear(), expiration.getMonth() - 1, 1)
  
  // Formater la date au format /r/week/YYYY/M/D
  const year = reminderDate.getFullYear()
  const month = reminderDate.getMonth() + 1 // 1-12
  const day = reminderDate.getDate()
  
  // Utiliser la vue semaine pour afficher la semaine contenant la date
  return `https://calendar.google.com/calendar/u/0/r/week/${year}/${month}/${day}`
}

onMounted(() => {
  fetchCreditCards()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.carte-credits-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2rem;
  border-bottom: 1px solid #e0e0e0;
  background: #f5f5f5;
  height: 72px;
  box-sizing: border-box;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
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

h2 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #1a1a1a;
}

.btn-add {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background: #4285f4;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s ease;
}

.btn-add:hover {
  background: #3367d6;
}

.page-content {
  padding: 2rem;
  flex: 1;
  overflow-y: auto;
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 3rem;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3rem;
  text-align: center;
}

.empty-icon {
  font-size: 3rem;
  color: #999;
  margin-bottom: 1rem;
}

p {
  color: #666;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1.5rem;
}

.credit-card {
  background: #ffffff;
  border: 1px solid #e8eaed;
  border-radius: 12px;
  padding: 1.25rem;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.credit-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #f59e0b, #ef4444);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.credit-card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
  border-color: #d0d3d6;
}

.credit-card:hover::before {
  opacity: 1;
}

.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 0.875rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid #f0f0f0;
}

.card-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);
  border-radius: 8px;
  color: #ffffff;
  font-size: 1.125rem;
  box-shadow: 0 2px 8px rgba(245, 158, 11, 0.3);
}

.btn-delete {
  background: #fef2f2;
  border: none;
  color: #dc3545;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 8px;
  transition: all 0.2s ease;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-delete:hover {
  background: #fee2e2;
  transform: scale(1.1);
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.card-bank {
  margin-bottom: 0.25rem;
}

.bank-name {
  font-size: 0.9375rem;
  font-weight: 600;
  color: #1a1a1a;
}

.card-number {
  margin: 0.25rem 0;
}

.card-number-display {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
  letter-spacing: 0.05em;
  font-family: 'Courier New', monospace;
}

.expiration-badge {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  background: #f8f9fa;
  border-radius: 8px;
  width: 100%;
  transition: all 0.2s ease;
}

.expiration-badge:hover {
  background: #f0f1f3;
  transform: translateX(2px);
}

.expiration-badge i {
  font-size: 0.9375rem;
  color: #f59e0b;
  flex-shrink: 0;
}

.expiration-content {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  flex: 1;
}

.expiration-label {
  font-size: 0.6875rem;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  font-weight: 500;
}

.card-actions {
  margin-top: 0.5rem;
}

.btn-google-calendar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background: #4285f4;
  color: #ffffff;
  text-decoration: none;
  border: none;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 500;
  transition: all 0.2s ease;
  width: 100%;
  justify-content: center;
  cursor: pointer;
}

.btn-google-calendar-link {
  background: #34a853;
}

.btn-google-calendar-link:hover {
  background: #2d8f47;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(52, 168, 83, 0.3);
}

.btn-google-calendar:hover:not(:disabled) {
  background: #1a73e8;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(66, 133, 244, 0.3);
}

.btn-google-calendar:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-google-calendar i {
  font-size: 1rem;
}

.expiration-value {
  font-size: 0.8125rem;
  color: #1a1a1a;
  font-weight: 600;
}

@media (max-width: 768px) {
  .page-header {
    padding: 0 1rem;
    height: 60px;
  }

  h2 {
    font-size: 0.95rem;
  }

  .btn-add {
    padding: 0.5rem;
    width: 36px;
    height: 36px;
    justify-content: center;
    border-radius: 6px;
    gap: 0;
  }

  .btn-add .btn-text {
    display: none;
  }

  .btn-add i {
    font-size: 1rem;
    margin: 0;
  }

  .cards-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }

  .credit-card {
    padding: 1rem;
  }
}

@media (prefers-color-scheme: dark) {
  .page-header {
    background: #1a1a1a;
    border-bottom-color: #333;
  }

  h2 {
    color: #ffffff;
  }

  .credit-card {
    background: #1e1e1e;
    border-color: #333;
  }

  .credit-card:hover {
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    border-color: #404040;
  }

  .card-header {
    border-bottom-color: #2a2a2a;
  }

  .bank-name {
    color: #ffffff;
  }

  .card-number-display {
    color: #e5e7eb;
  }

  .expiration-badge {
    background: #252525;
  }

  .expiration-badge:hover {
    background: #2a2a2a;
  }

  .expiration-label {
    color: #9ca3af;
  }

  .expiration-value {
    color: #e5e7eb;
  }

  .btn-delete {
    background: #2a1f1f;
  }

  .btn-delete:hover {
    background: #3a2525;
  }

  p {
    color: #b0b0b0;
  }

  .empty-icon {
    color: #666;
  }
}

[data-theme="dark"] .btn-google-calendar {
  background: #4285f4;
}

[data-theme="dark"] .btn-google-calendar:hover {
  background: #1a73e8;
}
</style>


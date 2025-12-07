<template>
  <div class="abonnements-container">
    <div class="page-header">
      <div class="header-left">
        <button 
          v-if="!sidebarCollapsed && windowWidth <= 768"
          class="sidebar-close-btn"
          @click="toggleSidebar"
        >
          <i class="pi pi-times"></i>
        </button>
        <h2>Abonnements</h2>
      </div>
      <button class="btn-add" @click="showModal = true">
        <i class="pi pi-plus"></i>
        <span class="btn-text">Ajouter un abonnement</span>
      </button>
    </div>
    <div class="page-content">
      <div v-if="loading" class="loading-container">
        <p>Chargement des abonnements...</p>
      </div>
      <div v-else-if="subscriptions.length === 0" class="empty-state">
        <i class="pi pi-star empty-icon"></i>
        <p>Aucun abonnement</p>
      </div>
      <div v-else class="subscriptions-grid">
        <div 
          v-for="subscription in subscriptions" 
          :key="subscription._id" 
          class="subscription-card"
        >
          <div class="card-header">
            <div class="service-icon">
              <img 
                v-if="getServiceIcon(subscription)" 
                :src="getServiceIcon(subscription)" 
                :alt="subscription.serviceName"
                @error="handleImageError"
              />
              <i v-else class="pi pi-star"></i>
            </div>
            <button 
              class="btn-delete" 
              @click="deleteSubscription(subscription._id)"
              title="Supprimer"
            >
              <i class="pi pi-trash"></i>
            </button>
          </div>
          <div class="card-body">
            <div class="service-name">
              <span>{{ subscription.serviceName }}</span>
            </div>
            <div v-if="subscription.creditCardId" class="subscription-info">
              <div class="info-badge">
                <i class="pi pi-credit-card"></i>
                <div class="info-content">
                  <span class="info-label">Carte</span>
                  <span class="info-value">{{ subscription.creditCardId.bank }} - {{ getCardDisplay(subscription.creditCardId.cardNumber) }}</span>
                </div>
              </div>
            </div>
            <div class="subscription-info">
              <div class="info-badge price-badge">
                <i class="pi pi-euro"></i>
                <div class="info-content">
                  <span class="info-label">Prix</span>
                  <span class="info-value">{{ formatPrice(subscription.price, subscription.currency) }}</span>
                </div>
              </div>
            </div>
            <div class="subscription-info">
              <div class="info-badge">
                <i class="pi pi-refresh"></i>
                <div class="info-content">
                  <span class="info-label">Fréquence</span>
                  <span class="info-value">{{ formatFrequency(subscription.paymentFrequency) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <AddSubscriptionModal 
      :visible="showModal" 
      @close="showModal = false"
      @success="handleSubscriptionAdded"
      @error="handleSubscriptionError"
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
import AddSubscriptionModal from './AddSubscriptionModal.vue'
import ToastNotification from './ToastNotification.vue'
import ConfirmModal from './ConfirmModal.vue'
import { useToast } from '../composables/useToast'

const API_URL = 'http://localhost:5000'

const showModal = ref(false)
const subscriptions = ref([])
const loading = ref(true)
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
  subscriptionId: null
})

// Récupérer les abonnements
async function fetchSubscriptions() {
  loading.value = true
  try {
    const response = await fetch(`${API_URL}/api/subscriptions`, {
      credentials: 'include'
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des abonnements')
    }

    subscriptions.value = await response.json()
  } catch (error) {
    console.error('Erreur récupération abonnements:', error)
    showError('Erreur lors du chargement des abonnements')
  } finally {
    loading.value = false
  }
}

// Supprimer un abonnement
function deleteSubscription(subscriptionId) {
  confirmModal.value = {
    visible: true,
    title: 'Supprimer l\'abonnement',
    message: 'Êtes-vous sûr de vouloir supprimer cet abonnement ?',
    subscriptionId
  }
}

async function handleConfirmDelete() {
  const subscriptionId = confirmModal.value.subscriptionId
  confirmModal.value.visible = false

  try {
    const response = await fetch(`${API_URL}/api/subscriptions/${subscriptionId}`, {
      method: 'DELETE',
      credentials: 'include'
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression')
    }

    showSuccess('Abonnement supprimé avec succès !')
    await fetchSubscriptions()
  } catch (error) {
    console.error('Erreur suppression abonnement:', error)
    showError('Erreur lors de la suppression de l\'abonnement')
  }
}

function handleCancelDelete() {
  confirmModal.value.visible = false
}

// Récupérer l'icône du service
function getServiceIcon(subscription) {
  if (subscription.serviceUrl) {
    try {
      const url = new URL(subscription.serviceUrl)
      return `https://www.google.com/s2/favicons?domain=${url.hostname}&sz=64`
    } catch (e) {
      return null
    }
  }
  return null
}

function handleImageError(event) {
  event.target.style.display = 'none'
}

function getCardDisplay(cardNumber) {
  const match = cardNumber.match(/^(\d{4})/)
  if (match) {
    return `${match[1]} **** **** ****`
  }
  return cardNumber.substring(0, 4) + ' **** **** ****'
}

function formatPrice(price, currency = 'EUR') {
  if (price === null || price === undefined) return ''
  const formattedPrice = parseFloat(price).toFixed(2)
  return `${formattedPrice} ${currency}`
}

function formatFrequency(frequency) {
  const frequencies = {
    monthly: 'Mensuel',
    quarterly: 'Trimestriel',
    biannual: 'Semestriel',
    annual: 'Annuel'
  }
  return frequencies[frequency] || frequency
}

function handleSubscriptionAdded(subscription) {
  showSuccess('Abonnement ajouté avec succès !')
  fetchSubscriptions()
}

function handleSubscriptionError(errorMessage) {
  showError(errorMessage)
}

onMounted(() => {
  fetchSubscriptions()
})
</script>

<style scoped>
.abonnements-container {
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

.subscriptions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1.5rem;
}

.subscription-card {
  background: #ffffff;
  border: 1px solid #e8eaed;
  border-radius: 16px;
  padding: 1.75rem;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.subscription-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #8b5cf6, #ec4899);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.subscription-card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
  border-color: #d0d3d6;
}

.subscription-card:hover::before {
  opacity: 1;
}

.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 1.25rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #f0f0f0;
}

.service-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border-radius: 12px;
  overflow: hidden;
}

.service-icon img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.service-icon i {
  color: #ffffff;
  font-size: 1.5rem;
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
  gap: 0.875rem;
}

.service-name {
  margin-bottom: 0.5rem;
}

.service-name span {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
}

.subscription-info {
  display: flex;
  align-items: center;
}

.info-badge {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1rem;
  background: #f8f9fa;
  border-radius: 12px;
  width: 100%;
  transition: all 0.2s ease;
}

.info-badge:hover {
  background: #f0f1f3;
  transform: translateX(2px);
}

.info-badge i {
  font-size: 1.125rem;
  color: #8b5cf6;
  flex-shrink: 0;
}

.info-content {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  flex: 1;
}

.info-label {
  font-size: 0.75rem;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  font-weight: 500;
}

.info-value {
  font-size: 0.9375rem;
  color: #1a1a1a;
  font-weight: 600;
}

.price-badge {
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
}

.price-badge i {
  color: #0ea5e9;
  font-size: 1.25rem;
}

.price-badge .info-value {
  color: #0ea5e9;
  font-size: 1rem;
  font-weight: 700;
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

  .subscriptions-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }

  .subscription-card {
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

  .subscription-card {
    background: #1e1e1e;
    border-color: #333;
  }

  .subscription-card:hover {
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    border-color: #404040;
  }

  .card-header {
    border-bottom-color: #2a2a2a;
  }

  .service-name span {
    color: #ffffff;
  }

  .info-badge {
    background: #252525;
  }

  .info-badge:hover {
    background: #2a2a2a;
  }

  .info-label {
    color: #9ca3af;
  }

  .info-value {
    color: #e5e7eb;
  }

  .price-badge {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  }

  .price-badge .info-value {
    color: #60a5fa;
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
</style>


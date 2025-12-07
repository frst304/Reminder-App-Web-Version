<template>
  <div v-if="visible" class="modal-overlay" @click.self="closeModal">
    <div class="modal-container">
      <div class="modal-header">
        <h3>Ajouter un abonnement</h3>
        <button class="close-btn" @click="closeModal">
          <i class="pi pi-times"></i>
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="modal-content">
        <!-- Service -->
        <div class="form-group">
          <label for="service">Service *</label>
          <select id="service" v-model="formData.serviceName" required class="form-select" @change="handleServiceChange">
            <option value="" disabled>Sélectionnez un service</option>
            <option v-for="service in popularServices" :key="service.name" :value="service.name">
              {{ service.name }}
            </option>
            <option value="Autre">Autre</option>
          </select>
        </div>

        <!-- Champs pour service personnalisé -->
        <template v-if="formData.serviceName === 'Autre'">
          <div class="form-group">
            <label for="customServiceName">Nom du service *</label>
            <input
              id="customServiceName"
              v-model="formData.customServiceName"
              type="text"
              placeholder="Ex: Mon service"
              :required="formData.serviceName === 'Autre'"
              class="form-input"
            />
          </div>
          <div class="form-group">
            <label for="serviceUrl">URL du site web</label>
            <input
              id="serviceUrl"
              v-model="formData.serviceUrl"
              type="url"
              placeholder="https://example.com"
              class="form-input"
              @blur="fetchFavicon"
            />
            <small class="form-hint">L'icône sera récupérée automatiquement</small>
          </div>
        </template>

        <!-- Carte bancaire -->
        <div class="form-group">
          <label for="creditCard">Carte bancaire (optionnel)</label>
          <select id="creditCard" v-model="formData.creditCardId" class="form-select">
            <option value="">Aucune carte</option>
            <option v-for="card in creditCards" :key="card._id" :value="card._id">
              {{ card.bank }} - {{ getCardDisplay(card.cardNumber) }}
            </option>
          </select>
        </div>

        <!-- Prix -->
        <div class="form-group">
          <label for="price">Prix *</label>
          <div class="price-input-group">
            <input
              id="price"
              v-model="formData.price"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              required
              class="form-input price-input"
            />
            <select v-model="formData.currency" required class="form-select currency-select">
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>

        <!-- Fréquence de paiement -->
        <div class="form-group">
          <label for="paymentFrequency">Fréquence de paiement *</label>
          <select id="paymentFrequency" v-model="formData.paymentFrequency" required class="form-select">
            <option value="" disabled>Sélectionnez une fréquence</option>
            <option value="monthly">Tous les mois</option>
            <option value="quarterly">Tous les 3 mois</option>
            <option value="biannual">Tous les 6 mois</option>
            <option value="annual">Tous les ans</option>
          </select>
        </div>

        <!-- Date de début -->
        <div class="form-group">
          <label for="startDate">Date de début *</label>
          <input
            id="startDate"
            v-model="formData.startDate"
            type="date"
            required
            class="form-input"
          />
          <small class="form-hint">Date à laquelle le prélèvement a commencé</small>
        </div>

        <!-- Jour du prélèvement -->
        <div class="form-group">
          <label for="paymentDay">Jour du prélèvement (optionnel)</label>
          <input
            id="paymentDay"
            v-model.number="formData.paymentDay"
            type="number"
            min="1"
            max="31"
            placeholder="1"
            class="form-input"
          />
          <small class="form-hint">Jour du mois pour le prélèvement (1-31). Si non renseigné, le prélèvement se fera le 1er du mois.</small>
        </div>

        <!-- Boutons -->
        <div class="modal-actions">
          <button type="button" class="btn-cancel" @click="closeModal">
            Annuler
          </button>
          <button type="submit" class="btn-submit" :disabled="loading">
            <span v-if="loading">Ajout en cours...</span>
            <span v-else>Ajouter</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'success', 'error'])

const API_URL = 'http://localhost:5000'

const loading = ref(false)
const creditCards = ref([])
const formData = ref({
  serviceName: '',
  customServiceName: '',
  serviceUrl: '',
  creditCardId: '',
  price: null,
  currency: 'EUR',
  paymentFrequency: '',
  startDate: '',
  paymentDay: null
})

const popularServices = [
  { name: 'Netflix', url: 'netflix.com' },
  { name: 'Disney+', url: 'disneyplus.com' },
  { name: 'Amazon Prime Video', url: 'primevideo.com' },
  { name: 'Spotify', url: 'spotify.com' },
  { name: 'Apple Music', url: 'music.apple.com' },
  { name: 'YouTube Premium', url: 'youtube.com' },
  { name: 'HBO Max', url: 'hbomax.com' },
  { name: 'Paramount+', url: 'paramountplus.com' },
  { name: 'Apple TV+', url: 'tv.apple.com' },
  { name: 'Canal+', url: 'canalplus.com' },
  { name: 'OCS', url: 'ocs.fr' },
  { name: 'Crunchyroll', url: 'crunchyroll.com' },
  { name: 'Twitch', url: 'twitch.tv' },
  { name: 'Xbox Game Pass', url: 'xbox.com' },
  { name: 'PlayStation Plus', url: 'playstation.com' },
  { name: 'Nintendo Switch Online', url: 'nintendo.com' },
  { name: 'Adobe Creative Cloud', url: 'adobe.com' },
  { name: 'Microsoft 365', url: 'microsoft.com' },
  { name: 'Google Workspace', url: 'workspace.google.com' },
  { name: 'Dropbox', url: 'dropbox.com' },
  { name: 'iCloud', url: 'icloud.com' },
  { name: 'OneDrive', url: 'onedrive.live.com' },
  { name: 'GitHub', url: 'github.com' },
  { name: 'Figma', url: 'figma.com' },
  { name: 'Notion', url: 'notion.so' },
  { name: 'Evernote', url: 'evernote.com' },
  { name: 'LinkedIn Premium', url: 'linkedin.com' },
  { name: 'Tinder Plus', url: 'tinder.com' },
  { name: 'Uber Eats Pass', url: 'ubereats.com' },
  { name: 'Deliveroo Plus', url: 'deliveroo.fr' }
]

// Réinitialiser le formulaire quand le modal se ferme
watch(() => props.visible, (newVal) => {
  if (!newVal) {
    resetForm()
  } else {
    fetchCreditCards()
  }
})

function resetForm() {
  formData.value = {
    serviceName: '',
    customServiceName: '',
    serviceUrl: '',
    creditCardId: '',
    price: null,
    currency: 'EUR',
    paymentFrequency: '',
    startDate: '',
    paymentDay: null
  }
}

function closeModal() {
  emit('close')
}

function handleServiceChange() {
  if (formData.value.serviceName === 'Autre') {
    formData.value.serviceUrl = ''
    formData.value.customServiceName = ''
  } else {
    const service = popularServices.find(s => s.name === formData.value.serviceName)
    if (service) {
      formData.value.serviceUrl = `https://${service.url}`
    }
  }
}

function getCardDisplay(cardNumber) {
  const match = cardNumber.match(/^(\d{4})/)
  if (match) {
    return `${match[1]} **** **** ****`
  }
  return cardNumber.substring(0, 4) + ' **** **** ****'
}

function fetchFavicon() {
  // L'icône sera récupérée côté client lors de l'affichage
  // On stocke juste l'URL pour la récupération
}

async function fetchCreditCards() {
  try {
    const response = await fetch(`${API_URL}/api/credit-cards`, {
      credentials: 'include'
    })
    if (response.ok) {
      creditCards.value = await response.json()
    }
  } catch (error) {
    console.error('Erreur récupération cartes:', error)
  }
}

async function handleSubmit() {
  if (loading.value) return

  // Validation
  if (formData.value.serviceName === 'Autre' && !formData.value.customServiceName) {
    emit('error', 'Veuillez saisir le nom du service')
    return
  }

  loading.value = true

  try {
    const authCheck = await fetch(`${API_URL}/auth/user`, {
      credentials: 'include'
    })

    if (!authCheck.ok) {
      emit('error', 'Votre session a expiré. Veuillez vous reconnecter.')
      setTimeout(() => {
        window.location.href = '/'
      }, 2000)
      return
    }

    const response = await fetch(`${API_URL}/api/subscriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        serviceName: formData.value.serviceName === 'Autre' ? formData.value.customServiceName : formData.value.serviceName,
        serviceUrl: formData.value.serviceUrl || null,
        creditCardId: formData.value.creditCardId || null,
        price: parseFloat(formData.value.price),
        currency: formData.value.currency,
        paymentFrequency: formData.value.paymentFrequency,
        startDate: formData.value.startDate,
        paymentDay: formData.value.paymentDay || null
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Erreur inconnue' }))
      throw new Error(errorData.error || 'Erreur lors de l\'ajout de l\'abonnement')
    }

    const subscription = await response.json()
    emit('success', subscription)
    closeModal()
  } catch (error) {
    console.error('Erreur ajout abonnement:', error)
    emit('error', error.message || 'Erreur lors de l\'ajout de l\'abonnement')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (props.visible) {
    fetchCreditCards()
  }
})
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-container {
  background: #ffffff;
  border-radius: 12px;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.5rem;
  border-bottom: 1px solid #e0e0e0;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #1a1a1a;
}

.close-btn {
  background: transparent;
  border: none;
  color: #666;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 4px;
  transition: background 0.2s ease;
  font-size: 1.25rem;
}

.close-btn:hover {
  background: #f5f5f5;
}

.modal-content {
  padding: 1.5rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #1a1a1a;
  font-size: 0.875rem;
}

.form-input,
.form-select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 0.875rem;
  font-family: 'Inter', sans-serif;
  transition: border-color 0.2s ease;
  box-sizing: border-box;
}

.form-select {
  padding-right: 2.5rem;
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23333' d='M6 9L1 4h10z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.75rem center;
  background-size: 12px;
}

.form-input:focus,
.form-select:focus {
  outline: none;
  border-color: #4285f4;
}

.form-hint {
  display: block;
  margin-top: 0.25rem;
  font-size: 0.75rem;
  color: #666;
}

.price-input-group {
  display: flex;
  gap: 0.75rem;
  align-items: stretch;
}

.price-input {
  flex: 1;
}

.currency-select {
  width: auto;
  min-width: 80px;
  padding-right: 2.5rem;
}

.modal-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #e0e0e0;
}

.btn-cancel,
.btn-submit {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: 'Inter', sans-serif;
}

.btn-cancel {
  background: #f5f5f5;
  color: #666;
}

.btn-cancel:hover {
  background: #e0e0e0;
}

.btn-submit {
  background: #4285f4;
  color: #ffffff;
}

.btn-submit:hover:not(:disabled) {
  background: #3367d6;
}

.btn-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .modal-container {
    max-width: 100%;
    margin: 1rem;
  }

  .modal-header,
  .modal-content {
    padding: 1rem;
  }
}

@media (prefers-color-scheme: dark) {
  .modal-container {
    background: #1e1e1e;
  }

  .modal-header {
    border-bottom-color: #333;
  }

  .modal-header h3 {
    color: #ffffff;
  }

  .close-btn {
    color: #9ca3af;
  }

  .close-btn:hover {
    background: #2a2a2a;
  }

  .form-group label {
    color: #ffffff;
  }

  .form-input,
  .form-select {
    background: #252525;
    border-color: #333;
    color: #ffffff;
  }

  .form-hint {
    color: #9ca3af;
  }

  .modal-actions {
    border-top-color: #333;
  }

  .btn-cancel {
    background: #2a2a2a;
    color: #9ca3af;
  }

  .btn-cancel:hover {
    background: #333;
  }
}
</style>


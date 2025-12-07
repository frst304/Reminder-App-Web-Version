<template>
  <div v-if="visible" class="modal-overlay" @click.self="closeModal">
    <div class="modal-container">
      <div class="modal-header">
        <h3>Ajouter un document</h3>
        <button class="close-btn" @click="closeModal">
          <i class="pi pi-times"></i>
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="modal-content">
        <!-- Type de document -->
        <div class="form-group">
          <label for="type">Type de document *</label>
          <select id="type" v-model="formData.type" required class="form-select">
            <option value="" disabled>Sélectionnez un type</option>
            <option value="document_administratif">Document administratif</option>
            <option value="facture">Facture</option>
          </select>
        </div>

        <!-- Nom du document -->
        <div class="form-group">
          <label for="name">Nom du document *</label>
          <input
            id="name"
            v-model="formData.name"
            type="text"
            placeholder="Ex: Passeport, Assurance habitation..."
            required
            class="form-input"
          />
        </div>

        <!-- Upload de fichier -->
        <div class="form-group">
          <label for="file">Photo ou PDF (optionnel)</label>
          <div class="file-upload">
            <input
              id="file"
              type="file"
              accept="image/*,.pdf"
              @change="handleFileChange"
              class="file-input"
            />
            <label for="file" class="file-label">
              <i class="pi pi-upload"></i>
              <span v-if="!formData.fileName" class="file-placeholder">Choisir un fichier</span>
              <span v-else class="file-name">{{ formData.fileName }}</span>
            </label>
          </div>
          <div v-if="formData.filePreview" class="file-preview">
            <img v-if="formData.fileType === 'image'" :src="formData.filePreview" alt="Preview" />
            <div v-else class="pdf-preview">
              <i class="pi pi-file-pdf"></i>
              <span>{{ formData.fileName }}</span>
            </div>
          </div>
        </div>

        <!-- Champs pour les factures -->
        <template v-if="formData.type === 'facture'">
          <div class="form-group">
            <label for="dueDateIndefinite">Date d'échéance</label>
            <div class="checkbox-group">
              <input
                id="dueDateIndefinite"
                v-model="formData.dueDateIndefinite"
                type="checkbox"
                class="checkbox-input"
              />
              <label for="dueDateIndefinite" class="checkbox-label">Indéfini</label>
            </div>
          </div>

          <div v-if="!formData.dueDateIndefinite" class="form-group">
            <label for="dueDate">Date d'échéance *</label>
            <input
              id="dueDate"
              v-model="formData.dueDate"
              type="date"
              :required="!formData.dueDateIndefinite"
              class="form-input"
            />
          </div>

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

          <div class="form-group">
            <label for="creditCardId">Carte bancaire associée (optionnel)</label>
            <select id="creditCardId" v-model="formData.creditCardId" class="form-select">
              <option value="">Aucune carte</option>
              <option v-for="card in creditCards" :key="card._id" :value="card._id">
                {{ card.bank }} - {{ getCardDisplay(card.cardNumber) }}
              </option>
            </select>
          </div>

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
        </template>

        <!-- Date pour document administratif -->
        <div v-if="formData.type === 'document_administratif'" class="form-group">
          <label for="expirationDate">Date d'expiration *</label>
          <input
            id="expirationDate"
            v-model="formData.expirationDate"
            type="date"
            required
            class="form-input"
          />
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
const formData = ref({
  type: '',
  name: '',
  file: null,
  fileName: null,
  fileType: null,
  filePreview: null,
  expirationDate: '',
  renewalDate: '',
  // Champs pour factures
  dueDate: '',
  dueDateIndefinite: false,
  paymentFrequency: '',
  price: null,
  currency: 'EUR',
  creditCardId: '',
  startDate: '',
  paymentDay: null
})

const creditCards = ref([])

// Fonction pour charger les cartes bancaires
async function fetchCreditCards() {
  try {
    const response = await fetch(`${API_URL}/api/credit-cards`, {
      credentials: 'include'
    })
    
    if (response.ok) {
      creditCards.value = await response.json()
    }
  } catch (error) {
    console.error('Erreur lors du chargement des cartes:', error)
  }
}

// Fonction pour afficher le numéro de carte masqué
function getCardDisplay(cardNumber) {
  if (!cardNumber) return '****'
  const firstFour = cardNumber.substring(0, 4)
  return `${firstFour} **** **** ****`
}

// Charger les cartes au montage
onMounted(() => {
  fetchCreditCards()
})

// Réinitialiser le formulaire quand le modal se ferme
watch(() => props.visible, (newVal) => {
  if (!newVal) {
    resetForm()
  } else {
    // Recharger les cartes quand le modal s'ouvre
    fetchCreditCards()
  }
})

function resetForm() {
  formData.value = {
    type: '',
    name: '',
    file: null,
    fileName: null,
    fileType: null,
    filePreview: null,
    expirationDate: '',
    renewalDate: '',
    dueDate: '',
    dueDateIndefinite: false,
    paymentFrequency: '',
    price: null,
    currency: 'EUR',
    creditCardId: '',
    startDate: '',
    paymentDay: null
  }
}

function closeModal() {
  emit('close')
}

function handleFileChange(event) {
  const file = event.target.files[0]
  if (!file) return

  formData.value.file = file
  formData.value.fileName = file.name

  // Déterminer le type de fichier
  if (file.type.startsWith('image/')) {
    formData.value.fileType = 'image'
    // Créer une preview pour les images
    const reader = new FileReader()
    reader.onload = (e) => {
      formData.value.filePreview = e.target.result
    }
    reader.readAsDataURL(file)
  } else if (file.type === 'application/pdf') {
    formData.value.fileType = 'pdf'
    formData.value.filePreview = null
  }
}

async function handleSubmit() {
  if (loading.value) return

  loading.value = true

  try {
    // Vérifier d'abord que l'utilisateur est toujours authentifié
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

    // Créer FormData pour envoyer le fichier
    const formDataToSend = new FormData()
    formDataToSend.append('type', formData.value.type)
    formDataToSend.append('name', formData.value.name)
    
    if (formData.value.file) {
      formDataToSend.append('file', formData.value.file)
    }
    
    if (formData.value.type === 'document_administratif' && formData.value.expirationDate) {
      formDataToSend.append('expirationDate', formData.value.expirationDate)
    }
    
    if (formData.value.type === 'facture') {
      if (formData.value.dueDateIndefinite) {
        formDataToSend.append('dueDateIndefinite', 'true')
      } else if (formData.value.dueDate) {
        formDataToSend.append('dueDate', formData.value.dueDate)
      }
      if (formData.value.paymentFrequency) {
        formDataToSend.append('paymentFrequency', formData.value.paymentFrequency)
      }
      if (formData.value.price !== null && formData.value.price !== '') {
        formDataToSend.append('price', formData.value.price)
      }
      if (formData.value.currency) {
        formDataToSend.append('currency', formData.value.currency)
      }
      if (formData.value.creditCardId) {
        formDataToSend.append('creditCardId', formData.value.creditCardId)
      }
      if (formData.value.startDate) {
        formDataToSend.append('startDate', formData.value.startDate)
      }
      if (formData.value.paymentDay !== null && formData.value.paymentDay !== '') {
        formDataToSend.append('paymentDay', formData.value.paymentDay)
      }
    }

    const response = await fetch(`${API_URL}/api/documents`, {
      method: 'POST',
      credentials: 'include',
      body: formDataToSend
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Erreur inconnue' }))
      console.error('Erreur serveur:', response.status, errorData)
      
      if (response.status === 401) {
        // Session expirée ou non authentifié
        emit('error', 'Votre session a expiré. Veuillez vous reconnecter.')
        setTimeout(() => {
          window.location.href = '/'
        }, 2000)
        return
      }
      
      throw new Error(errorData.error || 'Erreur lors de l\'ajout du document')
    }

    const document = await response.json()
    emit('success', document)
    closeModal()
  } catch (error) {
    console.error('Erreur ajout document:', error)
    emit('error', error.message || 'Erreur lors de l\'ajout du document')
  } finally {
    loading.value = false
  }
}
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

.form-input {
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
  width: 100%;
  padding: 0.75rem;
  padding-right: 2.5rem;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 0.875rem;
  font-family: 'Inter', sans-serif;
  transition: border-color 0.2s ease;
  box-sizing: border-box;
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

.file-upload {
  position: relative;
}

.file-input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.file-label {
  display: inline-flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
  border: 1px dashed #e0e0e0;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #fafafa;
  color: #666;
  font-size: 0.875rem;
}

.file-label .file-placeholder {
  margin-left: 0.5rem;
}

.file-label:hover {
  border-color: #4285f4;
  background: #f0f4ff;
  color: #4285f4;
}

.file-label:hover .file-name {
  color: #4285f4 !important;
}

.file-placeholder {
  color: inherit;
  margin-left: 0.5rem;
}

.file-name {
  color: #4285f4;
  font-weight: 500;
  margin-left: 0.5rem;
}

.file-preview {
  margin-top: 0.75rem;
  padding: 0.75rem;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  background: #fafafa;
}

.file-preview img {
  max-width: 100%;
  max-height: 200px;
  border-radius: 4px;
}

.pdf-preview {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #666;
}

.pdf-preview i {
  font-size: 1.5rem;
  color: #dc3545;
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

.checkbox-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  justify-content: flex-start;
}

.checkbox-input {
  width: auto;
  margin: 0;
  cursor: pointer;
}

.checkbox-label {
  margin: 0;
  margin-top: 2px;
  font-weight: 400;
  cursor: pointer;
  user-select: none;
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

  .file-label {
    background: #252525;
    border-color: #333;
    color: #9ca3af;
  }

  .file-preview {
    background: #252525;
    border-color: #333;
  }

  .file-name {
    color: #ffffff;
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


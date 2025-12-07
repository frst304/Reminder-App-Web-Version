<template>
  <div v-if="visible" class="modal-overlay" @click.self="closeModal">
    <div class="modal-container">
      <div class="modal-header">
        <h3>Ajouter une carte bancaire</h3>
        <button class="close-btn" @click="closeModal">
          <i class="pi pi-times"></i>
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="modal-content">
        <!-- Banque -->
        <div class="form-group">
          <label for="bank">Banque *</label>
          <select id="bank" v-model="formData.bank" required class="form-select">
            <option value="" disabled>Sélectionnez une banque</option>
            <optgroup label="Banques traditionnelles">
              <option value="BNP Paribas">BNP Paribas</option>
              <option value="Crédit Agricole">Crédit Agricole</option>
              <option value="Société Générale">Société Générale</option>
              <option value="LCL">LCL</option>
              <option value="Crédit Mutuel">Crédit Mutuel</option>
              <option value="Banque Populaire">Banque Populaire</option>
              <option value="CIC">CIC</option>
              <option value="HSBC">HSBC</option>
              <option value="ING">ING</option>
              <option value="Crédit Lyonnais">Crédit Lyonnais</option>
              <option value="La Banque Postale">La Banque Postale</option>
              <option value="Crédit du Nord">Crédit du Nord</option>
              <option value="Banque Palatine">Banque Palatine</option>
            </optgroup>
            <optgroup label="Banques en ligne">
              <option value="Boursorama">Boursorama</option>
              <option value="Fortuneo">Fortuneo</option>
              <option value="Hello bank!">Hello bank!</option>
              <option value="Monabanq">Monabanq</option>
              <option value="Orange Bank">Orange Bank</option>
              <option value="N26">N26</option>
              <option value="Revolut">Revolut</option>
              <option value="Nalo">Nalo</option>
              <option value="BforBank">BforBank</option>
              <option value="ING Direct">ING Direct</option>
            </optgroup>
            <option value="Autre">Autre</option>
          </select>
        </div>

        <!-- Numéro de carte -->
        <div class="form-group">
          <label for="cardNumber">Numéro de carte *</label>
          <input
            id="cardNumber"
            v-model="formData.cardNumber"
            type="text"
            placeholder="1234 5678 9012 3456"
            required
            class="form-input"
            maxlength="19"
            @input="formatCardNumber"
          />
          <small class="form-hint">Format: 1234 5678 9012 3456</small>
        </div>

        <!-- Date d'expiration -->
        <div class="form-group">
          <label for="expirationDate">Date d'expiration *</label>
          <input
            id="expirationDate"
            v-model="formData.expirationDate"
            type="month"
            required
            class="form-input"
            :min="minDate"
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
import { ref, watch, computed } from 'vue'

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
  bank: '',
  cardNumber: '',
  expirationDate: ''
})

const minDate = computed(() => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
})

// Réinitialiser le formulaire quand le modal se ferme
watch(() => props.visible, (newVal) => {
  if (!newVal) {
    resetForm()
  }
})

function resetForm() {
  formData.value = {
    bank: '',
    cardNumber: '',
    expirationDate: ''
  }
}

function closeModal() {
  emit('close')
}

function formatCardNumber(event) {
  let value = event.target.value.replace(/\s/g, '')
  let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value
  if (formattedValue.length > 19) {
    formattedValue = formattedValue.slice(0, 19)
  }
  formData.value.cardNumber = formattedValue
}

async function handleSubmit() {
  if (loading.value) return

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

    const response = await fetch(`${API_URL}/api/credit-cards`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        bank: formData.value.bank,
        cardNumber: formData.value.cardNumber,
        expirationDate: formData.value.expirationDate + '-01' // Ajouter le jour pour créer une date complète
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Erreur inconnue' }))
      throw new Error(errorData.error || 'Erreur lors de l\'ajout de la carte')
    }

    const creditCard = await response.json()
    emit('success', creditCard)
    closeModal()
  } catch (error) {
    console.error('Erreur ajout carte:', error)
    emit('error', error.message || 'Erreur lors de l\'ajout de la carte')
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


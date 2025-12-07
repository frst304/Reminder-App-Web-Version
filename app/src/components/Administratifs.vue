<template>
  <div class="administratifs-container">
    <div class="page-header">
      <div class="header-left">
        <button 
          v-if="!sidebarCollapsed && windowWidth <= 768"
          class="sidebar-close-btn"
          @click="toggleSidebar"
        >
          <i class="pi pi-times"></i>
        </button>
        <h2>Administratifs</h2>
      </div>
      
      <!-- Onglets au centre -->
      <div class="tabs-container">
        <button 
          class="tab-button" 
          :class="{ active: activeTab === 'documents' }"
          @click="activeTab = 'documents'"
        >
          <i class="pi pi-file"></i>
          <span>Documents</span>
          <span v-if="documents.length > 0" class="tab-badge">{{ documents.length }}</span>
        </button>
        <button 
          class="tab-button" 
          :class="{ active: activeTab === 'factures' }"
          @click="activeTab = 'factures'"
        >
          <i class="pi pi-receipt"></i>
          <span>Factures</span>
          <span v-if="factures.length > 0" class="tab-badge">{{ factures.length }}</span>
        </button>
      </div>
      
      <button class="btn-add" @click="showModal = true">
        <i class="pi pi-plus"></i>
        <span class="btn-text">Ajouter un document</span>
      </button>
    </div>

    <div class="page-content">
      <!-- Section Documents -->
      <div v-if="activeTab === 'documents'">
        <div v-if="loading" class="loading-container">
          <p>Chargement des documents...</p>
        </div>
        <div v-else-if="documents.length === 0" class="empty-state">
          <i class="pi pi-inbox empty-icon"></i>
          <p>Aucun document administratif</p>
        </div>
        <div v-else class="documents-grid">
          <div 
            v-for="document in documents" 
            :key="document._id" 
            class="document-card"
          >
            <div class="document-header">
              <div class="document-icon">
                <i v-if="document.fileType === 'pdf'" class="pi pi-file-pdf"></i>
                <i v-else-if="document.fileType === 'image'" class="pi pi-image"></i>
                <i v-else class="pi pi-file"></i>
              </div>
              <h3 class="document-name">{{ document.name }}</h3>
              <button 
                class="btn-delete" 
                @click="deleteDocument(document._id)"
                title="Supprimer"
              >
                <i class="pi pi-trash"></i>
              </button>
            </div>
            <div class="document-body">
              <div v-if="document.fileUrl" class="document-file">
                <a 
                  :href="`${API_URL}${document.fileUrl}`" 
                  target="_blank"
                  class="file-link"
                >
                  <i class="pi pi-external-link"></i>
                  <span>Voir le fichier</span>
                </a>
              </div>
              <div v-if="document.expirationDate" class="document-date">
                <div class="date-badge">
                  <i class="pi pi-calendar"></i>
                  <div class="date-content">
                    <span class="date-label">Expire le</span>
                    <span class="date-value">{{ formatDate(document.expirationDate) }}</span>
                  </div>
                </div>
              </div>
              <div v-else class="document-date">
                <div class="date-badge no-date">
                  <i class="pi pi-info-circle"></i>
                  <span>Aucune date d'expiration</span>
                </div>
              </div>
              <div v-if="document.expirationDate && document.type === 'document_administratif'" class="document-actions">
                <a 
                  v-if="document.googleCalendarEventId"
                  :href="getGoogleCalendarDateUrl(document.expirationDate, 'document')"
                  target="_blank"
                  class="btn-google-calendar btn-google-calendar-link"
                  title="Ouvrir Google Calendar à la date du rappel"
                >
                  <i class="pi pi-calendar"></i>
                  <span>Ouvrir Google Calendar</span>
                </a>
                <button 
                  v-else
                  @click="addToGoogleCalendar(document._id, 'document')"
                  class="btn-google-calendar"
                  :disabled="addingToCalendar === document._id"
                  title="Ajouter un rappel à Google Calendar (3 mois avant l'expiration)"
                >
                  <i class="pi pi-calendar-plus"></i>
                  <span v-if="addingToCalendar !== document._id">Ajouter à Google Calendar</span>
                  <span v-else>Ajout en cours...</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Section Factures -->
      <div v-if="activeTab === 'factures'">
        <div v-if="loading" class="loading-container">
          <p>Chargement des factures...</p>
        </div>
        <div v-else-if="factures.length === 0" class="empty-state">
          <i class="pi pi-inbox empty-icon"></i>
          <p>Aucune facture</p>
        </div>
        <div v-else class="documents-grid">
          <div 
            v-for="facture in factures" 
            :key="facture._id" 
            class="document-card facture-card"
          >
            <div class="document-header">
              <div class="document-icon">
                <i class="pi pi-receipt"></i>
              </div>
              <h3 class="document-name">{{ facture.name }}</h3>
              <button 
                class="btn-delete" 
                @click="deleteDocument(facture._id)"
                title="Supprimer"
              >
                <i class="pi pi-trash"></i>
              </button>
            </div>
            <div class="document-body">
              <div v-if="facture.fileUrl" class="document-file">
                <a 
                  :href="`${API_URL}${facture.fileUrl}`" 
                  target="_blank"
                  class="file-link"
                >
                  <i class="pi pi-external-link"></i>
                  <span>Voir le fichier</span>
                </a>
              </div>
              <div v-if="facture.price !== null && facture.price !== undefined" class="document-info price-info">
                <div class="info-badge price-badge">
                  <i class="pi pi-euro"></i>
                  <div class="info-content">
                    <span class="info-label">Prix</span>
                    <span class="info-value">{{ formatPrice(facture.price, facture.currency) }}</span>
                  </div>
                </div>
              </div>
              <div v-if="facture.paymentFrequency" class="document-info">
                <div class="info-badge">
                  <i class="pi pi-refresh"></i>
                  <div class="info-content">
                    <span class="info-label">Fréquence</span>
                    <span class="info-value">{{ formatFrequency(facture.paymentFrequency) }}</span>
                  </div>
                </div>
              </div>
              <div v-if="facture.dueDateIndefinite" class="document-date">
                <div class="date-badge indefinite">
                  <i class="pi pi-calendar"></i>
                  <div class="date-content">
                    <span class="date-label">Échéance</span>
                    <span class="date-value">Indéfinie</span>
                  </div>
                </div>
              </div>
              <div v-else-if="facture.dueDate" class="document-date">
                <div class="date-badge">
                  <i class="pi pi-calendar"></i>
                  <div class="date-content">
                    <span class="date-label">Échéance le</span>
                    <span class="date-value">{{ formatDate(facture.dueDate) }}</span>
                  </div>
                </div>
              </div>
              <div v-else class="document-date">
                <div class="date-badge no-date">
                  <i class="pi pi-info-circle"></i>
                  <span>Aucune date d'échéance</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <AddDocumentModal 
      :visible="showModal" 
      @close="showModal = false"
      @success="handleDocumentAdded"
      @error="handleDocumentError"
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
import { ref, onMounted, computed, inject, onUnmounted } from 'vue'
import AddDocumentModal from './AddDocumentModal.vue'
import ToastNotification from './ToastNotification.vue'
import ConfirmModal from './ConfirmModal.vue'
import { useToast } from '../composables/useToast'

const API_URL = 'http://localhost:5000'

const showModal = ref(false)
const allDocuments = ref([])
const loading = ref(true)
const activeTab = ref('documents')
const addingToCalendar = ref(null)
const { toast, showSuccess, showError, hideToast } = useToast()

const sidebarCollapsed = inject('sidebarCollapsed', ref(true))
const toggleSidebar = inject('toggleSidebar', () => {})

const windowWidth = ref(window.innerWidth)

function handleResize() {
  windowWidth.value = window.innerWidth
}

onMounted(() => {
  fetchDocuments()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})

const confirmModal = ref({
  visible: false,
  title: 'Confirmation',
  message: '',
  documentId: null
})

// Filtrer les documents administratifs
const documents = computed(() => {
  return allDocuments.value.filter(
    doc => doc.type === 'document_administratif'
  )
})

// Filtrer les factures
const factures = computed(() => {
  return allDocuments.value.filter(
    doc => doc.type === 'facture'
  )
})

// Récupérer tous les documents (documents administratifs et factures)
async function fetchDocuments() {
  loading.value = true
  try {
    const response = await fetch(`${API_URL}/api/documents`, {
      credentials: 'include'
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des documents')
    }

    allDocuments.value = await response.json()
  } catch (error) {
    console.error('Erreur récupération documents:', error)
    showError('Erreur lors du chargement des documents')
  } finally {
    loading.value = false
  }
}

// Supprimer un document
function deleteDocument(documentId) {
  confirmModal.value = {
    visible: true,
    title: 'Supprimer le document',
    message: 'Êtes-vous sûr de vouloir supprimer ce document ?',
    documentId
  }
}

async function handleConfirmDelete() {
  const documentId = confirmModal.value.documentId
  confirmModal.value.visible = false

  try {
    const response = await fetch(`${API_URL}/api/documents/${documentId}`, {
      method: 'DELETE',
      credentials: 'include'
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression')
    }

    showSuccess('Document supprimé avec succès !')
    // Rafraîchir la liste
    await fetchDocuments()
  } catch (error) {
    console.error('Erreur suppression document:', error)
    showError('Erreur lors de la suppression du document')
  }
}

function handleCancelDelete() {
  confirmModal.value.visible = false
}

// Formater la date
function formatDate(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

// Formater le prix
function formatPrice(price, currency = 'EUR') {
  if (price === null || price === undefined) return ''
  const formattedPrice = parseFloat(price).toFixed(2)
  return `${formattedPrice} ${currency}`
}

// Formater la fréquence de paiement
function formatFrequency(frequency) {
  const frequencies = {
    monthly: 'Mensuel',
    quarterly: 'Trimestriel',
    biannual: 'Semestriel',
    annual: 'Annuel'
  }
  return frequencies[frequency] || frequency
}

function handleDocumentAdded(document) {
  showSuccess('Document ajouté avec succès !')
  // Rafraîchir la liste des documents
  fetchDocuments()
  // Basculer vers l'onglet approprié selon le type de document ajouté
  if (document.type === 'facture') {
    activeTab.value = 'factures'
  } else {
    activeTab.value = 'documents'
  }
}

function handleDocumentError(errorMessage) {
  showError(errorMessage)
}

// Ajouter un rappel à Google Calendar
async function addToGoogleCalendar(id, type) {
  if (addingToCalendar.value === id) return
  
  addingToCalendar.value = id
  try {
    const endpoint = type === 'document' 
      ? `/api/calendar/add-document-reminder/${id}`
      : `/api/calendar/add-card-reminder/${id}`
    
    const response = await fetch(`${API_URL}${endpoint}`, {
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
      const doc = allDocuments.value.find(d => d._id === id)
      if (doc && doc.expirationDate) {
        window.open(getGoogleCalendarDateUrl(doc.expirationDate, 'document'), '_blank')
      }
      return
    }
    
    // Mettre à jour le document avec l'ID de l'événement
    if (data.event && data.event.id) {
      const docIndex = allDocuments.value.findIndex(d => d._id === id)
      if (docIndex !== -1) {
        allDocuments.value[docIndex].googleCalendarEventId = data.event.id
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
function getGoogleCalendarDateUrl(expirationDate, type) {
  const expiration = new Date(expirationDate)
  let reminderDate
  
  if (type === 'document') {
    // Pour les documents : 3 mois avant l'expiration
    reminderDate = new Date(expiration)
    reminderDate.setMonth(reminderDate.getMonth() - 3)
  } else {
    // Pour les cartes : 1er du mois avant l'expiration
    reminderDate = new Date(expiration.getFullYear(), expiration.getMonth() - 1, 1)
  }
  
  // Formater la date au format /r/week/YYYY/M/D
  const year = reminderDate.getFullYear()
  const month = reminderDate.getMonth() + 1 // 1-12
  const day = reminderDate.getDate()
  
  // Utiliser la vue semaine pour afficher la semaine contenant la date
  return `https://calendar.google.com/calendar/u/0/r/week/${year}/${month}/${day}`
}
</script>

<style scoped>
.administratifs-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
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
  flex-shrink: 0;
}

.sidebar-close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  color: #666;
  transition: all 0.2s ease;
}

.sidebar-close-btn:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #4285f4;
}

.sidebar-close-btn i {
  font-size: 1.25rem;
}

.header-icon {
  font-size: 1.25rem;
  color: #666;
}

h2 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #1a1a1a;
  white-space: nowrap;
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
  flex-shrink: 0;
}

.btn-add:hover {
  background: #3367d6;
}

.tabs-container {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  flex: 1;
  justify-content: center;
}

.tab-button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  background: transparent;
  border: none;
  outline: none;
  color: #666;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.tab-button:hover {
  color: #4285f4;
  background: #f5f5f5;
}

.tab-button.active {
  color: #4285f4;
  background: #f0f4ff;
}

.tab-button i {
  font-size: 1rem;
}

.tab-badge {
  background: #4285f4;
  color: #ffffff;
  border-radius: 12px;
  padding: 0.125rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  min-width: 20px;
  text-align: center;
}

.tab-button.active .tab-badge {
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

.documents-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1.5rem;
}

.document-card {
  background: #ffffff;
  border: 1px solid #e8eaed;
  border-radius: 16px;
  padding: 1.75rem;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.document-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: #4285f4;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.document-card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
  border-color: #d0d3d6;
}

.document-card:hover::before {
  opacity: 1;
}

.document-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.25rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #f0f0f0;
}

.document-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #4285f4 0%, #1a73e8 100%);
  border-radius: 12px;
  color: #ffffff;
  font-size: 1.5rem;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(66, 133, 244, 0.3);
}

.document-body {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.document-name {
  flex: 1;
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
  word-break: break-word;
  line-height: 1.4;
}

.btn-delete {
  background: #fef2f2;
  border: none;
  color: #dc3545;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 8px;
  transition: all 0.2s ease;
  flex-shrink: 0;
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

.document-file {
  display: flex;
  align-items: center;
  margin-bottom: 0.5rem;
}

.file-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: #4285f4;
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  background: #f0f4ff;
  transition: all 0.2s ease;
}

.file-link:hover {
  background: #e0e8ff;
  color: #3367d6;
  transform: translateX(2px);
}

.document-date,
.document-info {
  display: flex;
  align-items: center;
}

.date-badge,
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

.date-badge:hover,
.info-badge:hover {
  background: #f0f1f3;
  transform: translateX(2px);
}

.date-badge i,
.info-badge i {
  font-size: 1.125rem;
  color: #4285f4;
  flex-shrink: 0;
}

.date-content,
.info-content {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  flex: 1;
}

.date-label,
.info-label {
  font-size: 0.75rem;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  font-weight: 500;
}

.date-value,
.info-value {
  font-size: 0.9375rem;
  color: #1a1a1a;
  font-weight: 600;
}

.date-badge.no-date {
  background: #fff4e6;
}

.date-badge.no-date i {
  color: #f59e0b;
}

.date-badge.no-date span {
  color: #92400e;
  font-size: 0.875rem;
}

.document-actions {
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

.date-badge.indefinite {
  background: #f0f9ff;
}

.date-badge.indefinite i {
  color: #0ea5e9;
}

.price-badge {
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
}

.price-badge i {
  color: #0ea5e9;
  font-size: 1.25rem;
}

.price-info .info-value {
  color: #0ea5e9;
  font-size: 1rem;
  font-weight: 700;
}

.facture-card .document-icon {
  background: linear-gradient(135deg, #4285f4 0%, #1a73e8 100%);
  box-shadow: 0 4px 12px rgba(66, 133, 244, 0.3);
}

p {
  color: #666;
}

@media (max-width: 768px) {
  .page-header {
    padding: 0 1rem;
    height: 60px;
    gap: 1rem;
  }

  h2 {
    font-size: 0.95rem;
  }

  .header-icon {
    font-size: 0.9rem;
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

  .tabs-container {
    gap: 0.25rem;
  }

  .tab-button {
    padding: 0.5rem 0.75rem;
    font-size: 0.8125rem;
  }

  .tab-button span:not(.tab-badge) {
    display: none;
  }

  .documents-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }

  .document-card {
    padding: 1rem;
  }
}

@media (prefers-color-scheme: dark) {
  .page-header {
    background: #1a1a1a;
    border-bottom-color: #333;
  }

  .header-icon {
    color: #9ca3af;
  }

  h2 {
    color: #ffffff;
  }

  .tab-button {
    color: #9ca3af;
  }

  .tab-button:hover {
    background: #2a2a2a;
    color: #4285f4;
  }

  .tab-button.active {
    background: #2a2a2a;
    color: #4285f4;
  }

  .document-card {
    background: #1e1e1e;
    border-color: #333;
  }

  .document-card:hover {
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    border-color: #404040;
  }

  .document-header {
    border-bottom-color: #2a2a2a;
  }

  .document-name {
    color: #ffffff;
  }

  .file-link {
    background: #252525;
    color: #60a5fa;
  }

  .file-link:hover {
    background: #2a2a2a;
    color: #93c5fd;
  }

  .date-badge,
  .info-badge {
    background: #252525;
  }

  .date-badge:hover,
  .info-badge:hover {
    background: #2a2a2a;
  }

  .date-label,
  .info-label {
    color: #9ca3af;
  }

  .date-value,
  .info-value {
    color: #e5e7eb;
  }

  .date-badge.no-date {
    background: #2a1f0f;
  }

  .date-badge.no-date span {
    color: #fbbf24;
  }

  .date-badge.indefinite {
    background: #0f172a;
  }

  .price-badge {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  }

  .price-info .info-value {
    color: #60a5fa;
  }

  .btn-delete {
    background: #2a1f1f;
  }

  .btn-delete:hover {
    background: #3a2525;
  }

  .empty-icon {
    color: #666;
  }

  p {
    color: #b0b0b0;
  }

  .sidebar-close-btn {
    color: #9ca3af;
  }

  .sidebar-close-btn:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #60a5fa;
  }
}

[data-theme="dark"] .page-header {
  background: #1a1a1a;
  border-bottom-color: #333;
}

[data-theme="dark"] h2 {
  color: #ffffff;
}

[data-theme="dark"] .sidebar-close-btn {
  color: #9ca3af;
}

[data-theme="dark"] .sidebar-close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #60a5fa;
}

[data-theme="dark"] .btn-google-calendar {
  background: #4285f4;
}

[data-theme="dark"] .btn-google-calendar:hover {
  background: #1a73e8;
}
</style>


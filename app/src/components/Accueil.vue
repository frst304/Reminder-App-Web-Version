<template>
  <div class="accueil-container">
    <div class="page-header">
      <div class="header-left">
        <button 
          v-if="!sidebarCollapsed && windowWidth <= 768"
          class="sidebar-close-btn"
          @click="toggleSidebar"
        >
          <i class="pi pi-times"></i>
        </button>
        <h2>Accueil</h2>
      </div>
    </div>
    <div class="page-content">
      <!-- Statistiques rapides -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon subscriptions">
            <i class="pi pi-star"></i>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ totalSubscriptions }}</div>
            <div class="stat-label">Abonnements</div>
            <div class="stat-amount">{{ formatCurrency(totalSubscriptionsAmount) }}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon invoices">
            <i class="pi pi-receipt"></i>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ totalInvoices }}</div>
            <div class="stat-label">Factures</div>
            <div class="stat-amount">{{ formatCurrency(totalInvoicesAmount) }}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon cards">
            <i class="pi pi-credit-card"></i>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ creditCards.length }}</div>
            <div class="stat-label">Cartes bancaires</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon documents">
            <i class="pi pi-file"></i>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ documents.length }}</div>
            <div class="stat-label">Documents</div>
          </div>
        </div>
      </div>

      <!-- Calendrier et Événements à venir côte à côte -->
      <div class="calendar-events-container">
        <!-- Calendrier des échéances -->
        <div class="dashboard-section calendar-section-small">
          <h3 class="section-title">Calendrier des échéances</h3>
          <div class="calendar-container-small">
            <div class="calendar-header-small">
              <button 
                class="calendar-nav-btn-small" 
                @click="previousMonth"
                :disabled="isCurrentMonth"
                :class="{ 'disabled': isCurrentMonth }"
              >
                <i class="pi pi-chevron-left"></i>
              </button>
              <div class="calendar-date-selectors">
                <select v-model="selectedMonth" @change="updateCalendarDate" class="calendar-month-select">
                  <option v-for="(month, index) in months" :key="index" :value="index">
                    {{ month }}
                  </option>
                </select>
                <select v-model="selectedYear" @change="updateCalendarDate" class="calendar-year-select">
                  <option v-for="year in availableYears" :key="year" :value="year">
                    {{ year }}
                  </option>
                </select>
              </div>
              <button class="calendar-nav-btn-small" @click="nextMonth">
                <i class="pi pi-chevron-right"></i>
              </button>
            </div>
            <div class="calendar-grid-small">
              <div class="calendar-day-header-small" v-for="day in weekDays" :key="day">
                {{ day }}
              </div>
              <div 
                v-for="day in calendarDays" 
                :key="day.date"
                class="calendar-day-small"
                :class="{ 
                  'other-month': !day.currentMonth,
                  'today': day.isToday,
                  'has-event': day.events.length > 0,
                  'past-day': day.isPast,
                  'has-document': day.events.some(e => e.type === 'document'),
                  'has-invoice': day.events.some(e => e.type === 'invoice'),
                  'has-card': day.events.some(e => e.type === 'card'),
                  'has-subscription': day.events.some(e => e.type === 'subscription')
                }"
              >
                <span class="day-number-small">{{ day.day }}</span>
                <div class="day-events-small">
                  <div 
                    v-for="(event, idx) in day.events.slice(0, 2)" 
                    :key="idx"
                    class="event-dot-small"
                    :class="[event.type, { 'event-dot-reminder': event.isReminder }]"
                    :title="event.title"
                  ></div>
                  <span v-if="day.events.length > 2" class="more-events-small">+{{ day.events.length - 2 }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Événements à venir -->
        <div class="dashboard-section events-section">
          <h3 class="section-title">Événements à venir</h3>
          <div class="upcoming-events">
            <div 
              v-for="event in upcomingEvents" 
              :key="event.id"
              class="event-card"
              :class="event.type"
            >
              <div class="event-icon">
                <i :class="getEventIcon(event.type)"></i>
              </div>
              <div class="event-content">
                <div class="event-title">{{ event.title }}</div>
                <div class="event-date">{{ formatEventDate(event.date) }}</div>
                <div v-if="event.affectedSubscriptions && event.affectedSubscriptions.length > 0" class="event-affected">
                  <span class="affected-label">Abonnements affectés :</span>
                  <span v-for="(sub, idx) in event.affectedSubscriptions" :key="idx" class="affected-item">
                    {{ sub.serviceName }}{{ idx < event.affectedSubscriptions.length - 1 ? ', ' : '' }}
                  </span>
                </div>
              </div>
            </div>
            <div v-if="upcomingEvents.length === 0" class="no-events">
              <i class="pi pi-calendar-times"></i>
              <p>Aucun événement à venir</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { inject, ref, onMounted, onUnmounted, computed } from 'vue'

const API_URL = 'http://localhost:5000'

const sidebarCollapsed = inject('sidebarCollapsed', ref(true))
const toggleSidebar = inject('toggleSidebar', () => {})

const windowWidth = ref(window.innerWidth)

const subscriptions = ref([])
const invoices = ref([])
const creditCards = ref([])
const documents = ref([])
const loading = ref(true)

const currentDate = ref(new Date())
const selectedMonth = ref(new Date().getMonth())
const selectedYear = ref(new Date().getFullYear())

const weekDays = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const months = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
]

// Années disponibles (année actuelle + 5 ans)
const availableYears = computed(() => {
  const currentYear = new Date().getFullYear()
  const years = []
  for (let i = 0; i <= 5; i++) {
    years.push(currentYear + i)
  }
  return years
})

// Vérifier si on est sur le mois actuel
const isCurrentMonth = computed(() => {
  const today = new Date()
  return selectedMonth.value === today.getMonth() && selectedYear.value === today.getFullYear()
})

function handleResize() {
  windowWidth.value = window.innerWidth
}

// Charger toutes les données
async function fetchAllData() {
  loading.value = true
  try {
    const [subsRes, docsRes, cardsRes] = await Promise.all([
      fetch(`${API_URL}/api/subscriptions`, { credentials: 'include' }),
      fetch(`${API_URL}/api/documents`, { credentials: 'include' }),
      fetch(`${API_URL}/api/credit-cards`, { credentials: 'include' })
    ])

    if (subsRes.ok) subscriptions.value = await subsRes.json()
    if (docsRes.ok) {
      const allDocs = await docsRes.json()
      documents.value = allDocs.filter(d => d.type === 'document_administratif')
      invoices.value = allDocs.filter(d => d.type === 'facture')
    }
    if (cardsRes.ok) creditCards.value = await cardsRes.json()
  } catch (error) {
    console.error('Erreur chargement données:', error)
  } finally {
    loading.value = false
  }
}

// Statistiques
const totalSubscriptions = computed(() => subscriptions.value.length)
const totalInvoices = computed(() => invoices.value.length)

const totalSubscriptionsAmount = computed(() => {
  return subscriptions.value.reduce((sum, sub) => {
    const monthlyAmount = getMonthlyAmount(sub.price, sub.paymentFrequency)
    return sum + monthlyAmount
  }, 0)
})

const totalInvoicesAmount = computed(() => {
  return invoices.value.reduce((sum, inv) => {
    const monthlyAmount = inv.price ? getMonthlyAmount(inv.price, inv.paymentFrequency) : 0
    return sum + monthlyAmount
  }, 0)
})

// Calculer le montant mensuel selon la fréquence
function getMonthlyAmount(price, frequency) {
  if (!price) return 0
  switch (frequency) {
    case 'monthly': return price
    case 'quarterly': return price / 3
    case 'biannual': return price / 6
    case 'annual': return price / 12
    default: return 0
  }
}

// Données mensuelles pour les graphiques (6 derniers mois)
const monthlySubscriptionData = computed(() => {
  const months = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const monthLabel = date.toLocaleDateString('fr-FR', { month: 'short' })
    const amount = subscriptions.value.reduce((sum, sub) => {
      return sum + getMonthlyAmount(sub.price, sub.paymentFrequency)
    }, 0)
    months.push({ label: monthLabel, amount, percentage: 0 })
  }
  
  const maxAmount = Math.max(...months.map(m => m.amount), 1)
  months.forEach(month => {
    month.percentage = (month.amount / maxAmount) * 100
  })
  
  return months
})

const monthlyInvoiceData = computed(() => {
  const months = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const monthLabel = date.toLocaleDateString('fr-FR', { month: 'short' })
    const amount = invoices.value.reduce((sum, inv) => {
      return sum + (inv.price ? getMonthlyAmount(inv.price, inv.paymentFrequency) : 0)
    }, 0)
    months.push({ label: monthLabel, amount, percentage: 0 })
  }
  
  const maxAmount = Math.max(...months.map(m => m.amount), 1)
  months.forEach(month => {
    month.percentage = (month.amount / maxAmount) * 100
  })
  
  return months
})

// Calendrier
const currentMonthLabel = computed(() => {
  return `${months[selectedMonth.value]} ${selectedYear.value}`
})

const calendarDays = computed(() => {
  const year = selectedYear.value
  const month = selectedMonth.value
  
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startDate = new Date(firstDay)
  startDate.setDate(startDate.getDate() - firstDay.getDay())
  
  const days = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  for (let i = 0; i < 42; i++) {
    const date = new Date(startDate)
    date.setDate(startDate.getDate() + i)
    
    const dateStr = date.toISOString().split('T')[0]
    const isToday = date.getTime() === today.getTime()
    const isCurrentMonth = date.getMonth() === month
    
    const events = getEventsForDate(date)
    
    days.push({
      date: dateStr,
      day: date.getDate(),
      currentMonth: isCurrentMonth,
      isToday,
      events
    })
  }
  
  return days
})

// Fonction pour calculer les dates de paiement récurrentes
function getPaymentDates(startDate, paymentDay, paymentFrequency, maxDate, dueDate = null, dueDateIndefinite = false) {
  const dates = []
  if (!startDate || !paymentFrequency) return dates
  
  const start = new Date(startDate)
  start.setHours(0, 0, 0, 0)
  const end = new Date(maxDate)
  end.setHours(23, 59, 59, 999)
  
  // Si une date d'échéance est fournie et n'est pas indéfinie, ne pas dépasser cette date
  let stopDate = end
  if (dueDate && !dueDateIndefinite) {
    const due = new Date(dueDate)
    due.setHours(23, 59, 59, 999)
    if (due < end) {
      stopDate = due
    }
  }
  
  const day = paymentDay || 1
  let currentDate = new Date(start.getFullYear(), start.getMonth(), day)
  
  // Si le jour de paiement est avant la date de début, commencer au mois suivant
  if (currentDate < start) {
    currentDate = new Date(start.getFullYear(), start.getMonth() + 1, day)
  }
  
  const frequencyMonths = {
    monthly: 1,
    quarterly: 3,
    biannual: 6,
    annual: 12
  }
  
  const monthsToAdd = frequencyMonths[paymentFrequency] || 1
  
  while (currentDate <= stopDate) {
    if (currentDate >= start) {
      dates.push(new Date(currentDate))
    }
    currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + monthsToAdd, day)
  }
  
  return dates
}

function getEventsForDate(date) {
  const events = []
  const dateStr = date.toISOString().split('T')[0]
  const dateObj = new Date(date)
  dateObj.setHours(0, 0, 0, 0)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  // Ne pas afficher les événements passés
  if (dateObj < today) {
    return events
  }
  
  // Documents expirant (rappels)
  documents.value.forEach(doc => {
    if (doc.expirationDate) {
      const expDate = new Date(doc.expirationDate)
      expDate.setHours(0, 0, 0, 0)
      const expDateStr = expDate.toISOString().split('T')[0]
      if (expDateStr === dateStr && expDate >= today) {
        events.push({
          type: 'document',
          title: `Expiration: ${doc.name}`,
          isReminder: true
        })
      }
    }
  })
  
  // Factures - paiements récurrents
  invoices.value.forEach(inv => {
    if (inv.startDate && inv.paymentFrequency) {
      // Ne pas afficher les paiements après la date d'échéance
      const paymentDates = getPaymentDates(
        inv.startDate, 
        inv.paymentDay, 
        inv.paymentFrequency, 
        dateObj,
        inv.dueDate,
        inv.dueDateIndefinite
      )
      const hasPayment = paymentDates.some(pd => {
        const pdStr = pd.toISOString().split('T')[0]
        return pdStr === dateStr
      })
      
      if (hasPayment) {
        const price = inv.price ? `${inv.price} ${inv.currency || 'EUR'}` : ''
        events.push({
          type: 'invoice',
          title: `Paiement: ${inv.name}`,
          description: price ? `Facture de ${price}` : inv.name,
          isPayment: true,
          price: price
        })
      }
    }
    
    // Factures échéance (rappels)
    if (inv.dueDate && !inv.dueDateIndefinite) {
      const dueDate = new Date(inv.dueDate)
      dueDate.setHours(0, 0, 0, 0)
      const dueDateStr = dueDate.toISOString().split('T')[0]
      if (dueDateStr === dateStr && dueDate >= today) {
        events.push({
          type: 'invoice',
          title: `Échéance: ${inv.name}`,
          isReminder: true
        })
      }
    }
  })
  
  // Abonnements - paiements récurrents
  subscriptions.value.forEach(sub => {
    if (sub.startDate && sub.paymentFrequency) {
      const paymentDates = getPaymentDates(sub.startDate, sub.paymentDay, sub.paymentFrequency, dateObj)
      const hasPayment = paymentDates.some(pd => {
        const pdStr = pd.toISOString().split('T')[0]
        return pdStr === dateStr
      })
      
      if (hasPayment) {
        const price = sub.price ? `${sub.price} ${sub.currency || 'EUR'}` : ''
        events.push({
          type: 'subscription',
          title: `Paiement: ${sub.serviceName}`,
          description: price ? `Abonnement de ${price}` : sub.serviceName,
          isPayment: true,
          price: price
        })
      }
    }
  })
  
  // Cartes expirant (rappels)
  creditCards.value.forEach(card => {
    if (card.expirationDate) {
      const expDate = new Date(card.expirationDate)
      expDate.setHours(0, 0, 0, 0)
      const cardDateStr = expDate.toISOString().split('T')[0]
      if (cardDateStr === dateStr && expDate >= today) {
        const affectedSubs = subscriptions.value.filter(sub => {
          if (!sub.creditCardId) return false
          const subCardId = typeof sub.creditCardId === 'object' ? sub.creditCardId._id : sub.creditCardId
          return subCardId === card._id.toString()
        })
        events.push({
          type: 'card',
          title: `Expiration carte: ${card.bank}`,
          isReminder: true,
          affectedSubscriptions: affectedSubs.map(s => ({ serviceName: s.serviceName }))
        })
      }
    }
  })
  
  return events
}

// Événements à venir (4 prochains)
const upcomingEvents = computed(() => {
  const events = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  // Documents
  documents.value.forEach(doc => {
    if (doc.expirationDate) {
      const expDate = new Date(doc.expirationDate)
      expDate.setHours(0, 0, 0, 0)
      if (expDate >= today) {
        events.push({
          id: `doc-${doc._id}`,
          type: 'document',
          title: `${doc.name} - Expiration`,
          date: expDate,
          affectedSubscriptions: []
        })
      }
    }
  })
  
  // Factures
  invoices.value.forEach(inv => {
    if (inv.dueDate && !inv.dueDateIndefinite) {
      const dueDate = new Date(inv.dueDate)
      dueDate.setHours(0, 0, 0, 0)
      if (dueDate >= today) {
        events.push({
          id: `inv-${inv._id}`,
          type: 'invoice',
          title: `${inv.name} - Échéance`,
          date: dueDate,
          affectedSubscriptions: []
        })
      }
    }
  })
  
  // Cartes
  creditCards.value.forEach(card => {
    if (card.expirationDate) {
      const expDate = new Date(card.expirationDate)
      expDate.setHours(0, 0, 0, 0)
      if (expDate >= today) {
        const affectedSubs = subscriptions.value.filter(sub => {
          if (!sub.creditCardId) return false
          const subCardId = typeof sub.creditCardId === 'object' ? sub.creditCardId._id : sub.creditCardId
          return subCardId === card._id.toString()
        })
        events.push({
          id: `card-${card._id}`,
          type: 'card',
          title: `Carte ${card.bank} - Expiration`,
          date: expDate,
          affectedSubscriptions: affectedSubs.map(s => ({ serviceName: s.serviceName }))
        })
      }
    }
  })
  
  // Trier par date et prendre les 4 premiers
  return events.sort((a, b) => a.date - b.date).slice(0, 4)
})

function previousMonth() {
  if (isCurrentMonth.value) return // Ne pas revenir dans le passé
  
  if (selectedMonth.value === 0) {
    selectedMonth.value = 11
    selectedYear.value--
  } else {
    selectedMonth.value--
  }
  updateCalendarDate()
}

function nextMonth() {
  if (selectedMonth.value === 11) {
    selectedMonth.value = 0
    selectedYear.value++
  } else {
    selectedMonth.value++
  }
  updateCalendarDate()
}

function updateCalendarDate() {
  // S'assurer qu'on ne peut pas aller dans le passé
  const today = new Date()
  const todayMonth = today.getMonth()
  const todayYear = today.getFullYear()
  
  if (selectedYear.value < todayYear || (selectedYear.value === todayYear && selectedMonth.value < todayMonth)) {
    selectedMonth.value = todayMonth
    selectedYear.value = todayYear
  }
  
  currentDate.value = new Date(selectedYear.value, selectedMonth.value, 1)
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('fr-FR', { 
    style: 'currency', 
    currency: 'EUR',
    minimumFractionDigits: 2
  }).format(amount)
}

function formatEventDate(date) {
  return date.toLocaleDateString('fr-FR', { 
    weekday: 'long', 
    day: 'numeric', 
    month: 'long',
    year: 'numeric'
  })
}

function getEventIcon(type) {
  switch (type) {
    case 'document': return 'pi pi-file'
    case 'invoice': return 'pi pi-receipt'
    case 'card': return 'pi pi-credit-card'
    default: return 'pi pi-calendar'
  }
}

onMounted(() => {
  window.addEventListener('resize', handleResize)
  fetchAllData()
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.accueil-container {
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

h2 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #1a1a1a;
}

.page-content {
  padding: 2rem;
  flex: 1;
  overflow-y: auto;
}

/* Statistiques */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: #ffffff;
  border-radius: 12px;
  padding: 1.5rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  border: 1px solid #e0e0e0;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  color: #ffffff;
}

.stat-icon.subscriptions {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.stat-icon.invoices {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.stat-icon.cards {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.stat-icon.documents {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: #1a1a1a;
  line-height: 1.2;
}

.stat-label {
  font-size: 0.875rem;
  color: #666;
  margin-top: 0.25rem;
}

.stat-amount {
  font-size: 0.875rem;
  color: #4285f4;
  font-weight: 600;
  margin-top: 0.25rem;
}

/* Sections */
.dashboard-section {
  background: #ffffff;
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  border: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
}

.calendar-events-container {
  display: flex;
  gap: 2rem;
  align-items: stretch;
  margin-bottom: 2rem;
}

.calendar-section-small {
  flex: 0 0 auto;
  min-width: 450px;
  max-width: 500px;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
}

.events-section {
  flex: 1;
  min-width: 0;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
}

.section-title {
  margin: 0 0 1.5rem 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
}

/* Graphiques */
.charts-container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
}

.chart-card {
  background: #fafafa;
  border-radius: 8px;
  padding: 1rem;
}

.chart-card h4 {
  margin: 0 0 1rem 0;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #666;
}

.chart-wrapper {
  height: 200px;
  display: flex;
  align-items: flex-end;
}

.bar-chart {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  width: 100%;
  height: 100%;
  gap: 0.5rem;
}

.bar-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  position: relative;
}

.bar {
  width: 100%;
  background: linear-gradient(180deg, #4285f4 0%, #357ae8 100%);
  border-radius: 4px 4px 0 0;
  position: relative;
  min-height: 20px;
  transition: all 0.3s ease;
}

.bar:hover {
  opacity: 0.8;
}

.bar-value {
  position: absolute;
  top: -1.5rem;
  left: 50%;
  transform: translateX(-50%);
  font-size: 0.75rem;
  color: #666;
  white-space: nowrap;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.bar-item:hover .bar-value {
  opacity: 1;
}

.bar-label {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  color: #666;
  text-align: center;
}

.invoice-bar {
  background: linear-gradient(180deg, #f5576c 0%, #f093fb 100%);
}

/* Calendrier */
.calendar-container {
  background: #fafafa;
  border-radius: 8px;
  padding: 1rem;
}

/* Calendrier réduit - styles déjà définis plus haut */

.calendar-container-small {
  background: #fafafa;
  border-radius: 8px;
  padding: 0.75rem;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.calendar-header-small {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.75rem;
  gap: 0.5rem;
}

.calendar-nav-btn-small {
  background: transparent;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 0.375rem;
  cursor: pointer;
  color: #666;
  transition: all 0.2s ease;
  font-size: 0.875rem;
  flex-shrink: 0;
}

.calendar-nav-btn-small:hover:not(.disabled) {
  background: #f0f0f0;
  border-color: #4285f4;
  color: #4285f4;
}

.calendar-nav-btn-small.disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.calendar-date-selectors {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  justify-content: center;
}

.calendar-month-select,
.calendar-year-select {
  padding: 0.375rem 0.5rem;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1a1a1a;
  background: #ffffff;
  cursor: pointer;
  transition: all 0.2s ease;
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23333' d='M6 9L1 4h10z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.5rem center;
  background-size: 10px;
  padding-right: 2rem;
}

.calendar-month-select {
  min-width: 100px;
}

.calendar-year-select {
  min-width: 70px;
}

.calendar-month-select:focus,
.calendar-year-select:focus {
  outline: none;
  border-color: #4285f4;
}

.calendar-month-small {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1a1a1a;
}

.calendar-grid-small {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.25rem;
  flex: 1;
}

.calendar-day-header-small {
  text-align: center;
  font-size: 0.625rem;
  font-weight: 600;
  color: #666;
  padding: 0.25rem;
}

.calendar-day-small {
  aspect-ratio: 1;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  padding: 0.25rem;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 40px;
}

.calendar-day-small:hover {
  background: #f8f9ff;
  border-color: #4285f4;
}

.calendar-day-small.other-month {
  opacity: 0.4;
  background: #fafafa;
}

.calendar-day-small.past-day {
  opacity: 0.5;
  cursor: default;
}

.calendar-day-small.past-day:hover {
  background: #ffffff;
  border-color: #e0e0e0;
}

[data-theme="dark"] .calendar-day-small.past-day {
  opacity: 0.3;
}

[data-theme="dark"] .calendar-day-small.past-day:hover {
  background: #1e1e1e;
  border-color: #333;
}

.calendar-day-small.today {
  border-color: #4285f4;
  background: #f0f4ff;
}

.calendar-day-small.has-event {
  border-width: 2px;
}

.calendar-day-small.has-document {
  border-color: #4285f4;
}

.calendar-day-small.has-invoice {
  border-color: #f5576c;
}

.calendar-day-small.has-card {
  border-color: #f59e0b;
}

.calendar-day-small.has-subscription {
  border-color: #667eea;
}

/* Priorité : si plusieurs types, utiliser la couleur du premier type trouvé */
.calendar-day-small.has-document.has-invoice,
.calendar-day-small.has-document.has-card,
.calendar-day-small.has-document.has-subscription {
  border-color: #4285f4;
}

.calendar-day-small.has-invoice.has-card,
.calendar-day-small.has-invoice.has-subscription {
  border-color: #f5576c;
}

.calendar-day-small.has-card.has-subscription {
  border-color: #f59e0b;
}

.day-number-small {
  font-size: 0.75rem;
  font-weight: 500;
  color: #1a1a1a;
}

.day-events-small {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.125rem;
  margin-top: 0.125rem;
  align-items: flex-start;
}

.event-dot-small {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  flex-shrink: 0;
}

.event-dot-small.document {
  background: #4285f4;
}

.event-dot-small.invoice {
  background: #f5576c;
}

.event-dot-small.card {
  background: #f59e0b;
}

.event-dot-small.subscription {
  background: #667eea;
}

.event-dot-reminder {
  border: 1px solid currentColor;
  box-sizing: border-box;
}

.event-dot-reminder.document {
  border-color: #4285f4;
  background: #4285f4;
}

.event-dot-reminder.card {
  border-color: #f59e0b;
  background: #f59e0b;
}

.more-events-small {
  font-size: 0.5rem;
  color: #666;
  margin-left: auto;
}

.calendar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.calendar-nav-btn {
  background: transparent;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 0.5rem;
  cursor: pointer;
  color: #666;
  transition: all 0.2s ease;
}

.calendar-nav-btn:hover {
  background: #f0f0f0;
  border-color: #4285f4;
  color: #4285f4;
}

.calendar-month {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #1a1a1a;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.5rem;
}

.calendar-day-header {
  text-align: center;
  font-size: 0.75rem;
  font-weight: 600;
  color: #666;
  padding: 0.5rem;
}

.calendar-day {
  aspect-ratio: 1;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  cursor: pointer;
  transition: all 0.2s ease;
}

.calendar-day:hover {
  background: #f8f9ff;
  border-color: #4285f4;
}

.calendar-day.other-month {
  opacity: 0.4;
  background: #fafafa;
}

.calendar-day.today {
  border-color: #4285f4;
  background: #f0f4ff;
}

.calendar-day.has-event {
  border-color: #4285f4;
}

.day-number {
  font-size: 0.875rem;
  font-weight: 500;
  color: #1a1a1a;
}

.day-events {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-top: 0.25rem;
  align-items: flex-start;
}

.event-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.event-dot.document {
  background: #4285f4;
}

.event-dot.invoice {
  background: #f5576c;
}

.event-dot.card {
  background: #f59e0b;
}

.more-events {
  font-size: 0.625rem;
  color: #666;
  margin-left: auto;
}

/* Événements à venir */
.upcoming-events {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  flex: 1;
}

.event-card {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 1rem;
  background: #fafafa;
  border-radius: 8px;
  border-left: 4px solid #4285f4;
  transition: all 0.2s ease;
}

.event-card:hover {
  background: #f0f4ff;
  transform: translateX(4px);
}

.event-card.invoice {
  border-left-color: #f5576c;
}

.event-card.card {
  border-left-color: #f59e0b;
}

.event-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: #4285f4;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.125rem;
  flex-shrink: 0;
}

.event-card.invoice .event-icon {
  background: #f5576c;
}

.event-card.card .event-icon {
  background: #f59e0b;
}

.event-content {
  flex: 1;
}

.event-title {
  font-size: 0.9375rem;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 0.25rem;
}

.event-date {
  font-size: 0.875rem;
  color: #666;
}

.event-affected {
  margin-top: 0.5rem;
  font-size: 0.8125rem;
  color: #666;
}

.affected-label {
  font-weight: 500;
}

.affected-item {
  color: #4285f4;
}

.no-events {
  text-align: center;
  padding: 3rem 2rem;
  color: #999;
}

.no-events i {
  font-size: 3rem;
  margin-bottom: 1rem;
  opacity: 0.5;
}

@media (max-width: 768px) {
  .page-header {
    padding: 0 1rem;
    height: 60px;
  }

  h2 {
    font-size: 0.95rem;
  }

  .page-content {
    padding: 1rem;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
  }

  .charts-container {
    grid-template-columns: 1fr;
  }

  .calendar-day {
    padding: 0.25rem;
  }

  .day-number {
    font-size: 0.75rem;
  }

  .calendar-events-container {
    flex-direction: column;
    gap: 1.5rem;
  }

  .calendar-section-small {
    min-width: 100%;
    max-width: 100%;
  }

  .events-section {
    width: 100%;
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

  .stat-card {
    background: #1e1e1e;
    border-color: #333;
  }

  .stat-value {
    color: #ffffff;
  }

  .stat-label {
    color: #b0b0b0;
  }

  .dashboard-section {
    background: #1e1e1e;
    border-color: #333;
  }

  .section-title {
    color: #ffffff;
  }

  .chart-card {
    background: #252525;
  }

  .chart-card h4 {
    color: #b0b0b0;
  }

  .calendar-container {
    background: #252525;
  }

  .calendar-nav-btn {
    border-color: #333;
    color: #9ca3af;
  }

  .calendar-nav-btn:hover {
    background: #2a2a2a;
    border-color: #60a5fa;
    color: #60a5fa;
  }

  .calendar-month {
    color: #ffffff;
  }

  .calendar-day {
    background: #1e1e1e;
    border-color: #333;
  }

  .calendar-day:hover {
    background: #2a3a4a;
    border-color: #60a5fa;
  }

  .calendar-day.other-month {
    background: #252525;
  }

  .calendar-day.today {
    background: #2a3a4a;
    border-color: #60a5fa;
  }

  .day-number {
    color: #ffffff;
  }

  .calendar-container-small {
    background: #252525;
  }

  .calendar-nav-btn-small {
    border-color: #333;
    color: #9ca3af;
  }

  .calendar-nav-btn-small:hover {
    background: #2a2a2a;
    border-color: #60a5fa;
    color: #60a5fa;
  }

  .calendar-month-small {
    color: #ffffff;
  }

  .calendar-day-small {
    background: #1e1e1e;
    border-color: #333;
  }

  .calendar-day-small:hover {
    background: #2a3a4a;
    border-color: #60a5fa;
  }

  .calendar-day-small.other-month {
    background: #252525;
  }

  .calendar-day-small.today {
    background: #2a3a4a;
    border-color: #60a5fa;
  }

  .day-number-small {
    color: #ffffff;
  }

  .event-card {
    background: #252525;
  }

  .event-card:hover {
    background: #2a3a4a;
  }

  .event-title {
    color: #ffffff;
  }

  .event-date {
    color: #b0b0b0;
  }
}

[data-theme="dark"] .page-header {
  background: #1a1a1a;
  border-bottom-color: #333;
}

[data-theme="dark"] h2 {
  color: #ffffff;
}

[data-theme="dark"] .stat-card {
  background: #1e1e1e;
  border-color: #333;
}

[data-theme="dark"] .stat-value {
  color: #ffffff;
}

[data-theme="dark"] .stat-label {
  color: #b0b0b0;
}

[data-theme="dark"] .dashboard-section {
  background: #1e1e1e;
  border-color: #333;
}

[data-theme="dark"] .section-title {
  color: #ffffff;
}

[data-theme="dark"] .chart-card {
  background: #252525;
}

[data-theme="dark"] .chart-card h4 {
  color: #b0b0b0;
}

[data-theme="dark"] .calendar-container {
  background: #252525;
}

[data-theme="dark"] .calendar-nav-btn {
  border-color: #333;
  color: #9ca3af;
}

[data-theme="dark"] .calendar-nav-btn:hover {
  background: #2a2a2a;
  border-color: #60a5fa;
  color: #60a5fa;
}

[data-theme="dark"] .calendar-month {
  color: #ffffff;
}

[data-theme="dark"] .calendar-day {
  background: #1e1e1e;
  border-color: #333;
}

[data-theme="dark"] .calendar-day:hover {
  background: #2a3a4a;
  border-color: #60a5fa;
}

[data-theme="dark"] .calendar-day.other-month {
  background: #252525;
}

[data-theme="dark"] .calendar-day.today {
  background: #2a3a4a;
  border-color: #60a5fa;
}

[data-theme="dark"] .calendar-container-small {
  background: #252525;
}

[data-theme="dark"] .calendar-nav-btn-small {
  border-color: #333;
  color: #9ca3af;
}

[data-theme="dark"] .calendar-nav-btn-small:hover:not(.disabled) {
  background: #2a2a2a;
  border-color: #60a5fa;
  color: #60a5fa;
}

[data-theme="dark"] .calendar-month-select,
[data-theme="dark"] .calendar-year-select {
  background: #252525;
  border-color: #333;
  color: #ffffff;
}

[data-theme="dark"] .calendar-month-select:focus,
[data-theme="dark"] .calendar-year-select:focus {
  border-color: #60a5fa;
}

[data-theme="dark"] .calendar-month-small {
  color: #ffffff;
}

[data-theme="dark"] .calendar-day-small {
  background: #1e1e1e;
  border-color: #333;
}

[data-theme="dark"] .calendar-day-small:hover {
  background: #2a3a4a;
  border-color: #60a5fa;
}

[data-theme="dark"] .calendar-day-small.other-month {
  background: #252525;
}

[data-theme="dark"] .calendar-day-small.today {
  background: #2a3a4a;
  border-color: #60a5fa;
}

[data-theme="dark"] .calendar-day-small.has-document {
  border-color: #60a5fa;
}

[data-theme="dark"] .calendar-day-small.has-invoice {
  border-color: #f87171;
}

[data-theme="dark"] .calendar-day-small.has-card {
  border-color: #fbbf24;
}

[data-theme="dark"] .calendar-day-small.has-subscription {
  border-color: #818cf8;
}

[data-theme="dark"] .calendar-day-small.has-document.has-invoice,
[data-theme="dark"] .calendar-day-small.has-document.has-card,
[data-theme="dark"] .calendar-day-small.has-document.has-subscription {
  border-color: #60a5fa;
}

[data-theme="dark"] .calendar-day-small.has-invoice.has-card,
[data-theme="dark"] .calendar-day-small.has-invoice.has-subscription {
  border-color: #f87171;
}

[data-theme="dark"] .calendar-day-small.has-card.has-subscription {
  border-color: #fbbf24;
}

[data-theme="dark"] .day-number-small {
  color: #ffffff;
}

[data-theme="dark"] .day-number {
  color: #ffffff;
}

[data-theme="dark"] .event-card {
  background: #252525;
}

[data-theme="dark"] .event-card:hover {
  background: #2a3a4a;
}

[data-theme="dark"] .event-title {
  color: #ffffff;
}

[data-theme="dark"] .event-date {
  color: #b0b0b0;
}
</style>

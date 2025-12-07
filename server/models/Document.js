const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['document_administratif', 'facture'],
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  fileUrl: {
    type: String,
    default: null
  },
  fileName: {
    type: String,
    default: null
  },
  fileType: {
    type: String,
    enum: ['image', 'pdf', null],
    default: null
  },
  expirationDate: {
    type: Date,
    default: null
  },
  renewalDate: {
    type: Date,
    default: null
  },
  // Champs spécifiques aux factures
  dueDate: {
    type: Date,
    default: null
  },
  dueDateIndefinite: {
    type: Boolean,
    default: false
  },
  paymentFrequency: {
    type: String,
    enum: ['monthly', 'quarterly', 'biannual', 'annual', null],
    default: null
  },
  price: {
    type: Number,
    default: null
  },
  currency: {
    type: String,
    enum: ['EUR', 'USD', null],
    default: null
  },
  creditCardId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CreditCard',
    default: null
  },
  // Date de début du prélèvement (obligatoire pour factures)
  startDate: {
    type: Date,
    default: null
  },
  // Jour du mois pour le prélèvement (optionnel, défaut: 1)
  paymentDay: {
    type: Number,
    min: 1,
    max: 31,
    default: null
  },
  // ID de l'événement Google Calendar (si créé)
  googleCalendarEventId: {
    type: String,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Mettre à jour updatedAt avant de sauvegarder (sans next pour compatibilité avec create)
documentSchema.pre('save', async function() {
  this.updatedAt = new Date();
});

module.exports = mongoose.model('Document', documentSchema);


const mongoose = require('mongoose');

const creditCardSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  bank: {
    type: String,
    required: true,
    trim: true
  },
  cardNumber: {
    type: String,
    required: true,
    // Stocker le numéro au format "1234****5678" (4 premiers + masquage + 4 derniers)
  },
  expirationDate: {
    type: Date,
    required: true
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

// Mettre à jour updatedAt avant de sauvegarder
creditCardSchema.pre('save', async function() {
  this.updatedAt = new Date();
});

module.exports = mongoose.model('CreditCard', creditCardSchema);


const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  serviceName: {
    type: String,
    required: true,
    trim: true
  },
  serviceUrl: {
    type: String,
    default: null,
    trim: true
  },
  creditCardId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CreditCard',
    default: null
  },
  price: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    enum: ['EUR', 'USD'],
    default: 'EUR'
  },
  paymentFrequency: {
    type: String,
    enum: ['monthly', 'quarterly', 'biannual', 'annual'],
    required: true
  },
  // Date de début du prélèvement (obligatoire)
  startDate: {
    type: Date,
    required: true
  },
  // Jour du mois pour le prélèvement (optionnel, défaut: 1)
  paymentDay: {
    type: Number,
    min: 1,
    max: 31,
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
subscriptionSchema.pre('save', async function() {
  this.updatedAt = new Date();
});

module.exports = mongoose.model('Subscription', subscriptionSchema);


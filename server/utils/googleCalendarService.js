const { google } = require('googleapis');
const User = require('../models/User');

/**
 * Obtient un client OAuth2 configuré pour l'utilisateur
 * @param {Object} user - Utilisateur avec accessToken et refreshToken
 * @returns {Object} Client OAuth2
 */
function getOAuth2Client(user) {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_CALLBACK_URL
  );

  oauth2Client.setCredentials({
    access_token: user.accessToken,
    refresh_token: user.refreshToken,
    expiry_date: user.tokenExpiry ? user.tokenExpiry.getTime() : null
  });

  return oauth2Client;
}

/**
 * Rafraîchit le token d'accès si nécessaire
 * @param {Object} oauth2Client - Client OAuth2
 * @param {Object} user - Utilisateur
 * @returns {Promise<Object>} Client OAuth2 avec token rafraîchi
 */
async function refreshTokenIfNeeded(oauth2Client, user) {
  try {
    // Vérifier si le token est expiré (avec une marge de 5 minutes)
    const now = Date.now();
    const expiryTime = user.tokenExpiry ? user.tokenExpiry.getTime() : 0;
    const fiveMinutes = 5 * 60 * 1000;

    if (expiryTime - now < fiveMinutes) {
      // Le token est expiré ou va expirer bientôt, le rafraîchir
      const { credentials } = await oauth2Client.refreshAccessToken();
      
      // Mettre à jour les tokens dans la base de données
      user.accessToken = credentials.access_token;
      if (credentials.refresh_token) {
        user.refreshToken = credentials.refresh_token;
      }
      user.tokenExpiry = credentials.expiry_date ? new Date(credentials.expiry_date) : new Date(Date.now() + 3600 * 1000);
      await user.save();

      // Mettre à jour le client OAuth2
      oauth2Client.setCredentials(credentials);
    }

    return oauth2Client;
  } catch (error) {
    console.error('Erreur lors du rafraîchissement du token:', error);
    throw error;
  }
}

/**
 * Crée un événement dans Google Calendar
 * @param {Object} user - Utilisateur
 * @param {Object} eventData - Données de l'événement
 * @param {string} eventData.title - Titre de l'événement
 * @param {Date} eventData.startDate - Date de début
 * @param {Date} eventData.endDate - Date de fin
 * @param {string} eventData.description - Description
 * @param {string} eventData.location - Lieu (optionnel)
 * @returns {Promise<Object>} Événement créé
 */
async function createCalendarEvent(user, eventData) {
  try {
    // Obtenir le client OAuth2
    const oauth2Client = getOAuth2Client(user);
    
    // Rafraîchir le token si nécessaire
    await refreshTokenIfNeeded(oauth2Client, user);

    // Créer le client Calendar
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    // Formater les dates pour un événement all-day (toute la journée)
    const startDate = new Date(eventData.startDate);
    startDate.setHours(0, 0, 0, 0);
    const endDate = eventData.endDate ? new Date(eventData.endDate) : new Date(startDate);
    endDate.setHours(0, 0, 0, 0);
    // Pour un événement all-day, la date de fin est le jour suivant
    endDate.setDate(endDate.getDate() + 1);

    // Formater les dates au format YYYY-MM-DD pour les événements all-day
    const formatDateForAllDay = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    // Créer l'événement all-day
    const event = {
      summary: eventData.title,
      description: eventData.description || '',
      start: {
        date: formatDateForAllDay(startDate)
      },
      end: {
        date: formatDateForAllDay(endDate)
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 24 * 60 }, // 1 jour avant par email
          { method: 'popup', minutes: 60 } // 1 heure avant par popup
        ]
      }
    };

    if (eventData.location) {
      event.location = eventData.location;
    }

    // Insérer l'événement dans le calendrier principal
    const response = await calendar.events.insert({
      calendarId: 'primary',
      resource: event
    });

    return response.data;
  } catch (error) {
    console.error('Erreur lors de la création de l\'événement Google Calendar:', error);
    
    // Améliorer le message d'erreur pour l'API non activée
    if (error.message && error.message.includes('API has not been used') || error.message.includes('is disabled')) {
      throw new Error('L\'API Google Calendar n\'est pas activée. Veuillez l\'activer dans la console Google Cloud : https://console.cloud.google.com/apis/library/calendar-json.googleapis.com');
    }
    
    if (error.message && error.message.includes('invalid_grant') || error.message.includes('Token has been expired')) {
      throw new Error('Votre session Google a expiré. Veuillez vous reconnecter.');
    }
    
    throw error;
  }
}

/**
 * Crée un rappel pour un document administratif
 * @param {Object} user - Utilisateur
 * @param {Object} document - Document administratif
 * @returns {Promise<Object>} Événement créé
 */
async function createDocumentReminder(user, document) {
  if (!document.expirationDate) {
    throw new Error('Le document n\'a pas de date d\'expiration');
  }

  // Calculer la date de rappel (3 mois avant l'expiration)
  const reminderDate = new Date(document.expirationDate);
  reminderDate.setMonth(reminderDate.getMonth() - 3);

  // Ne pas créer de rappel si la date est dans le passé
  if (reminderDate < new Date()) {
    throw new Error('La date de rappel est dans le passé');
  }

  const title = `Rappel: Expiration ${document.name}`;
  const description = `Le document "${document.name}" expire le ${formatDateForDisplay(document.expirationDate)}.\n\nN'oubliez pas de le renouveler à temps !`;

  return await createCalendarEvent(user, {
    title,
    startDate: reminderDate,
    description
  });
}

/**
 * Crée un rappel pour une carte bancaire
 * @param {Object} user - Utilisateur
 * @param {Object} creditCard - Carte bancaire
 * @param {Array} affectedSubscriptions - Liste des abonnements affectés
 * @returns {Promise<Object>} Événement créé
 */
async function createCreditCardReminder(user, creditCard, affectedSubscriptions = []) {
  if (!creditCard.expirationDate) {
    throw new Error('La carte n\'a pas de date d\'expiration');
  }

  // Calculer la date de rappel (1er du mois avant le mois d'expiration)
  const expirationDate = new Date(creditCard.expirationDate);
  const reminderDate = new Date(expirationDate.getFullYear(), expirationDate.getMonth() - 1, 1);
  reminderDate.setHours(0, 0, 0, 0);

  // Ne pas créer de rappel si la date est dans le passé
  if (reminderDate < new Date()) {
    throw new Error('La date de rappel est dans le passé');
  }

  const title = `Rappel: Expiration carte ${creditCard.bank}`;
  
  let description = `La carte bancaire ${creditCard.bank} (${creditCard.cardNumber}) expire le ${formatDateForDisplay(creditCard.expirationDate)}.\n\n`;
  
  if (affectedSubscriptions && affectedSubscriptions.length > 0) {
    description += `⚠️ Abonnements affectés par ce changement de carte :\n`;
    affectedSubscriptions.forEach(sub => {
      description += `• ${sub.serviceName}\n`;
    });
    description += `\nN'oubliez pas de mettre à jour les informations de paiement pour ces abonnements !`;
  } else {
    description += `N'oubliez pas de renouveler votre carte à temps !`;
  }

  return await createCalendarEvent(user, {
    title,
    startDate: reminderDate,
    description
  });
}

/**
 * Formate une date pour l'affichage
 * @param {Date} date - Date à formater
 * @returns {string} Date formatée
 */
function formatDateForDisplay(date) {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

module.exports = {
  createCalendarEvent,
  createDocumentReminder,
  createCreditCardReminder,
  refreshTokenIfNeeded
};


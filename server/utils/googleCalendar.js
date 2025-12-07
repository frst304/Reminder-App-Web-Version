/**
 * Utilitaire pour générer des liens Google Calendar
 */

/**
 * Génère une URL Google Calendar pour ajouter un événement
 * @param {Object} options - Options de l'événement
 * @param {string} options.title - Titre de l'événement
 * @param {Date} options.startDate - Date de début
 * @param {Date} options.endDate - Date de fin (optionnel, défaut: même jour que startDate)
 * @param {string} options.description - Description de l'événement
 * @param {string} options.location - Lieu (optionnel)
 * @returns {string} URL Google Calendar
 */
function generateGoogleCalendarUrl({ title, startDate, endDate = null, description = '', location = '' }) {
  // Si endDate n'est pas fourni, utiliser la même date que startDate avec une durée d'1 heure
  if (!endDate) {
    endDate = new Date(startDate);
    endDate.setHours(endDate.getHours() + 1);
  }

  // Formater les dates au format ISO 8601 (YYYYMMDDTHHmmssZ)
  // Google Calendar utilise UTC, donc on convertit en UTC
  const formatDate = (date) => {
    const utcDate = new Date(date.getTime() + (date.getTimezoneOffset() * 60000));
    const year = utcDate.getUTCFullYear();
    const month = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
    const day = String(utcDate.getUTCDate()).padStart(2, '0');
    const hours = String(utcDate.getUTCHours()).padStart(2, '0');
    const minutes = String(utcDate.getUTCMinutes()).padStart(2, '0');
    const seconds = String(utcDate.getUTCSeconds()).padStart(2, '0');
    return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
  };

  const startDateStr = formatDate(startDate);
  const endDateStr = formatDate(endDate);

  // Encoder les paramètres pour l'URL
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startDateStr}/${endDateStr}`,
    details: description,
    location: location
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Génère un lien Google Calendar pour un rappel de document administratif
 * @param {Object} document - Document administratif
 * @returns {string} URL Google Calendar
 */
function generateDocumentReminderUrl(document) {
  if (!document.expirationDate) {
    return null;
  }

  // Calculer la date de rappel (3 mois avant l'expiration)
  const reminderDate = new Date(document.expirationDate);
  reminderDate.setMonth(reminderDate.getMonth() - 3);

  // Ne pas créer de rappel si la date est dans le passé
  if (reminderDate < new Date()) {
    return null;
  }

  const title = `Rappel: Expiration ${document.name}`;
  const description = `Le document "${document.name}" expire le ${formatDateForDisplay(document.expirationDate)}.\n\nN'oubliez pas de le renouveler à temps !`;

  return generateGoogleCalendarUrl({
    title,
    startDate: reminderDate,
    description
  });
}

/**
 * Génère un lien Google Calendar pour un rappel de carte bancaire
 * @param {Object} creditCard - Carte bancaire
 * @param {Array} affectedSubscriptions - Liste des abonnements affectés
 * @returns {string} URL Google Calendar
 */
function generateCreditCardReminderUrl(creditCard, affectedSubscriptions = []) {
  if (!creditCard.expirationDate) {
    return null;
  }

  // Calculer la date de rappel (1 mois avant l'expiration)
  const reminderDate = new Date(creditCard.expirationDate);
  reminderDate.setMonth(reminderDate.getMonth() - 1);

  // Ne pas créer de rappel si la date est dans le passé
  if (reminderDate < new Date()) {
    return null;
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

  return generateGoogleCalendarUrl({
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
  generateGoogleCalendarUrl,
  generateDocumentReminderUrl,
  generateCreditCardReminderUrl,
  formatDateForDisplay
};


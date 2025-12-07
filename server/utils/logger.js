const fs = require('fs');
const path = require('path');

// Chemin du fichier de log
const LOG_FILE = path.join(__dirname, '..', 'logs', 'app.log');
const LOG_DIR = path.join(__dirname, '..', 'logs');

// Créer le dossier logs s'il n'existe pas
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

// Queue pour les logs (évite de bloquer le serveur)
let logQueue = [];
let isWriting = false;
const MAX_QUEUE_SIZE = 1000; // Limite de sécurité

// Fonction pour obtenir l'IP réelle du client
function getClientIP(req) {
  return req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
         req.headers['x-real-ip'] ||
         req.connection?.remoteAddress ||
         req.socket?.remoteAddress ||
         req.ip ||
         'unknown';
}

// Fonction pour formater la date
function formatDate() {
  const now = new Date();
  return now.toISOString().replace('T', ' ').substring(0, 19);
}

// Fonction pour écrire dans le fichier de manière asynchrone
async function writeLog(entry) {
  return new Promise((resolve, reject) => {
    fs.appendFile(LOG_FILE, entry + '\n', { encoding: 'utf8' }, (err) => {
      if (err) {
        // Ne pas faire crasher le serveur en cas d'erreur d'écriture
        // Erreur silencieuse pour éviter de bloquer le serveur
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

// Fonction pour traiter la queue de logs
async function processLogQueue() {
  if (isWriting || logQueue.length === 0) {
    return;
  }

  isWriting = true;

  while (logQueue.length > 0) {
    const entry = logQueue.shift();
    try {
      await writeLog(entry);
    } catch (error) {
      // En cas d'erreur, remettre l'entrée en queue (limite pour éviter boucle infinie)
      if (logQueue.length < MAX_QUEUE_SIZE) {
        logQueue.unshift(entry);
      }
      // Attendre un peu avant de réessayer
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  isWriting = false;
}

// Fonction principale de logging
function log(ip, action, userId, email, details = '') {
  const timestamp = formatDate();
  const userInfo = userId ? `User: ${userId} (${email})` : 'User: Anonymous';
  const logEntry = `[${timestamp}] IP: ${ip} | ${action} | ${userInfo}${details ? ' | ' + details : ''}`;
  
  // Ajouter à la queue
  if (logQueue.length < MAX_QUEUE_SIZE) {
    logQueue.push(logEntry);
    // Traiter la queue de manière asynchrone (non-bloquant)
    setImmediate(() => processLogQueue().catch(() => {}));
  } else {
    // Queue pleine, on ignore pour ne pas faire crasher le serveur
    // En production, on pourrait envoyer une alerte
  }
}

// Fonctions spécifiques
function logConnection(req, user) {
  const ip = getClientIP(req);
  log(ip, 'CONNECTION', user?._id, user?.email || 'Unknown');
}

function logDocumentCreated(req, user, documentType, documentName) {
  const ip = getClientIP(req);
  log(ip, 'DOCUMENT_CREATED', user?._id, user?.email || 'Unknown', `Type: ${documentType}, Name: ${documentName}`);
}

function logDocumentDeleted(req, user, documentId) {
  const ip = getClientIP(req);
  log(ip, 'DOCUMENT_DELETED', user?._id, user?.email || 'Unknown', `Document ID: ${documentId}`);
}

function logSubscriptionCreated(req, user, serviceName) {
  const ip = getClientIP(req);
  log(ip, 'SUBSCRIPTION_CREATED', user?._id, user?.email || 'Unknown', `Service: ${serviceName}`);
}

function logSubscriptionDeleted(req, user, subscriptionId) {
  const ip = getClientIP(req);
  log(ip, 'SUBSCRIPTION_DELETED', user?._id, user?.email || 'Unknown', `Subscription ID: ${subscriptionId}`);
}

function logCreditCardCreated(req, user, bank) {
  const ip = getClientIP(req);
  log(ip, 'CREDIT_CARD_CREATED', user?._id, user?.email || 'Unknown', `Bank: ${bank}`);
}

function logCreditCardDeleted(req, user, cardId) {
  const ip = getClientIP(req);
  log(ip, 'CREDIT_CARD_DELETED', user?._id, user?.email || 'Unknown', `Card ID: ${cardId}`);
}

// Traiter les logs restants à l'arrêt du serveur
process.on('SIGINT', async () => {
  while (logQueue.length > 0) {
    await processLogQueue();
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  while (logQueue.length > 0) {
    await processLogQueue();
  }
  process.exit(0);
});

function logAccountDeleted(req, user) {
  const ip = getClientIP(req);
  log(ip, 'ACCOUNT_DELETED', user?._id, user?.email || 'Unknown');
}

module.exports = {
  log,
  logConnection,
  logDocumentCreated,
  logDocumentDeleted,
  logSubscriptionCreated,
  logSubscriptionDeleted,
  logCreditCardCreated,
  logCreditCardDeleted,
  logAccountDeleted
};


require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('./config/passport');
const cors = require('cors');
const User = require('./models/User');
const Document = require('./models/Document');
const CreditCard = require('./models/CreditCard');
const Subscription = require('./models/Subscription');
const upload = require('./config/upload');
const path = require('path');
const fs = require('fs');
const logger = require('./utils/logger');
const googleCalendar = require('./utils/googleCalendar');
const googleCalendarService = require('./utils/googleCalendarService');

const app = express();

// ========== CONNEXION À MONGODB ==========
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/reminder-app')
  .then(() => console.log('✅ Connecté à MongoDB'))
  .catch(err => console.error('❌ Erreur MongoDB:', err));

// ========== MIDDLEWARE ==========
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true // Important pour les cookies/sessions
}));

app.use(express.json());

// Configuration des sessions
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // mettre à true en production avec HTTPS
    httpOnly: true,
    sameSite: 'lax', // Important pour les requêtes cross-origin
    maxAge: 24 * 60 * 60 * 1000 // 24 heures
  }
}));

// Initialiser Passport
app.use(passport.initialize());
app.use(passport.session());

// ========== ROUTES D'AUTHENTIFICATION ==========

// Route pour initier la connexion Google
app.get('/auth/google',
  passport.authenticate('google', {
    scope: [
      'profile',
      'email',
      'https://www.googleapis.com/auth/calendar'
    ],
    accessType: 'offline',
    prompt: 'consent'
  })
);

// Route de callback Google (après autorisation)
app.get('/auth/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${process.env.FRONTEND_URL}?error=auth_failed`
  }),
  (req, res) => {
    // Logger la connexion
    logger.logConnection(req, req.user);
    // Succès - rediriger vers le frontend
    res.redirect(`${process.env.FRONTEND_URL}?login=success`);
  }
);

// Route pour obtenir l'utilisateur courant
app.get('/auth/user', (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Non authentifié' });
  }

  // Ne pas logger ici car cette route est appelée à chaque chargement de page
  // Le log de connexion est déjà fait dans /auth/google/callback

  // Renvoyer les infos utilisateur (sans les tokens sensibles)
  res.json({
    id: req.user._id,
    googleId: req.user.googleId,
    email: req.user.email,
    name: req.user.name,
    picture: req.user.picture,
    createdAt: req.user.createdAt,
    lastLogin: req.user.lastLogin
  });
});

// Route pour se déconnecter
app.post('/auth/logout', (req, res) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ error: 'Erreur lors de la déconnexion' });
    }
    
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur lors de la destruction de session' });
      }
      res.json({ message: 'Déconnecté avec succès' });
    });
  });
});

// ========== MIDDLEWARE DE PROTECTION ==========
// Utilise ce middleware pour protéger les routes qui nécessitent une authentification
function requireAuth(req, res, next) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Non authentifié' });
  }
  next();
}

// ========== ROUTES PROTÉGÉES ==========

// ========== ROUTES DOCUMENTS ==========

// Créer un document avec upload de fichier
app.post('/api/documents', requireAuth, upload.single('file'), async (req, res) => {
  try {
    // Vérifier que l'utilisateur est bien authentifié
    if (!req.user || !req.user._id) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    const { type, name, expirationDate, renewalDate, dueDate, dueDateIndefinite, paymentFrequency, price, currency, creditCardId, startDate, paymentDay } = req.body;

    if (!type || !name) {
      return res.status(400).json({ error: 'Le type et le nom sont requis' });
    }

    if (type !== 'document_administratif' && type !== 'facture') {
      return res.status(400).json({ error: 'Type de document invalide' });
    }

    // Gérer le fichier uploadé
    let fileUrl = null;
    let fileName = null;
    let fileType = null;

    if (req.file) {
      fileUrl = `/api/files/${req.file.filename}`;
      fileName = req.file.originalname;
      // Déterminer le type de fichier
      if (req.file.mimetype.startsWith('image/')) {
        fileType = 'image';
      } else if (req.file.mimetype === 'application/pdf') {
        fileType = 'pdf';
      }
    }

    const documentData = {
      userId: req.user._id,
      type,
      name,
      fileUrl: fileUrl || null,
      fileName: fileName || null,
      fileType: fileType || null,
      expirationDate: expirationDate || null,
      renewalDate: renewalDate || null
    };

    // Ajouter les champs spécifiques aux factures
    if (type === 'facture') {
      documentData.dueDateIndefinite = dueDateIndefinite === 'true' || dueDateIndefinite === true;
      documentData.dueDate = (!documentData.dueDateIndefinite && dueDate) ? dueDate : null;
      documentData.paymentFrequency = paymentFrequency || null;
      documentData.price = price ? parseFloat(price) : null;
      documentData.currency = currency || null;
      
      // Date de début (obligatoire pour factures)
      if (!startDate) {
        return res.status(400).json({ error: 'La date de début est requise pour les factures' });
      }
      documentData.startDate = new Date(startDate);
      
      // Jour du prélèvement (optionnel, défaut: 1)
      documentData.paymentDay = (paymentDay && paymentDay !== '' && !isNaN(paymentDay)) 
        ? parseInt(paymentDay) 
        : 1;
      
      // Vérifier que la carte bancaire appartient à l'utilisateur si elle est fournie
      if (creditCardId) {
        const creditCard = await CreditCard.findOne({ 
          _id: creditCardId, 
          userId: req.user._id 
        });
        if (!creditCard) {
          return res.status(404).json({ error: 'Carte bancaire non trouvée' });
        }
        documentData.creditCardId = creditCardId;
      }
    }

    const document = await Document.create(documentData);

    // Logger la création du document
    logger.logDocumentCreated(req, req.user, type, name);

    // Générer le lien Google Calendar pour les documents administratifs
    let googleCalendarUrl = null;
    if (type === 'document_administratif' && document.expirationDate) {
      googleCalendarUrl = googleCalendar.generateDocumentReminderUrl(document);
    }

    const response = document.toObject();
    if (googleCalendarUrl) {
      response.googleCalendarUrl = googleCalendarUrl;
    }

    res.status(201).json(response);
  } catch (error) {
    // Supprimer le fichier si le document n'a pas pu être créé
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        // Ignorer les erreurs de suppression
      });
    }
    res.status(500).json({ error: 'Erreur lors de la création du document' });
  }
});

// Récupérer tous les documents de l'utilisateur
app.get('/api/documents', requireAuth, async (req, res) => {
  try {
    const documents = await Document.find({ userId: req.user._id })
      .sort({ createdAt: -1 });
    
    // Ajouter les liens Google Calendar pour les documents administratifs
    const documentsWithCalendar = documents.map(doc => {
      const docObj = doc.toObject();
      if (doc.type === 'document_administratif' && doc.expirationDate) {
        const googleCalendarUrl = googleCalendar.generateDocumentReminderUrl(doc);
        if (googleCalendarUrl) {
          docObj.googleCalendarUrl = googleCalendarUrl;
        }
      }
      return docObj;
    });
    
    res.json(documentsWithCalendar);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la récupération des documents' });
  }
});

// Récupérer un document par ID
app.get('/api/documents/:id', requireAuth, async (req, res) => {
  try {
    const document = await Document.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document non trouvé' });
    }

    res.json(document);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la récupération du document' });
  }
});

// Supprimer un document
app.delete('/api/documents/:id', requireAuth, async (req, res) => {
  try {
    const document = await Document.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!document) {
      return res.status(404).json({ error: 'Document non trouvé' });
    }

    // Logger la suppression
    logger.logDocumentDeleted(req, req.user, req.params.id);

    // Supprimer le fichier associé s'il existe
    if (document.fileUrl) {
      const filename = path.basename(document.fileUrl);
      const filePath = path.join(__dirname, 'uploads', filename);
      fs.unlink(filePath, (err) => {
        // Ignorer les erreurs de suppression
      });
    }

    await Document.findByIdAndDelete(req.params.id);
    res.json({ message: 'Document supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la suppression du document' });
  }
});

// Route sécurisée pour servir les fichiers (seul le propriétaire peut accéder)
app.get('/api/files/:filename', requireAuth, async (req, res) => {
  try {
    const filename = req.params.filename;
    
    // Extraire l'ID utilisateur du nom de fichier (format: userId-timestamp-name.ext)
    const userIdFromFile = filename.split('-')[0];
    
    // Vérifier que l'utilisateur connecté est le propriétaire du fichier
    if (userIdFromFile !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Accès refusé' });
    }

    const filePath = path.join(__dirname, 'uploads', filename);
    
    // Vérifier que le fichier existe
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Fichier non trouvé' });
    }

    // Envoyer le fichier
    res.sendFile(filePath);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la récupération du fichier' });
  }
});

// ========== ROUTES CARTES BANCAIRES ==========

// Créer une carte bancaire
app.post('/api/credit-cards', requireAuth, async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    const { bank, cardNumber, expirationDate } = req.body;

    if (!bank || !cardNumber || !expirationDate) {
      return res.status(400).json({ error: 'La banque, le numéro de carte et la date d\'expiration sont requis' });
    }

    // Nettoyer le numéro de carte (enlever les espaces)
    const cleanCardNumber = cardNumber.replace(/\s/g, '');
    
    // Vérifier que le numéro a au moins 8 chiffres
    if (cleanCardNumber.length < 8) {
      return res.status(400).json({ error: 'Le numéro de carte doit contenir au moins 8 chiffres' });
    }
    
    // Extraire les 4 premiers et 4 derniers chiffres
    const firstFour = cleanCardNumber.slice(0, 4);
    const lastFour = cleanCardNumber.slice(-4);
    const maskedNumber = `${firstFour}****${lastFour}`;

    const creditCard = await CreditCard.create({
      userId: req.user._id,
      bank,
      cardNumber: maskedNumber,
      expirationDate: new Date(expirationDate)
    });

    // Logger la création de la carte bancaire
    logger.logCreditCardCreated(req, req.user, bank);

    // Trouver les abonnements affectés par cette carte
    const affectedSubscriptions = await Subscription.find({
      userId: req.user._id,
      creditCardId: creditCard._id
    }).select('serviceName');

    // Générer le lien Google Calendar
    const googleCalendarUrl = googleCalendar.generateCreditCardReminderUrl(
      creditCard,
      affectedSubscriptions
    );

    const response = creditCard.toObject();
    if (googleCalendarUrl) {
      response.googleCalendarUrl = googleCalendarUrl;
      response.affectedSubscriptions = affectedSubscriptions;
    }

    res.status(201).json(response);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la création de la carte bancaire' });
  }
});

// Récupérer toutes les cartes bancaires de l'utilisateur
app.get('/api/credit-cards', requireAuth, async (req, res) => {
  try {
    const creditCards = await CreditCard.find({ userId: req.user._id })
      .sort({ createdAt: -1 });
    
    // Ajouter les liens Google Calendar pour chaque carte
    const creditCardsWithCalendar = await Promise.all(
      creditCards.map(async (card) => {
        const cardObj = card.toObject();
        const affectedSubscriptions = await Subscription.find({
          userId: req.user._id,
          creditCardId: card._id
        }).select('serviceName');
        
        const googleCalendarUrl = googleCalendar.generateCreditCardReminderUrl(
          card,
          affectedSubscriptions
        );
        
        if (googleCalendarUrl) {
          cardObj.googleCalendarUrl = googleCalendarUrl;
          cardObj.affectedSubscriptions = affectedSubscriptions;
        }
        
        return cardObj;
      })
    );
    
    res.json(creditCardsWithCalendar);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la récupération des cartes bancaires' });
  }
});

// Supprimer une carte bancaire
app.delete('/api/credit-cards/:id', requireAuth, async (req, res) => {
  try {
    const creditCard = await CreditCard.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!creditCard) {
      return res.status(404).json({ error: 'Carte bancaire non trouvée' });
    }

    // Logger la suppression
    logger.logCreditCardDeleted(req, req.user, req.params.id);

    await CreditCard.findByIdAndDelete(req.params.id);
    res.json({ message: 'Carte bancaire supprimée avec succès' });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la suppression de la carte bancaire' });
  }
});

// ========== ROUTES ABONNEMENTS ==========

// Créer un abonnement
app.post('/api/subscriptions', requireAuth, async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    const { serviceName, serviceUrl, creditCardId, price, currency, paymentFrequency, startDate, paymentDay } = req.body;

    if (!serviceName || !price || !paymentFrequency || !startDate) {
      return res.status(400).json({ error: 'Le nom du service, le prix, la fréquence de paiement et la date de début sont requis' });
    }

    // Vérifier que la carte bancaire appartient à l'utilisateur si elle est fournie
    if (creditCardId) {
      const creditCard = await CreditCard.findOne({ 
        _id: creditCardId, 
        userId: req.user._id 
      });
      if (!creditCard) {
        return res.status(404).json({ error: 'Carte bancaire non trouvée' });
      }
    }

    // Jour du prélèvement (optionnel, défaut: 1)
    const paymentDayValue = (paymentDay && paymentDay !== '' && !isNaN(paymentDay)) 
      ? parseInt(paymentDay) 
      : 1;

    const subscription = await Subscription.create({
      userId: req.user._id,
      serviceName,
      serviceUrl: serviceUrl || null,
      creditCardId: creditCardId || null,
      price: parseFloat(price),
      currency: currency || 'EUR',
      paymentFrequency,
      startDate: new Date(startDate),
      paymentDay: paymentDayValue
    });

    // Logger la création de l'abonnement
    logger.logSubscriptionCreated(req, req.user, serviceName);

    res.status(201).json(subscription);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la création de l\'abonnement' });
  }
});

// Récupérer tous les abonnements de l'utilisateur
app.get('/api/subscriptions', requireAuth, async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ userId: req.user._id })
      .populate('creditCardId', 'bank cardNumber')
      .sort({ createdAt: -1 });
    res.json(subscriptions);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la récupération des abonnements' });
  }
});

// Supprimer un abonnement
app.delete('/api/subscriptions/:id', requireAuth, async (req, res) => {
  try {
    const subscription = await Subscription.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!subscription) {
      return res.status(404).json({ error: 'Abonnement non trouvé' });
    }

    // Logger la suppression
    logger.logSubscriptionDeleted(req, req.user, req.params.id);

    await Subscription.findByIdAndDelete(req.params.id);
    res.json({ message: 'Abonnement supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la suppression de l\'abonnement' });
  }
});

// ========== ROUTES GOOGLE CALENDAR ==========

// Ajouter un rappel de document à Google Calendar
app.post('/api/calendar/add-document-reminder/:documentId', requireAuth, async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    // Récupérer l'utilisateur complet avec ses tokens depuis la base de données
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    // Vérifier que l'utilisateur a un accessToken
    if (!user.accessToken) {
      return res.status(400).json({ 
        error: 'Vous devez vous connecter avec Google pour utiliser cette fonctionnalité',
        needsReauth: true
      });
    }

    // Récupérer le document
    const document = await Document.findOne({
      _id: req.params.documentId,
      userId: user._id,
      type: 'document_administratif'
    });

    if (!document) {
      return res.status(404).json({ error: 'Document non trouvé' });
    }

    // Vérifier si un événement existe déjà
    if (document.googleCalendarEventId) {
      // Récupérer l'URL de l'événement existant
      // Google Calendar utilise un format spécial : base64url encoding de l'ID
      const encodedId = Buffer.from(document.googleCalendarEventId).toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
      const eventUrl = `https://calendar.google.com/calendar/event?eid=${encodedId}`;
      return res.json({ 
        message: 'Rappel déjà ajouté à Google Calendar',
        event: {
          id: document.googleCalendarEventId,
          url: eventUrl
        },
        alreadyExists: true
      });
    }

    // Créer l'événement dans Google Calendar
    const event = await googleCalendarService.createDocumentReminder(user, document);

    // Sauvegarder l'ID de l'événement dans le document
    document.googleCalendarEventId = event.id;
    await document.save();

    res.json({ 
      message: 'Rappel ajouté à Google Calendar avec succès',
      event: {
        id: event.id,
        summary: event.summary,
        start: event.start,
        url: event.htmlLink || `https://calendar.google.com/calendar/event?eid=${event.id}`
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'ajout du rappel:', error);
    
    // Gérer les différents types d'erreurs
    if (error.message && (error.message.includes('expiré') || error.message.includes('invalid_grant') || error.message.includes('Token has been expired'))) {
      return res.status(401).json({ 
        error: 'Votre session Google a expiré. Veuillez vous reconnecter.',
        needsReauth: true
      });
    }
    
    if (error.message && (error.message.includes('API has not been used') || error.message.includes('is disabled') || error.message.includes('API Google Calendar n\'est pas activée'))) {
      return res.status(400).json({ 
        error: 'L\'API Google Calendar n\'est pas activée dans votre projet Google Cloud. Veuillez l\'activer en suivant ce lien : https://console.cloud.google.com/apis/library/calendar-json.googleapis.com',
        needsApiActivation: true,
        activationUrl: 'https://console.cloud.google.com/apis/library/calendar-json.googleapis.com'
      });
    }
    
    res.status(500).json({ error: error.message || 'Erreur lors de l\'ajout du rappel à Google Calendar' });
  }
});

// Ajouter un rappel de carte bancaire à Google Calendar
app.post('/api/calendar/add-card-reminder/:cardId', requireAuth, async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    // Récupérer l'utilisateur complet avec ses tokens depuis la base de données
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    // Vérifier que l'utilisateur a un accessToken
    if (!user.accessToken) {
      return res.status(400).json({ 
        error: 'Vous devez vous connecter avec Google pour utiliser cette fonctionnalité',
        needsReauth: true
      });
    }

    // Récupérer la carte bancaire
    const creditCard = await CreditCard.findOne({
      _id: req.params.cardId,
      userId: user._id
    });

    if (!creditCard) {
      return res.status(404).json({ error: 'Carte bancaire non trouvée' });
    }

    // Trouver les abonnements affectés
    const affectedSubscriptions = await Subscription.find({
      userId: user._id,
      creditCardId: creditCard._id
    }).select('serviceName');

    // Vérifier si un événement existe déjà
    if (creditCard.googleCalendarEventId) {
      // Récupérer l'URL de l'événement existant
      // Google Calendar utilise un format spécial : base64url encoding de l'ID
      const encodedId = Buffer.from(creditCard.googleCalendarEventId).toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
      const eventUrl = `https://calendar.google.com/calendar/event?eid=${encodedId}`;
      return res.json({ 
        message: 'Rappel déjà ajouté à Google Calendar',
        event: {
          id: creditCard.googleCalendarEventId,
          url: eventUrl
        },
        alreadyExists: true
      });
    }

    // Créer l'événement dans Google Calendar
    const event = await googleCalendarService.createCreditCardReminder(
      user, 
      creditCard, 
      affectedSubscriptions
    );

    // Sauvegarder l'ID de l'événement dans la carte
    creditCard.googleCalendarEventId = event.id;
    await creditCard.save();

    res.json({ 
      message: 'Rappel ajouté à Google Calendar avec succès',
      event: {
        id: event.id,
        summary: event.summary,
        start: event.start,
        url: event.htmlLink || `https://calendar.google.com/calendar/event?eid=${event.id}`
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'ajout du rappel:', error);
    
    // Gérer les différents types d'erreurs
    if (error.message && (error.message.includes('expiré') || error.message.includes('invalid_grant') || error.message.includes('Token has been expired'))) {
      return res.status(401).json({ 
        error: 'Votre session Google a expiré. Veuillez vous reconnecter.',
        needsReauth: true
      });
    }
    
    if (error.message && (error.message.includes('API has not been used') || error.message.includes('is disabled') || error.message.includes('API Google Calendar n\'est pas activée'))) {
      return res.status(400).json({ 
        error: 'L\'API Google Calendar n\'est pas activée dans votre projet Google Cloud. Veuillez l\'activer en suivant ce lien : https://console.cloud.google.com/apis/library/calendar-json.googleapis.com',
        needsApiActivation: true,
        activationUrl: 'https://console.cloud.google.com/apis/library/calendar-json.googleapis.com'
      });
    }
    
    res.status(500).json({ error: error.message || 'Erreur lors de l\'ajout du rappel à Google Calendar' });
  }
});

// ========== ROUTES UTILISATEUR ==========

// Supprimer le compte utilisateur
app.delete('/api/user/delete', requireAuth, async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    const userId = req.user._id;

    // Supprimer tous les documents de l'utilisateur et leurs fichiers
    const documents = await Document.find({ userId });
    for (const doc of documents) {
      if (doc.fileUrl) {
        const filename = path.basename(doc.fileUrl);
        const filePath = path.join(__dirname, 'uploads', filename);
        fs.unlink(filePath, (err) => {
          // Ignorer les erreurs de suppression
        });
      }
    }
    await Document.deleteMany({ userId });

    // Supprimer toutes les cartes bancaires
    await CreditCard.deleteMany({ userId });

    // Supprimer tous les abonnements
    await Subscription.deleteMany({ userId });

    // Supprimer l'utilisateur
    await User.findByIdAndDelete(userId);

    // Logger la suppression
    logger.logAccountDeleted(req, req.user);

    res.json({ message: 'Compte supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la suppression du compte' });
  }
});

// Route de test
app.get('/', (req, res) => {
  res.json({
    message: 'API Reminder App',
    authenticated: req.isAuthenticated(),
    user: req.isAuthenticated() ? req.user.email : null
  });
});

// ========== DÉMARRAGE DU SERVEUR ==========
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
  console.log(`📱 Frontend attendu sur ${process.env.FRONTEND_URL}`);
});
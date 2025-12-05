require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('./config/passport');
const cors = require('cors');
const User = require('./models/User');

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
    // Succès - rediriger vers le frontend
    res.redirect(`${process.env.FRONTEND_URL}?login=success`);
  }
);

// Route pour obtenir l'utilisateur courant
app.get('/auth/user', (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Non authentifié' });
  }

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

// ========== ROUTES PROTÉGÉES (exemples) ==========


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
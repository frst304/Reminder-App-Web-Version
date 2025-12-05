const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

// Sérialiser l'utilisateur (stocker l'ID dans la session)
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Désérialiser l'utilisateur (récupérer depuis la DB avec l'ID)
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Configuration de la stratégie Google OAuth
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL,
    scope: [
      'profile',
      'email',
      'https://www.googleapis.com/auth/calendar'
    ]
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      // Chercher si l'utilisateur existe déjà
      let user = await User.findOne({ googleId: profile.id });

      if (user) {
        // Utilisateur existant - mettre à jour les tokens et dernière connexion
        user.accessToken = accessToken;
        if (refreshToken) {
          user.refreshToken = refreshToken;
        }
        user.tokenExpiry = new Date(Date.now() + 3600 * 1000); // 1 heure
        user.picture = profile.photos[0]?.value;
        await user.updateLastLogin();
        
        console.log('Utilisateur existant connecté:', user.email);
      } else {
        // Nouvel utilisateur - créer dans la DB
        user = await User.create({
          googleId: profile.id,
          email: profile.emails[0].value,
          name: profile.displayName,
          picture: profile.photos[0]?.value,
          accessToken: accessToken,
          refreshToken: refreshToken,
          tokenExpiry: new Date(Date.now() + 3600 * 1000)
        });
        
        console.log('Nouvel utilisateur créé:', user.email);
      }

      return done(null, user);
    } catch (error) {
      console.error('Erreur lors de l\'authentification Google:', error);
      return done(error, null);
    }
  }
));

module.exports = passport;
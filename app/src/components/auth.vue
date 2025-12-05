<script setup>
import { ref, onMounted } from 'vue'
import Message from 'primevue/message'

const API_URL = 'http://localhost:5000'

const user = ref(null)
const loading = ref(true)
const error = ref(null)

// Vérifier si l'utilisateur est connecté
async function checkAuth() {
  try {
    const response = await fetch(`${API_URL}/auth/user`, {
      credentials: 'include' // Important pour envoyer les cookies de session
    })
    
    if (response.ok) {
      user.value = await response.json()
      console.log('Utilisateur connecté:', user.value)
      // Rediriger vers le dashboard si connecté
      window.location.href = '/dashboard'
    } else {
      user.value = null
    }
  } catch (err) {
    console.error('Erreur vérification auth:', err)
    user.value = null
  } finally {
    loading.value = false
  }
}

// Connexion avec Google
function loginWithGoogle() {
  // Rediriger vers la route backend qui initie OAuth
  window.location.href = `${API_URL}/auth/google`
}


// Vérifier les paramètres d'URL au chargement
onMounted(() => {
  const params = new URLSearchParams(window.location.search)
  
  if (params.get('login') === 'success') {
    // Nettoyer l'URL
    window.history.replaceState({}, '', window.location.pathname)
    // Vérifier l'authentification
    checkAuth()
  } else if (params.get('error')) {
    error.value = 'Erreur lors de la connexion avec Google'
    loading.value = false
    window.history.replaceState({}, '', window.location.pathname)
  } else {
    // Vérifier si déjà connecté
    checkAuth()
  }
})
</script>

<template>
  <div class="auth-layout">
    <div class="auth-container">
      <!-- Logo en haut -->
      <div class="auth-header">
        <h1 class="logo">Reminder App</h1>
      </div>

      <!-- Contenu principal -->
      <div class="auth-content">
        <!-- État de chargement -->
        <div v-if="loading" class="loading">
          <div class="spinner"></div>
          <p>Chargement...</p>
        </div>

        <!-- Message d'erreur -->
        <div v-else-if="error" class="error-section">
          <Message severity="error" :closable="true" @close="error = null">
            {{ error }}
          </Message>
        </div>

        <!-- Écran de connexion -->
        <div v-else-if="!user" class="login">
          <div class="login-header">
            <h2>Bienvenue 👋</h2>
            <p>Connectez-vous avec Google pour continuer</p>
          </div>

          <button @click="loginWithGoogle" class="google-btn">
            <svg width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            Se connecter avec Google
          </button>

          <p class="info-text">
            En vous connectant, vous acceptez l'accès à votre profil Google et à votre calendrier
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f5;
  padding: 2rem;
}

.auth-container {
  width: 100%;
  max-width: 450px;
  background: #ffffff;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.auth-header {
  padding: 2rem 1.5rem;
  border-bottom: 1px solid #e0e0e0;
  text-align: center;
}

.logo {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: #666;
  letter-spacing: -0.5px;
}

.auth-content {
  padding: 2.5rem;
}

/* Loading */
.loading {
  text-align: center;
  padding: 3rem 2rem;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #4285f4;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Error */
.error-section {
  margin-bottom: 1.5rem;
}

/* Login */
.login {
  text-align: center;
}

.login-header h2 {
  margin: 0 0 0.5rem 0;
  font-size: 28px;
  color: #1a1a1a;
}

.login-header p {
  margin: 0 0 2.5rem 0;
  color: #666;
  font-size: 15px;
}

.google-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  width: 100%;
  padding: 14px 24px;
  background: #fff;
  color: #3c4043;
  border: 1px solid #dadce0;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: 'Roboto', sans-serif;
}

.google-btn:hover {
  background: #f8f9fa;
  border-color: #c6c6c6;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.google-btn:active {
  background: #f1f3f4;
}

.info-text {
  margin-top: 1.5rem;
  font-size: 12px;
  color: #888;
  line-height: 1.5;
}


button {
  outline: none;
}

@media (max-width: 768px) {
  .auth-layout {
    padding: 1rem;
    align-items: center;
    justify-content: center;
  }

  .auth-container {
    max-width: 100%;
    border-radius: 12px;
  }

  .auth-header {
    padding: 1.5rem 1rem;
  }

  .logo {
    font-size: 1.25rem;
  }

  .auth-content {
    padding: 2rem 1.5rem;
  }

  .login-header h2 {
    font-size: 24px;
  }

  .login-header p {
    font-size: 14px;
    margin-bottom: 2rem;
  }

  .google-btn {
    padding: 12px 20px;
    font-size: 15px;
    gap: 12px;
  }

  .google-btn svg {
    width: 16px;
    height: 16px;
  }

  .info-text {
    font-size: 11px;
    margin-top: 1.25rem;
  }

  .loading {
    padding: 2rem 1rem;
  }

  .spinner {
    width: 40px;
    height: 40px;
    border-width: 3px;
  }
}

@media (prefers-color-scheme: dark) {
  .auth-layout {
    background: #1a1a1a;
  }

  .auth-container {
    background: #1e1e1e;
    border-color: #333;
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.3);
  }

  .auth-header {
    border-bottom-color: #333;
  }

  .logo {
    color: #e0e0e0;
  }
  
  .login-header h2 {
    color: #ffffff;
  }
  
  .login-header p {
    color: #b0b0b0;
  }
}
</style>
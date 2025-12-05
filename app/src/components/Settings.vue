<template>
  <div class="settings-container">
    <h2>Settings</h2>
    <p>Paramètres de votre compte</p>
  </div>
</template>

<script setup>
</script>

<style scoped>
.settings-container {
  padding: 2rem;
}

h2 {
  margin: 0 0 1rem 0;
  font-size: 1.5rem;
  color: #1a1a1a;
}

p {
  color: #666;
}

@media (prefers-color-scheme: dark) {
  h2 {
    color: #ffffff;
  }

  p {
    color: #b0b0b0;
  }
}
</style>


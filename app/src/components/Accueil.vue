<template>
  <div class="accueil-container">
    <div class="page-header">
      <div class="header-left">
        <i class="pi pi-home header-icon"></i>
        <h2>Accueil</h2>
      </div>
    </div>
    <div class="page-content">
      <p>Bienvenue sur votre tableau de bord</p>
    </div>
  </div>
</template>

<script setup>
</script>

<style scoped>
.accueil-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2rem;
  border-bottom: 1px solid #e0e0e0;
  background: #ffffff;
  height: 72px;
  box-sizing: border-box;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.header-icon {
  font-size: 1.25rem;
  color: #666;
}

h2 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
  color: #1a1a1a;
}

.page-content {
  padding: 2rem;
  flex: 1;
}

p {
  color: #666;
}

@media (max-width: 768px) {
  .page-header {
    padding: 0 1rem;
    height: 60px;
  }

  h2 {
    font-size: 0.95rem;
  }

  .header-icon {
    font-size: 0.9rem;
  }
}

@media (prefers-color-scheme: dark) {
  .page-header {
    background: #1e1e1e;
    border-bottom-color: #333;
  }

  .header-icon {
    color: #9ca3af;
  }

  h2 {
    color: #ffffff;
  }

  p {
    color: #b0b0b0;
  }
}
</style>


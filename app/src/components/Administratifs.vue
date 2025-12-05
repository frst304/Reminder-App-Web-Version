<template>
  <div class="administratifs-container">
    <div class="page-header">
      <div class="header-left">
        <i class="pi pi-file header-icon"></i>
        <h2>Administratifs</h2>
      </div>
      <button class="btn-add">
        <i class="pi pi-plus"></i>
        <span class="btn-text">Ajouter un document</span>
      </button>
    </div>
    <div class="page-content">
      <p>Gestion des paramètres administratifs</p>
    </div>
  </div>
</template>

<script setup>
</script>

<style scoped>
.administratifs-container {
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

.btn-add {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background: #4285f4;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s ease;
}

.btn-add:hover {
  background: #3367d6;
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

  .btn-add {
    padding: 0.5rem;
    width: 36px;
    height: 36px;
    justify-content: center;
    border-radius: 6px;
    gap: 0;
  }

  .btn-add .btn-text {
    display: none;
  }

  .btn-add i {
    font-size: 1rem;
    margin: 0;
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


import { ref } from 'vue'

const toast = ref({
  visible: false,
  message: '',
  type: 'success' // 'success' ou 'error'
})

export function useToast() {
  function showToast(message, type = 'success', duration = 3000) {
    toast.value = {
      visible: true,
      message,
      type,
      duration
    }
  }

  function showSuccess(message, duration = 3000) {
    showToast(message, 'success', duration)
  }

  function showError(message, duration = 4000) {
    showToast(message, 'error', duration)
  }

  function hideToast() {
    toast.value.visible = false
  }

  return {
    toast,
    showToast,
    showSuccess,
    showError,
    hideToast
  }
}


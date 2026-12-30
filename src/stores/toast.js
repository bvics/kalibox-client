import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useToast = defineStore('toast', () => {
  const items = ref([])
  let id = 0
  function push (message, type = 'success', ms = 3000) {
    // Huwag ulitin ang parehong mensaheng nakalabas pa
    if (items.value.some(x => x.message === message)) return
    const t = { id: ++id, message, type }
    items.value.push(t)
    setTimeout(() => { items.value = items.value.filter(x => x.id !== t.id) }, ms)
  }
  return {
    items,
    success: m => push(m, 'success'),
    error: m => push(m, 'error', 5000),
    info: m => push(m, 'info')
  }
})

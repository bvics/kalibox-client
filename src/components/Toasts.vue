<script setup>
import { useToast } from '../stores/toast'
const toast = useToast()
const tone = { success: 'bg-mint text-ink', error: 'bg-rose text-ink', info: 'bg-ink text-white ring-1 ring-white/25' }
</script>
<template>
  <div class="no-print pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
    <div v-for="t in toast.items" :key="t.id" :class="['max-w-md rounded-lg px-4 py-3 text-sm font-semibold shadow-lg', tone[t.type]]">{{ t.message }}</div>
  </div>
</template>

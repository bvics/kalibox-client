<script setup>
/*
| Background, card, at footer ng login, setup, at unang pagpalit ng password.
| Habang hindi pa `ready`: spinner lang, para makita ang buong background.
*/
import landscape from '../assets/bg-landscape.webp'
import landscapeLg from '../assets/bg-landscape-lg.webp'
import portrait from '../assets/bg-portrait.webp'
defineProps({
  ready: { type: Boolean, default: true },
  message: { type: String, default: 'Kumokonekta sa server…' },
  failed: { type: String, default: '' },
  wide: Boolean
})
defineEmits(['shown', 'retry'])
</script>
<template>
  <div class="auth-page relative isolate flex min-h-dvh flex-col">
    <div class="fixed inset-x-0 top-0 -z-10 h-lvh bg-ink">
      <picture>
        <source media="(orientation: landscape)" :srcset="`${landscape} 1920w, ${landscapeLg} 2688w`" sizes="100vw">
        <img :src="portrait" alt="" class="size-full object-cover object-[50%_30%]" @load="$emit('shown')" @error="$emit('shown')">
      </picture>
      <div class="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-ink to-transparent"></div>
    </div>
    <main class="flex flex-1 flex-col items-center justify-end px-4 pt-6 landscape:items-end landscape:justify-center landscape:px-[max(1rem,5vw)]">
      <Transition name="auth" mode="out-in">
        <div v-if="ready" :class="['auth-card', wide ? 'max-w-md' : 'max-w-sm']"><slot /></div>
        <div v-else-if="failed" class="auth-card max-w-sm text-center" role="alert">
          <h1 class="h2">Hindi maka-connect</h1>
          <p class="mt-2 text-sm text-soft">{{ failed }}</p>
          <button class="btn btn-brand mt-5 w-full" @click="$emit('retry')">Subukan ulit</button>
        </div>
        <div v-else class="absolute inset-x-4 bottom-20 flex flex-col items-center gap-4 text-center" role="status">
          <span class="spinner" aria-hidden="true"></span>
          <p class="rounded-full bg-ink/80 px-4 py-1.5 text-sm font-medium">{{ message }}</p>
        </div>
      </Transition>
    </main>
    <footer class="px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-soft">© 2026 Designed by: RDT Systems</footer>
  </div>
</template>

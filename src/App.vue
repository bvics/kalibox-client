<script setup>
import { computed, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSession } from './stores/session'
import { useAlerts } from './stores/alerts'
import { updateReady, applyUpdate } from './lib/pwa'
import { disablePush } from './lib/push'
import Toasts from './components/Toasts.vue'
import BIcon from './components/BIcon.vue'
import Modal from './components/Modal.vue'

const session = useSession()
const alerts = useAlerts()
const route = useRoute()
const router = useRouter()
const ready = computed(() => session.user && !session.user.mustChangePassword && !route.meta.open)
// Madilim ang login at registration, maliwanag ang loob; sumusunod ang kulay ng browser
watchEffect(() => {
  const dark = !ready.value && !session.boot
  document.documentElement.classList.toggle('dark-page', dark)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#06090d' : '#00b1ff')
})
const nav = computed(() => (session.isStaff
  ? [['/desk', 'qr', 'Check-in'], ['/members', 'people', 'Members', alerts.data.pendingRegistrations], ['/classes', 'calendar', 'Classes'], ['/topups', 'wallet', 'Load', alerts.data.pendingTopUps], ['/cash', 'cash', 'Kaha'], ['/expenses', 'receipt', 'Gastos'], ['/attendance', 'badge', session.isOwner ? 'Attendance at payroll' : 'Attendance'], ['/alerts', 'bell', 'Alerts', alerts.data.unread], ['/reports', 'chart', 'Report'], ['/settings', 'gear', 'Settings']]
  : [['/pass', 'qr', 'Pass'], ['/schedule', 'calendar', 'Classes'], ['/wallet', 'wallet', 'Wallet']]))
watch(() => ready.value && session.isStaff, on => (on ? alerts.start() : alerts.stop()), { immediate: true })
// Kasama ang mga nasa loob: naka-highlight pa rin ang Members kapag nasa profile
const here = to => route.path === to || route.path.startsWith(`${to}/`)
// Sa phone: limang pangunahing page, nasa "Iba pa" ang natitira
const main = computed(() => (nav.value.length > 6 ? nav.value.slice(0, 5) : nav.value))
const rest = computed(() => nav.value.slice(main.value.length))
const more = ref(false)
async function logout () {
  // Huwag nang magpadala ng alerts sa device na naka-logout
  if (session.isStaff) await disablePush().catch(() => {})
  session.logout()
  router.push('/login')
}
function openPopup () { const l = alerts.popup.link; alerts.popup = null; router.push(l) }
</script>

<template>
  <Toasts />
  <div v-if="updateReady" class="no-print flex items-center justify-center gap-3 bg-sun px-4 py-2 text-sm font-semibold text-ink">
    May bagong bersyon ang app. <button class="cursor-pointer underline" @click="applyUpdate">I-update</button>
  </div>
  <div v-if="ready && alerts.popup" role="alert" :class="['no-print fixed inset-x-3 top-3 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-xl p-4 shadow-2xl', alerts.popup.type === 'Expired' ? 'panic' : 'bg-sun text-ink']">
    <BIcon :name="{ TopUp: 'wallet', Registration: 'people' }[alerts.popup.type] || 'warning'" class="text-2xl" />
    <button class="min-w-0 flex-1 cursor-pointer text-left" @click="openPopup"><strong class="block">{{ alerts.popup.title }}</strong><span class="text-sm">{{ alerts.popup.body }}</span></button>
    <button class="grid size-10 cursor-pointer place-items-center" aria-label="Isara" @click="alerts.popup = null"><BIcon name="x" /></button>
  </div>

  <div v-if="ready" class="lg:flex">
    <aside class="on-brand no-print hidden w-56 shrink-0 flex-col gap-1 self-start overflow-y-auto bg-brand p-4 text-ink lg:sticky lg:top-0 lg:flex lg:h-dvh">
      <div class="mb-3 px-3 pt-1"><img src="/logo-mark.png" alt="" width="88" height="88" class="mb-2 size-16 rounded-xl bg-ink object-contain p-1.5"><p class="font-display text-2xl leading-none font-bold">{{ session.settings?.gymName }}</p></div>
      <RouterLink v-for="[to, icon, label, count] in nav" :key="to" :to="to" :class="['flex min-h-11 items-center gap-3 rounded-lg px-3 leading-tight', here(to) ? 'bg-white font-semibold shadow-sm' : 'font-medium hover:bg-white/30']">
        <BIcon :name="icon" />{{ label }}<span v-if="count" class="num ml-auto rounded-full bg-sun px-2 text-xs font-bold text-ink">{{ count }}</span>
      </RouterLink>
      <div class="mt-auto px-3 pt-2 text-sm">
        <p class="truncate font-semibold">{{ session.user.name }}</p>
        <RouterLink to="/password" class="block py-1 hover:underline">Palitan ang password</RouterLink>
        <button class="cursor-pointer py-1 hover:underline" @click="logout">Mag-logout</button>
      </div>
    </aside>
    <div class="min-w-0 flex-1">
      <header class="on-brand no-print flex items-center justify-between gap-3 bg-brand px-4 pt-[max(.5rem,env(safe-area-inset-top))] pb-2 text-ink lg:hidden">
        <div class="flex min-w-0 items-center gap-2.5"><img src="/logo-mark.png" alt="" width="40" height="40" class="size-10 shrink-0 rounded-lg bg-ink object-contain p-1"><p class="truncate font-display text-xl font-bold">{{ session.settings?.gymName }}</p></div>
        <div class="flex shrink-0">
          <RouterLink to="/password" class="grid size-10 place-items-center" aria-label="Palitan ang password"><BIcon name="key" /></RouterLink>
          <button class="grid size-10 place-items-center" aria-label="Mag-logout" @click="logout"><BIcon name="logout" /></button>
        </div>
      </header>
      <main class="mx-auto max-w-6xl px-4 pt-4 pb-28 lg:px-8 lg:pt-8 lg:pb-12"><RouterView /></main>
    </div>
    <nav class="on-brand no-print fixed inset-x-0 bottom-0 z-40 flex bg-brand text-ink pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Menu">
      <RouterLink v-for="[to, icon, label, count] in main" :key="to" :to="to" :class="['relative flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[11px]', here(to) ? 'bg-white font-semibold' : 'font-medium']">
        <BIcon :name="icon" class="text-lg" /><span class="max-w-full truncate">{{ label }}</span>
        <span v-if="count" class="num absolute top-1 left-1/2 ml-2 rounded-full bg-sun px-1.5 text-[10px] font-bold text-ink">{{ count }}</span>
      </RouterLink>
      <button v-if="rest.length" :class="['relative flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 py-2.5 text-[11px]', rest.some(n => here(n[0])) ? 'bg-white font-semibold' : 'font-medium']" @click="more = true">
        <BIcon name="more" class="text-lg" /><span class="max-w-full truncate">Iba pa</span>
        <span v-if="rest.some(n => n[3])" class="num absolute top-1 left-1/2 ml-2 rounded-full bg-sun px-1.5 text-[10px] font-bold text-ink">{{ rest.reduce((t, n) => t + (n[3] || 0), 0) }}</span>
      </button>
    </nav>
    <Modal v-if="more" title="Iba pa" @close="more = false">
      <RouterLink v-for="[to, icon, label, count] in rest" :key="to" :to="to" class="flex min-h-12 items-center gap-3 rounded-lg px-3 font-medium hover:bg-raised" @click="more = false">
        <BIcon :name="icon" />{{ label }}<span v-if="count" class="num ml-auto rounded-full bg-sun px-2 text-xs font-bold text-ink">{{ count }}</span>
      </RouterLink>
    </Modal>
  </div>
  <main v-else-if="session.boot" class="grid min-h-dvh place-items-center p-6 text-center">
    <div v-if="session.boot === 'failed'" role="alert"><h1 class="h1">Hindi maka-connect</h1><p class="mt-2 text-soft">I-check ang internet. Naka-login ka pa rin.</p><button class="btn btn-brand mt-5" @click="session.retry()">Subukan ulit</button></div>
    <p v-else role="status" class="text-soft">Binubuksan… Kung matagal na hindi nagamit, hanggang isang minuto ito.</p>
  </main>
  <RouterView v-else />
</template>

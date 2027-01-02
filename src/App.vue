<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSession } from './stores/session'
import { useAlerts } from './stores/alerts'
import { endView } from './lib/api'
import { updateReady, applyUpdate } from './lib/pwa'
import { disablePush } from './lib/push'
import { installOpen } from './lib/install'
import { dark, loadTheme } from './lib/theme'
import Toasts from './components/Toasts.vue'
import BIcon from './components/BIcon.vue'
import InstallGuide from './components/InstallGuide.vue'
import GymPicture from './components/GymPicture.vue'
import SideMenu from './components/SideMenu.vue'
import { ROLE, todayKey } from './lib/format'
import { helpLink } from './lib/guide'
import { setupPending, stepsLeft } from './lib/setup'

const session = useSession()
const alerts = useAlerts()
const route = useRoute()
const router = useRouter()
const ready = computed(() => session.user && !session.user.mustChangePassword && !session.user.waiverDue && !route.meta.open)
watch(() => session.user?._id, id => id && loadTheme(id), { immediate: true })
// Laging madilim ang login at registration; sa loob, ang theme na pinili. Sumusunod ang kulay ng browser
watchEffect(() => {
  const auth = !ready.value && !session.boot
  document.documentElement.classList.toggle('dark-page', auth)
  document.documentElement.classList.toggle('dark', !auth && dark.value)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', auth ? '#06090d' : '#0d6efd')
})
const groups = computed(() => (session.isSuper
  ? [['Superadmin', [['/super/accounts', 'people', 'Accounts'], ['/super/usage', 'chart', 'Usage'], ['/super/log', 'records', 'Log'], ['/super/clear', 'trash', 'Clear data']]]]
  : session.isStaff
  ? [
      ...(setupPending(session.settings) ? [['Getting started', [['/start', 'list', 'Initial setup', stepsLeft(session.settings)]]]] : []),
      ['Front desk', [['/dashboard', 'home', 'Dashboard'], ['/desk', 'qr', 'Check-in', alerts.data.devices?.length], ['/records', 'records', 'Payment records'], ['/members', 'people', 'Members', alerts.data.pendingRegistrations], ['/classes', 'calendar', 'Classes'], ['/topups', 'wallet', 'Load', alerts.data.pendingTopUps], ['/alerts', 'bell', 'Alerts', alerts.data.unread]]],
      ['Money and staff', [['/cash', 'cash', 'Cash drawer'], ['/expenses', 'receipt', 'Expenses'], ['/attendance', 'badge', session.isOwner ? 'Attendance and payroll' : 'Attendance'], ['/reports', 'chart', 'Report'], ...(session.isOwner ? [['/audit', 'history', 'Audit trail']] : []), ['/printer', 'printer', 'Printer'], ['/settings', 'gear', 'Settings'], ['/guide', 'help', 'Guide']]]
    ]
  : [['Member', [['/pass', 'home', 'Dashboard'], ['/schedule', 'calendar', 'Classes'], ['/training', 'trophy', 'My Training'], ['/wallet', 'wallet', 'Wallet'], ['/gym', 'clock', 'Hours and rules'], ['/guide', 'help', 'Guide']]]]))
// "Paano ito?": diretso sa paksa ng page na nakabukas
const help = computed(() => (session.isSuper || route.path.startsWith('/guide') ? '' : helpLink(session.user?.role, route)))
const waiting = computed(() => groups.value.flatMap(g => g[1]).reduce((t, n) => t + (n[3] || 0), 0))
watch(() => ready.value && session.isStaff, on => (on ? alerts.start() : alerts.stop()), { immediate: true })
// Drawer sa phone at tablet. Native dialog: kusang may focus trap at Esc
const menu = ref(false); const drawer = ref(null)
watch(menu, async on => { await nextTick(); if (on) drawer.value?.showModal() })
const wide = window.matchMedia('(min-width: 64rem)')
const onWide = () => { if (wide.matches) menu.value = false }
onMounted(() => wide.addEventListener('change', onWide)); onBeforeUnmount(() => wide.removeEventListener('change', onWide))
// Sa simula ng paglipat, hindi sa dulo: baka binuksan na ulit ang menu habang naglo-load ang page
onBeforeUnmount(router.beforeEach(() => { menu.value = false }))
const dateText = () => new Date(`${todayKey()}T00:00:00Z`).toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
async function logout () {
  menu.value = false
  if (session.viewer) return endView()
  // Huwag nang magpadala ng alerts sa device na naka-logout
  if (session.isStaff) await disablePush().catch(() => {})
  session.logout()
  router.push('/login')
}
function openPopup () { const l = alerts.popup.link; alerts.popup = null; router.push(l) }
</script>

<template>
  <Toasts />
  <InstallGuide v-if="installOpen" :class="!ready && 'auth-page'" />
  <div v-if="updateReady" class="no-print flex items-center justify-center gap-3 bg-sun px-4 py-2 text-sm font-semibold text-ink">
    A new version of the app is available. <button class="cursor-pointer underline" @click="applyUpdate">Update</button>
  </div>
  <div v-if="ready && alerts.popup" role="alert" :class="['no-print fixed inset-x-3 top-3 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-xl p-4 shadow-2xl', alerts.popup.type === 'Expired' ? 'panic' : 'bg-sun text-ink']">
    <BIcon :name="{ TopUp: 'wallet', Registration: 'people' }[alerts.popup.type] || 'warning'" class="text-2xl" />
    <button class="min-w-0 flex-1 cursor-pointer text-left" @click="openPopup"><strong class="block">{{ alerts.popup.title }}</strong><span class="text-sm">{{ alerts.popup.body }}</span></button>
    <button class="grid size-10 cursor-pointer place-items-center" aria-label="Close" @click="alerts.popup = null"><BIcon name="x" /></button>
  </div>

  <!-- Picture ng gym sa likod. Sapat ang patong para mabasa ang text kahit sa pinakamaliwanag na bahagi -->
  <div v-if="ready" class="gym-backdrop no-print pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh" aria-hidden="true"><GymPicture :class="!dark && 'gym-light'" /><div class="absolute inset-0 bg-paper/85"></div></div>
  <div v-if="ready" class="lg:flex">
    <aside class="no-print hidden w-58 shrink-0 self-start lg:sticky lg:top-0 lg:block lg:h-dvh"><SideMenu :groups="groups" @logout="logout" /></aside>
    <div class="min-w-0 flex-1">
      <header class="on-brand no-print sticky top-0 z-40 flex items-center gap-2.5 bg-brand px-3 pt-[max(.5rem,env(safe-area-inset-top))] pb-2 text-white shadow-sm lg:hidden">
        <button type="button" class="btn-light relative size-10 shrink-0 text-xl" :aria-label="waiting ? `Open menu, ${waiting} pending` : 'Open menu'" @click="menu = true"><BIcon name="list" /><span v-if="waiting" class="num absolute -top-1.5 -right-1.5 rounded-full bg-sun px-1.5 text-[11px] font-bold text-ink">{{ waiting }}</span></button>
        <div class="min-w-0 flex-1 leading-tight"><p class="truncate font-bold">{{ session.settings?.gymName }}</p><p class="truncate text-xs">Management System</p></div>
        <span class="hidden max-w-48 truncate rounded bg-white px-2 py-0.5 text-xs font-bold text-brand-dark min-[360px]:block">{{ ROLE[session.user.role] }}</span>
        <button type="button" class="btn-light size-10 shrink-0" :aria-label="session.viewer ? 'End view' : 'Log out'" @click="logout"><BIcon name="logout" /></button>
      </header>
      <div class="no-print hidden items-center justify-between gap-4 bg-panel px-8 py-3 shadow-sm lg:flex"><p class="truncate font-bold text-brand">{{ session.settings?.gymName }}</p><p class="flex shrink-0 items-center gap-5 text-sm text-soft"><RouterLink v-if="help" :to="help" class="flex items-center gap-1.5 text-brand hover:underline"><BIcon name="help" />How does this work?</RouterLink>{{ dateText() }}</p></div>
      <main class="mx-auto max-w-6xl px-4 pt-4 pb-12 lg:px-8 lg:pt-6"><p class="no-print mb-3 flex items-center justify-between gap-3 text-sm text-soft lg:hidden">{{ dateText() }}<RouterLink v-if="help" :to="help" class="flex min-h-8 shrink-0 items-center gap-1.5 text-brand"><BIcon name="help" />How does this work?</RouterLink></p><RouterView /></main>
    </div>
    <dialog v-if="menu" ref="drawer" aria-label="Menu" class="drawer no-print m-0 h-dvh max-h-none w-[260px] max-w-[85vw] shadow-lg backdrop:bg-black/40" @close="menu = false" @click.self="menu = false"><SideMenu closable :groups="groups" @close="menu = false" @logout="logout" /></dialog>
  </div>
  <main v-else-if="session.boot" class="grid min-h-dvh place-items-center p-6 text-center">
    <div v-if="session.boot === 'failed'" role="alert"><h1 class="h1">Cannot connect</h1><p class="mt-2 text-soft">Check your internet connection. You are still logged in.</p><button class="btn btn-brand mt-5" @click="session.retry()">Try again</button></div>
    <p v-else role="status" class="text-soft">Opening… If the app has been idle for a while, this can take up to one minute.</p>
  </main>
  <RouterView v-else />

  <div v-if="ready && session.viewer" class="no-print h-24 sm:h-14">
    <div class="fixed inset-x-0 bottom-0 z-40 flex flex-wrap items-center justify-center gap-x-4 bg-sun px-4 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] text-sm text-ink lg:left-58" role="region" aria-label="Superadmin view">
      <p class="min-w-0 wrap-anywhere">Viewing as <strong>{{ session.user.name }}</strong> ({{ ROLE[session.user.role] }}). View only.</p>
      <button type="button" class="min-h-9 cursor-pointer font-semibold underline" @click="endView">Back to superadmin</button>
    </div>
  </div>
</template>

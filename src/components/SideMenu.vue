<script setup>
// Laman ng sidebar: pareho sa desktop at sa drawer ng phone
import { useRoute } from 'vue-router'
import { useSession } from '../stores/session'
import { ROLE } from '../lib/format'
import { canInstall, install } from '../lib/install'
import { dark, toggleTheme } from '../lib/theme'
import BIcon from './BIcon.vue'
defineProps({ groups: { type: Array, required: true }, closable: Boolean })
defineEmits(['close', 'logout'])
const session = useSession(); const route = useRoute()
// Kasama ang mga nasa loob: naka-highlight pa rin ang Members kapag nasa profile
const here = to => route.path === to || route.path.startsWith(`${to}/`)
</script>
<template>
  <div class="on-brand flex h-full flex-col bg-brand text-white">
    <div class="border-b border-white/25 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div class="flex items-center gap-2.5">
        <img src="/logo-mark.png" alt="" width="44" height="44" class="size-11 shrink-0 rounded-lg bg-ink object-contain p-1">
        <div class="min-w-0 flex-1"><p class="leading-tight font-bold wrap-anywhere">{{ session.settings?.gymName }}</p><p class="text-xs">Management System</p></div>
        <button v-if="closable" type="button" class="btn-light size-10 shrink-0" aria-label="Close menu" @click="$emit('close')"><BIcon name="x" /></button>
      </div>
      <div class="mt-3 text-sm"><p class="text-xs">Logged in as</p><p class="font-semibold wrap-anywhere">{{ session.user.name }} <span class="ml-1 inline-block rounded bg-white px-1.5 text-xs font-bold text-brand-dark">{{ ROLE[session.user.role] }}</span></p></div>
    </div>
    <nav class="flex-1 overflow-y-auto overscroll-contain px-2 py-2" aria-label="Menu">
      <template v-for="[title, items] in groups" :key="title">
        <p class="px-2 pt-2 pb-1 text-[11px] tracking-wider uppercase">{{ title }}</p>
        <RouterLink v-for="[to, icon, label, count] in items" :key="to" :to="to" :aria-current="here(to) ? 'page' : null" :class="['flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm leading-tight pointer-coarse:min-h-11', here(to) ? 'bg-brand-dark font-semibold' : 'hover:bg-brand-dark']" @click="$emit('close')">
          <BIcon :name="icon" />{{ label }}<span v-if="count" class="num ml-auto rounded-full bg-sun px-2 text-xs font-bold text-ink">{{ count }}</span>
        </RouterLink>
      </template>
    </nav>
    <div class="border-t border-white/25 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <button v-if="canInstall" type="button" class="btn-light mb-2 min-h-10 w-full text-sm" @click="$emit('close'); install()"><BIcon name="download" />Install app</button>
      <div class="mb-2 flex justify-around gap-2 text-sm">
        <button type="button" class="flex min-h-9 cursor-pointer items-center gap-1.5 hover:underline" @click="toggleTheme(session.user._id)"><BIcon :name="dark ? 'sun' : 'moon'" />{{ dark ? 'Light theme' : 'Dark theme' }}</button>
        <RouterLink v-if="!session.viewer" to="/password" class="flex min-h-9 items-center gap-1.5 hover:underline" aria-label="Change password" title="Change password" @click="$emit('close')"><BIcon name="key" />Password</RouterLink>
      </div>
      <button type="button" class="btn-light min-h-10 w-full text-sm" @click="$emit('logout')"><BIcon name="logout" />{{ session.viewer ? 'End view' : 'Log out' }}</button>
    </div>
  </div>
</template>

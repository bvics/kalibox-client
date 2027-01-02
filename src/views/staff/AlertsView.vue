<script setup>
import { api } from '../../lib/api'
import { peso, fmtDate, fmtStamp } from '../../lib/format'
import { useAlerts } from '../../stores/alerts'
import BIcon from '../../components/BIcon.vue'
const alerts = useAlerts()
const color = { Expired: 'text-rose', Expiring: 'text-sun', Unpaid: 'text-rose', TopUp: 'text-mint', Registration: 'text-brand', Device: 'text-rose' }
const read = async () => { await api.post('/alerts/read').catch(() => {}); alerts.refresh() }
</script>
<template>
  <div class="flex flex-wrap items-center justify-between gap-3"><h1 class="h1"><BIcon name="bell" class="mr-2 align-[-.15em]" />Alerts</h1><button v-if="alerts.data.unread" class="btn" @click="read">Mark all as read</button></div>
  <section v-if="alerts.data.unpaid.length" class="mt-6 rounded-xl border border-rose bg-panel p-4">
    <h2 class="h2">Unpaid classes: <span class="num">{{ peso(alerts.data.unpaid.reduce((t, u) => t + u.fee, 0)) }}</span></h2>
    <ul class="mt-2 divide-y divide-line"><li v-for="u in alerts.data.unpaid" :key="u._id"><RouterLink :to="u.member ? `/members/${u.member._id}` : `/classes/${u.gymClass?._id}`" class="flex min-h-11 items-center justify-between gap-3 py-2 hover:underline"><span>{{ u.member?.name || u.name }}, {{ u.gymClass?.title }} <span class="text-soft">{{ fmtDate(u.gymClass?.date) }}</span></span><span class="num font-semibold">{{ peso(u.fee) }}</span></RouterLink></li></ul>
  </section>
  <p v-if="!alerts.data.alerts.length" class="mt-6 text-soft">No alerts. Expired members who scanned, unpaid classes, load requests, new registrations, and members using a different phone will appear here.</p>
  <ul v-else class="card mt-6 divide-y divide-line overflow-hidden"><li v-for="a in alerts.data.alerts" :key="a._id"><RouterLink :to="a.link" :class="['flex gap-3 px-4 py-3 hover:bg-raised', a.readAt && 'opacity-65']"><BIcon :name="{ TopUp: 'wallet', Registration: 'people' }[a.type] || 'warning'" :class="['mt-1', color[a.type]]" /><span class="min-w-0 flex-1"><strong class="block">{{ a.title }}</strong><span class="text-sm text-soft">{{ a.body }}</span></span><span class="shrink-0 text-sm text-soft">{{ fmtStamp(a.createdAt) }}</span></RouterLink></li></ul>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { fmtStamp } from '../../lib/format'
import BIcon from '../../components/BIcon.vue'
const u = ref(null); const error = ref(''); const busy = ref(false)
// Kinukuha lang kapag binuksan o ni-refresh: walang dagdag na load
async function load () {
  busy.value = true
  try { u.value = (await api.get('/super/usage')).data; error.value = '' } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
onMounted(load)
const n = (v, d = 1) => v.toLocaleString('en-PH', { maximumFractionDigits: d })
const size = v => (v >= 1024 ? `${n(v / 1024, 2)} GB` : `${n(v, v < 10 ? 2 : 1)} MB`)
const level = p => (p >= 90 ? ['Almost full', 'text-rose', 'bg-rose'] : p >= 70 ? ['Filling up', 'text-sun', 'bg-sun'] : ['Plenty of room', 'text-mint', 'bg-brand'])
const groups = computed(() => {
  const { limits: l, mongo: m, render: r, traffic: t } = u.value
  const row = (label, used, max, show, note) => ({ label, used, max, show, note, pct: used === null ? null : used / max * 100 })
  return [
    ['MongoDB Atlas', [
      m.clusterMb === null ? row('Storage used by this app', m.usedMb, l.dbMb, size, 'Other databases in the cluster are not visible. If other apps are here, they share the limit.') : row('Storage used by the whole cluster', m.clusterMb, l.dbMb, size, `${size(m.usedMb)} is used by this app (${m.database}).`),
      row('Connections', m.connections, l.connections, v => n(v, 0), m.connections === null ? 'Atlas does not provide this to this database user.' : '')
    ]],
    ['Render', [
      row('Memory (RAM)', r.ramMb, l.ramMb, size, `Awake for ${n(r.uptimeHours)} hours since the last restart.`),
      row('Hours awake this month', t.month.hours, l.hours, v => `${n(v)} hours`, 'Counts this app only. Other apps in your Render workspace share the limit.'),
      row('Bandwidth this month', t.month.mbOut, l.bandwidthMb, size, 'Estimate, for this app only. Other apps in the workspace also share it.')
    ]]
  ]
})
const traffic = computed(() => [['Today', u.value.traffic.today], ['Last 7 days', u.value.traffic.week], ['This month', u.value.traffic.month]])
</script>
<template>
  <div class="flex flex-wrap items-end justify-between gap-3"><div><h1 class="h1"><BIcon name="chart" class="mr-2 align-[-.15em]" />Usage</h1><p class="mt-1 text-sm text-soft">Usage compared to the free tier limits.<template v-if="u"> As of {{ fmtStamp(u.at) }}.</template></p></div><button class="btn" :disabled="busy" @click="load">{{ busy ? 'One moment…' : 'Refresh' }}</button></div>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <template v-if="u">
    <section v-for="[title, rows] in groups" :key="title" class="mt-6">
      <h2 class="h2">{{ title }}</h2>
      <div class="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div v-for="x in rows" :key="x.label" class="card p-4">
          <p class="text-sm text-soft">{{ x.label }}</p>
          <template v-if="x.pct !== null">
            <p class="num mt-1"><span class="text-xl font-bold">{{ x.show(x.used) }}</span> <span class="text-sm text-soft">of {{ x.show(x.max) }}</span></p>
            <div class="mt-3 h-2 overflow-hidden rounded-full bg-raised" role="meter" :aria-label="x.label" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.min(100, Math.round(x.pct))"><div :class="['h-full rounded-full', level(x.pct)[2]]" :style="{ width: `${Math.min(100, x.pct)}%` }" /></div>
            <p :class="['num mt-2 text-sm font-semibold', level(x.pct)[1]]">{{ n(x.pct) }}%, {{ level(x.pct)[0].toLowerCase() }}</p>
          </template>
          <p v-else class="mt-1 text-xl font-bold">Not available</p>
          <p v-if="x.note" class="mt-1 text-sm text-soft">{{ x.note }}</p>
        </div>
      </div>
    </section>
    <section class="mt-6"><h2 class="h2">API traffic</h2><div class="card mt-3 overflow-x-auto"><table class="table num"><thead><tr><th>Period</th><th class="!text-right">Requests</th><th class="!text-right">Sent</th><th class="!text-right">Errors</th></tr></thead><tbody><tr v-for="[l, t] in traffic" :key="l"><td>{{ l }}</td><td class="text-right">{{ n(t.requests, 0) }}</td><td class="text-right">{{ size(t.mbOut) }}</td><td :class="['text-right', t.errors && 'font-semibold text-rose']">{{ t.errors }}</td></tr></tbody></table></div></section>
    <div class="mt-6 grid items-start gap-6 lg:grid-cols-2">
      <section class="min-w-0"><h2 class="h2">Gym database contents</h2><div class="card mt-3 overflow-x-auto"><table class="table num"><thead><tr><th>Collection</th><th class="!text-right">Records</th><th class="!text-right">Size</th></tr></thead><tbody><tr v-for="c in u.mongo.collections" :key="c.name"><td class="wrap-anywhere">{{ c.name }}</td><td class="text-right">{{ n(c.count, 0) }}</td><td class="text-right">{{ c.mb === null ? '' : size(c.mb) }}</td></tr></tbody></table></div></section>
      <section v-if="u.mongo.databases?.length > 1" class="min-w-0"><h2 class="h2">Databases in the cluster</h2><div class="card mt-3 overflow-x-auto"><table class="table num"><thead><tr><th>Database</th><th class="!text-right">Size</th></tr></thead><tbody><tr v-for="x in u.mongo.databases" :key="x.name"><td class="wrap-anywhere">{{ x.name }}</td><td class="text-right">{{ size(x.mb) }}</td></tr></tbody></table></div></section>
    </div>
  </template>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { api, errMsg } from '../../lib/api'
import { fmtDate, fmtTime, todayKey, ROLE } from '../../lib/format'
import BIcon from '../../components/BIcon.vue'
const KINDS = {
  Void: 'Voided and rejected', Edit: 'Edits', Discount: 'Discount', Delete: 'Deletions', Password: 'Password', Account: 'Accounts',
  Cash: 'Cash drawer', Class: 'Classes', Staffing: 'Employees and attendance', Settings: 'Settings', Backup: 'Backups'
}
const TONE = { Void: 'text-rose', Delete: 'text-rose', Discount: 'text-sun', Password: 'text-sun' }
const week = () => { const d = new Date(`${todayKey()}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - 6); return d.toISOString().slice(0, 10) }
const f = ref({ from: week(), to: todayKey(), kind: '', by: '', q: '' }); const page = ref(1)
const d = ref(null); const error = ref(''); const loading = ref(false)
let seq = 0; let timer
async function load () {
  if (!f.value.from || !f.value.to) return
  const n = ++seq; loading.value = true
  try { const { data } = await api.get('/audit', { params: { ...f.value, page: page.value } }); if (n === seq) { d.value = data; error.value = '' } } catch (e) { if (n === seq) { d.value = null; error.value = errMsg(e) } } finally { if (n === seq) loading.value = false }
}
onMounted(load)
const again = () => { page.value = 1; load() }
watch(() => [f.value.from, f.value.to, f.value.kind, f.value.by], again)
watch(() => f.value.q, () => { clearTimeout(timer); timer = setTimeout(again, 300) })
const go = n => { page.value = n; load(); window.scrollTo({ top: 0 }) }
const today = () => { f.value.from = f.value.to = todayKey() }
// Pinagsama kada araw para madaling basahin
const days = computed(() => {
  const m = new Map()
  for (const r of d.value.rows) { if (!m.has(r.date)) m.set(r.date, []); m.get(r.date).push(r) }
  return [...m]
})
</script>
<template>
  <h1 class="h1"><BIcon name="history" class="mr-2 align-[-.15em]" />Audit trail</h1>
  <p class="mt-1 text-sm text-soft">Changes, voids, discounts, and resets made by staff and admins. These cannot be deleted or changed in the app.</p>
  <div class="mt-4 grid grid-cols-2 items-end gap-3 lg:grid-cols-[auto_auto_1fr_1fr_1.4fr_auto]">
    <label><span class="label">From</span><input v-model="f.from" type="date" class="input" :max="todayKey()"></label>
    <label><span class="label">To</span><input v-model="f.to" type="date" class="input" :max="todayKey()"></label>
    <label><span class="label">Type</span><select v-model="f.kind" class="input"><option value="">All</option><option v-for="(l, k) in KINDS" :key="k" :value="k">{{ l }}</option></select></label>
    <label><span class="label">By</span><select v-model="f.by" class="input"><option value="">All</option><option value="Staff">All staff</option><option value="Owner">All admins</option><option v-for="p in d?.people || []" :key="p._id" :value="p._id">{{ p.name }} ({{ ROLE[p.role] }})</option></select></label>
    <label class="col-span-2 lg:col-span-1"><span class="label">Search</span><input v-model="f.q" type="search" class="input" placeholder="Name or reason" autocomplete="off"></label>
    <button type="button" class="btn col-span-2 lg:col-span-1" @click="today">Today</button>
  </div>
  <p v-if="error" class="mt-6 text-rose" role="alert">{{ error }}</p>
  <div v-if="d" :class="loading && 'opacity-60'">
    <p class="num mt-5 text-sm text-soft" role="status">{{ d.total.toLocaleString() }} {{ d.total === 1 ? 'record' : 'records' }}</p>
    <p v-if="!d.rows.length" class="mt-3 text-soft">No records match your selection.</p>
    <section v-for="[day, rows] in days" :key="day" class="mt-4">
      <h2 class="h2">{{ fmtDate(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) }}</h2>
      <ul class="card mt-2 divide-y divide-line">
        <li v-for="r in rows" :key="r._id" class="px-4 py-3">
          <div class="flex flex-wrap items-baseline justify-between gap-x-3 text-sm"><p :class="['font-semibold', TONE[r.kind] || 'text-brand']">{{ KINDS[r.kind] || r.kind }}</p><p class="num text-soft">{{ fmtTime(r.createdAt) }}</p></div>
          <p class="num mt-0.5 wrap-anywhere">{{ r.text }}</p>
          <p v-if="r.reason" class="text-sm wrap-anywhere">Reason: {{ r.reason }}</p>
          <p class="flex flex-wrap items-center gap-x-3 text-sm text-soft"><span>{{ r.byName }}, {{ ROLE[r.byRole] }}</span><RouterLink v-if="r.link" :to="r.link" class="inline-block py-1 text-brand underline" :aria-label="`Open: ${r.text}`">Open</RouterLink></p>
        </li>
      </ul>
    </section>
    <nav v-if="d.pages > 1" class="mt-5 flex items-center justify-center gap-3" aria-label="Pages"><button class="btn" :disabled="page <= 1 || loading" @click="go(page - 1)">Newer</button><span class="num text-sm text-soft">{{ d.page }} of {{ d.pages }}</span><button class="btn" :disabled="page >= d.pages || loading" @click="go(page + 1)">Older</button></nav>
  </div>
</template>

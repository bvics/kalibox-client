<script setup>
import BIcon from '../../components/BIcon.vue'
import { computed, onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDate, todayKey, toCents, fromCents, FROM } from '../../lib/format'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import Modal from '../../components/Modal.vue'
const session = useSession(); const toast = useToast()
const range = ref({ from: session.isOwner ? `${todayKey().slice(0, 7)}-01` : todayKey(), to: todayKey() })
const d = ref(null); const f = ref(null); const error = ref(''); const busy = ref(false)
let seq = 0
async function load () {
  if (!range.value.from || !range.value.to) return
  const n = ++seq
  try { const { data } = await api.get('/expenses', { params: range.value }); if (n === seq) d.value = data } catch (e) { toast.error(errMsg(e)) }
}
onMounted(load)
const total = computed(() => d.value.rows.reduce((t, e) => t + e.amount, 0))
const byOwner = computed(() => d.value.rows.reduce((t, e) => (e.paidFrom === 'Owner' ? t + e.amount : t), 0))
const byCategory = computed(() => Object.entries(d.value.rows.reduce((o, e) => { o[e.category] = (o[e.category] || 0) + e.amount; return o }, {})).sort((a, b) => b[1] - a[1]))
const add = () => { error.value = ''; f.value = { date: todayKey(), category: '', description: '', amount: '', paidFrom: 'Kaha' } }
const edit = e => { error.value = ''; f.value = { ...e, amount: fromCents(e.amount) } }
async function save () {
  const amount = toCents(f.value.amount)
  if (!amount) { error.value = 'Ilagay ang tamang halaga.'; return }
  busy.value = true; error.value = ''
  try { await (f.value._id ? api.put(`/expenses/${f.value._id}`, { ...f.value, amount }) : api.post('/expenses', { ...f.value, amount })); f.value = null; toast.success('Na-save ang gastos.'); load() } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
async function remove (e) {
  if (!confirm(`Burahin ang "${e.description}" na ${peso(e.amount)}?`)) return
  try { await api.delete(`/expenses/${e._id}`); toast.success('Nabura.'); load() } catch (err) { toast.error(errMsg(err)) }
}
</script>
<template>
  <div class="flex flex-wrap items-center justify-between gap-3"><h1 class="h1"><BIcon name="receipt" class="mr-2 align-[-.15em]" />Gastos</h1><button class="btn btn-brand" @click="add">Magdagdag ng gastos</button></div>
  <div v-if="session.isOwner" class="mt-6 grid max-w-md grid-cols-2 gap-3"><label><span class="label">Mula</span><input v-model="range.from" type="date" class="input" @change="load"></label><label><span class="label">Hanggang</span><input v-model="range.to" type="date" class="input" :max="todayKey()" @change="load"></label></div>
  <p v-else class="mt-2 text-soft">Mga gastos ngayong araw.</p>
  <template v-if="d">
    <div :class="['mt-6 grid gap-4', session.isOwner && 'lg:grid-cols-2']">
      <section class="card p-5"><h2 class="text-soft">Kabuuang gastos</h2><p class="num font-display text-4xl font-bold">{{ peso(total) }}</p>
        <p v-if="byOwner" class="num mt-1 text-sm text-soft">Kasama ang {{ peso(byOwner) }} na binayaran ng may-ari mula sa sarili niyang pera.</p>
        <dl v-if="byCategory.length" class="num mt-3 grid grid-cols-[1fr_auto] gap-y-1 text-sm"><template v-for="[k, v] in byCategory" :key="k"><dt>{{ k }}</dt><dd class="text-right">{{ peso(v) }}</dd></template></dl></section>
      <section v-if="session.isOwner" class="card p-5"><h2 class="text-soft">Netong kita</h2><p :class="['num font-display text-4xl font-bold', d.revenue < total ? 'text-rose' : 'text-mint']">{{ d.revenue < total ? '−' : '' }}{{ peso(Math.abs(d.revenue - total)) }}</p>
        <dl class="num mt-3 grid grid-cols-[1fr_auto] gap-y-1 text-sm"><dt>Kita</dt><dd class="text-right">{{ peso(d.revenue) }}</dd><dt>Gastos, kasama ang sahod</dt><dd class="text-right">−{{ peso(total) }}</dd></dl></section>
    </div>
    <p v-if="!d.rows.length" class="mt-6 text-soft">Wala pang gastos. Itala rito ang mga bill, maintenance, at iba pang binayaran.</p>
    <ul v-else class="card mt-6 divide-y divide-line"><li v-for="e in d.rows" :key="e._id" class="flex items-center justify-between gap-3 px-4 py-3"><div class="min-w-0"><p class="font-semibold wrap-anywhere">{{ e.description }}</p><p class="text-sm text-soft">{{ fmtDate(e.date) }}, {{ e.category }}, {{ FROM[e.paidFrom] }}, {{ e.staffName }}</p></div>
      <div class="shrink-0 text-right"><p class="num font-semibold">{{ peso(e.amount) }}</p><p v-if="session.canEdit(e.date) && !e.payroll" class="flex gap-3 text-sm"><button class="cursor-pointer py-1 text-brand" @click="edit(e)">I-edit</button><button class="cursor-pointer py-1 text-rose" @click="remove(e)">Burahin</button></p><RouterLink v-else-if="session.isOwner" to="/attendance?tab=payroll" class="inline-block py-1 text-sm text-brand">Payroll</RouterLink></div></li></ul>
  </template>
  <Modal v-if="f" :title="f._id ? 'I-edit ang gastos' : 'Bagong gastos'" @close="f = null">
    <form class="grid gap-4" @submit.prevent="save">
      <label><span class="label">Para saan</span><input v-model="f.description" class="input" maxlength="120" placeholder="Hal. Bayad sa kuryente, Setyembre" required></label>
      <label><span class="label">Category</span><select v-model="f.category" class="input" required><option value="" disabled>Pumili</option><option v-for="c in d.categories" :key="c">{{ c }}</option></select></label>
      <label><span class="label">Halaga (₱)</span><input v-model="f.amount" class="input" inputmode="decimal" required></label>
      <label><span class="label">Galing sa</span><select v-model="f.paidFrom" class="input"><option v-for="(l, k) in FROM" :key="k" :value="k">{{ l }}</option></select></label>
      <p class="text-sm text-soft">{{ f.paidFrom === 'Kaha' ? 'Ibabawas ito sa dapat nasa kaha.' : f.paidFrom === 'Owner' ? 'Personal na pera ng may-ari ang ipinambayad. Hindi ito ibabawas sa kaha, pero kasama sa gastos ng gym.' : 'Hindi ito ibabawas sa kaha, pero kasama sa gastos ng gym.' }}</p>
      <label v-if="session.isOwner"><span class="label">Petsa</span><input v-model="f.date" type="date" class="input" :max="todayKey()" required></label>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy">I-save</button>
    </form>
  </Modal>
</template>

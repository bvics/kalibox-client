<script setup>
import { onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, toCents, fromCents } from '../../lib/format'
import { useToast } from '../../stores/toast'
import Modal from '../../components/Modal.vue'
const toast = useToast(); const list = ref(null); const f = ref(null); const error = ref(''); const busy = ref(false)
async function load () { try { list.value = (await api.get('/employees')).data } catch (e) { toast.error(errMsg(e)) } }
onMounted(load)
const open = e => { error.value = ''; f.value = e ? { ...e, dailyRate: fromCents(e.dailyRate) } : { name: '', position: '', contactNumber: '', dailyRate: '', isActive: true } }
async function run (fn, ok) { busy.value = true; error.value = ''; try { await fn(); f.value = null; toast.success(ok); load() } catch (e) { error.value = errMsg(e) } finally { busy.value = false } }
function save () {
  const dailyRate = toCents(f.value.dailyRate)
  if (dailyRate === null) { error.value = 'Ilagay ang tamang daily rate.'; return }
  const body = { ...f.value, dailyRate }
  run(() => (body._id ? api.put(`/employees/${body._id}`, body) : api.post('/employees', body)), 'Na-save ang empleyado.')
}
const remove = () => { if (confirm(`Burahin si ${f.value.name}?`)) run(() => api.delete(`/employees/${f.value._id}`), 'Nabura.') }
</script>
<template>
  <div class="mt-6 flex flex-wrap items-center justify-between gap-3"><p class="max-w-prose text-soft">Hindi kailangan ng login para maging empleyado. Admin lang ang nakakakita ng daily rate.</p><button class="btn btn-brand" @click="open()">Magdagdag ng empleyado</button></div>
  <p v-if="list && !list.length" class="mt-6 text-soft">Wala pang empleyado.</p>
  <ul v-if="list?.length" class="card mt-4 divide-y divide-line"><li v-for="e in list" :key="e._id" class="flex items-center justify-between gap-3 px-4 py-3"><div class="min-w-0"><p class="font-semibold wrap-anywhere">{{ e.name }} <span v-if="!e.isActive" class="text-sm text-rose">(deactivated)</span></p><p class="text-sm text-soft">{{ [e.position, e.contactNumber].filter(Boolean).join(', ') }}</p></div><div class="flex shrink-0 items-center gap-3"><span class="num text-right">{{ peso(e.dailyRate) }}<span class="block text-sm text-soft">kada araw</span></span><button class="btn btn-sm" @click="open(e)">I-edit</button></div></li></ul>
  <Modal v-if="f" :title="f._id ? 'I-edit ang empleyado' : 'Bagong empleyado'" @close="f = null">
    <form class="grid gap-4" @submit.prevent="save">
      <label><span class="label">Buong pangalan</span><input v-model="f.name" class="input" maxlength="80" required></label>
      <label><span class="label">Posisyon</span><input v-model="f.position" class="input" maxlength="40" placeholder="Hal. Coach, Front desk"></label>
      <label><span class="label">Daily rate (₱)</span><input v-model="f.dailyRate" class="input" inputmode="decimal" required></label>
      <label><span class="label">Contact number</span><input v-model="f.contactNumber" class="input" inputmode="tel" maxlength="30"></label>
      <label v-if="f._id" class="flex min-h-11 items-center gap-3"><input v-model="f.isActive" type="checkbox" class="size-5 accent-brand">Nagtatrabaho pa rito</label>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy">I-save</button>
      <button v-if="f._id" type="button" class="btn text-rose" :disabled="busy" @click="remove">Burahin</button>
    </form>
  </Modal>
</template>

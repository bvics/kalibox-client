<script setup>
import { onMounted, ref, watch } from 'vue'
import { api, errMsg, startView } from '../../lib/api'
import { ROLE } from '../../lib/format'
import { useToast } from '../../stores/toast'
import BIcon from '../../components/BIcon.vue'
import Modal from '../../components/Modal.vue'
import TempPassword from '../../components/TempPassword.vue'
const toast = useToast()
const d = ref(null); const q = ref(''); const error = ref(''); const busy = ref(false); const reset = ref(null); const temp = ref(null)
let seq = 0; let timer
async function load () {
  const n = ++seq
  try { const { data } = await api.get('/super/accounts', { params: { q: q.value } }); if (n === seq) { d.value = data; error.value = '' } } catch (e) { if (n === seq) error.value = errMsg(e) }
}
onMounted(load); watch(q, () => { clearTimeout(timer); timer = setTimeout(load, 300) })
async function view (u) {
  busy.value = true
  try { startView((await api.post(`/super/view/${u._id}`)).data.token) } catch (e) { toast.error(errMsg(e)); busy.value = false }
}
async function doReset () {
  busy.value = true
  try { temp.value = { name: reset.value.name, login: reset.value.login, password: (await api.post(`/super/admins/${reset.value._id}/reset-password`)).data.tempPassword }; reset.value = null } catch (e) { toast.error(errMsg(e)) } finally { busy.value = false }
}
</script>
<template>
  <h1 class="h1"><BIcon name="people" class="mr-2 align-[-.15em]" />Mga account</h1>
  <p class="mt-1 text-sm text-soft">Buksan ang app ayon sa nakikita ng account. View lang: walang mababago.</p>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <template v-if="d">
    <section v-for="[title, rows] in [['Admin at staff', d.staff], ['Members', d.members]]" :key="title" class="mt-6">
      <h2 class="h2">{{ title }}</h2>
      <template v-if="rows === d.members"><label class="mt-2 block max-w-md"><span class="label">Hanapin</span><input v-model="q" type="search" class="input" placeholder="Pangalan, mobile, o member number" autocomplete="off"></label><p v-if="d.memberCount > rows.length" class="mt-2 text-sm text-soft">Unang {{ rows.length }} sa {{ d.memberCount }}. Maghanap para sa iba.</p></template>
      <p v-if="!rows.length" class="mt-3 text-soft">{{ q ? 'Walang tumugma.' : 'Wala pang account.' }}</p>
      <ul v-else class="card mt-3 divide-y divide-line">
        <li v-for="u in rows" :key="u._id" class="flex flex-wrap items-center justify-between gap-3 p-4">
          <div class="min-w-0"><p class="font-semibold wrap-anywhere">{{ u.name }} <span class="ml-1 text-sm font-normal text-soft">{{ u.memberNo || ROLE[u.role] }}</span></p><p class="text-sm wrap-anywhere text-soft">{{ u.login }}<span v-if="!u.isActive" class="text-rose">, naka-deactivate</span></p></div>
          <div class="flex flex-wrap gap-2"><button v-if="u.role === 'Owner'" class="btn btn-sm" :disabled="busy" @click="reset = u">I-reset ang password</button><button class="btn btn-sm btn-brand" :disabled="busy || !u.isActive" :aria-label="`I-view bilang ${u.name}`" @click="view(u)">I-view</button></div>
        </li>
      </ul>
    </section>
  </template>
  <Modal v-if="reset" title="I-reset ang password ng admin" @close="reset = null">
    <p>Mapapalitan ang password ni {{ reset.name }} at mala-logout ang admin sa lahat ng device. Bibigyan ka ng temporary password na ibibigay sa admin.</p>
    <button class="btn btn-brand mt-5 w-full" :disabled="busy" @click="doReset">I-reset ang password</button>
  </Modal>
  <TempPassword v-if="temp" v-bind="temp" @close="temp = null" />
</template>

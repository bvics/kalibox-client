<script setup>
import { onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { ROLE, fmtStamp } from '../../lib/format'
import BIcon from '../../components/BIcon.vue'
const TEXT = { View: 'Nag-view bilang', ResetPassword: 'Ni-reset ang password ni', AdminCreate: 'Gumawa ng admin account:', AdminReset: 'Ni-reset ang password ng admin na si', AdminOff: 'Dineactivate ang admin na si', AdminOn: 'In-activate ang admin na si', ClearData: 'Nilinis ang data:' }
const rows = ref(null); const error = ref('')
onMounted(async () => { try { rows.value = (await api.get('/super/log')).data } catch (e) { error.value = errMsg(e) } })
</script>
<template>
  <h1 class="h1"><BIcon name="records" class="mr-2 align-[-.15em]" />Log</h1>
  <p class="mt-1 text-sm text-soft">Mga account na binuksan at password na ni-reset ng superadmin, at mga ginawa ng admin sa kapwa admin. Huling 100, hanggang 1 taon.</p>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <p v-if="rows && !rows.length" class="mt-6 text-soft">Wala pang laman.</p>
  <ul v-else-if="rows" class="card mt-5 divide-y divide-line"><li v-for="r in rows" :key="r._id" class="flex flex-wrap justify-between gap-x-4 p-4"><p class="min-w-0 wrap-anywhere">{{ TEXT[r.action] || r.action }} <strong>{{ r.name }}</strong> <span class="text-sm text-soft">{{ ROLE[r.role] }}</span><span v-if="r.action.startsWith('Admin')" class="block text-sm text-soft">Ginawa ni {{ r.byName }}</span></p><p class="num text-sm text-soft">{{ fmtStamp(r.createdAt) }}</p></li></ul>
</template>

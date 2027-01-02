<script setup>
// Mga login ng admin at staff: dagdag, reset ng password, deactivate
import { onMounted, ref } from 'vue'
import { api, errMsg } from '../lib/api'
import { ROLE } from '../lib/format'
import { useSession } from '../stores/session'
import { useToast } from '../stores/toast'
import PasswordInput from './PasswordInput.vue'
import TempPassword from './TempPassword.vue'
const emit = defineEmits(['count'])
const session = useSession(); const toast = useToast()
const staff = ref([]); const blank = () => ({ name: '', login: '', password: '', role: 'Staff' }); const n = ref(blank()); const temp = ref(null); const busy = ref(false)
const loadStaff = async () => { staff.value = (await api.get('/staff')).data; emit('count', staff.value.length) }
onMounted(() => loadStaff().catch(e => toast.error(errMsg(e))))
async function run (fn, ok) { busy.value = true; try { await fn(); if (ok) toast.success(ok) } catch (e) { toast.error(errMsg(e)) } finally { busy.value = false } }
const addStaff = () => { const ok = `New ${n.value.role === 'Owner' ? 'admin' : 'staff'} account added.`; return run(async () => { await api.post('/staff', n.value); n.value = blank(); await loadStaff() }, ok) }
const toggle = u => (u.role === 'Owner' && u.isActive && !confirm(`Deactivate admin ${u.name}? They will be logged out right away and can no longer log in.`)) || run(async () => { await api.patch(`/staff/${u._id}`, { isActive: !u.isActive }); await loadStaff() })
const reset = u => { if (confirm(`Reset the password of ${u.name}?`)) run(async () => { temp.value = { name: u.name, login: u.login, password: (await api.post(`/staff/${u._id}/reset-password`)).data.tempPassword } }) }
</script>
<template>
  <div>
    <ul class="mt-3 divide-y divide-line"><li v-for="u in staff" :key="u._id" class="flex flex-wrap items-center justify-between gap-2 py-3"><span>{{ u.name }} <span class="text-soft">{{ u.login }}, {{ ROLE[u.role] }}</span> <span v-if="!u.isActive" class="text-rose">(deactivated)</span></span><span v-if="u._id === session.user._id" class="text-sm text-soft">This is you. <RouterLink to="/password" class="inline-block py-1 text-brand underline">Change password</RouterLink></span><span v-else class="flex gap-2"><button class="btn btn-sm" @click="reset(u)">Reset password</button><button class="btn btn-sm" @click="toggle(u)">{{ u.isActive ? 'Deactivate' : 'Activate' }}</button></span></li></ul>
    <form class="mt-4 grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[8rem_1fr_1fr_1fr_auto]" @submit.prevent="addStaff"><label><span class="label">Account type</span><select v-model="n.role" class="input"><option value="Staff">Staff</option><option value="Owner">Admin</option></select></label><label><span class="label">Name</span><input v-model="n.name" class="input" autocomplete="off" required></label><label><span class="label">Username</span><input v-model="n.login" class="input" autocomplete="off" autocapitalize="none" required></label><PasswordInput v-model="n.password" label="Temporary password" autocomplete="new-password" minlength="8" /><button class="btn" :disabled="busy">Add</button></form>
    <p v-if="n.role === 'Owner'" class="mt-3 rounded-lg bg-sun p-3 text-sm text-ink" role="status">A new admin has the same access as you: they can see income, salaries, and all reports, and can reset your password or deactivate your account. Only give this to someone you fully trust.</p>
    <TempPassword v-if="temp" v-bind="temp" @close="temp = null" />
  </div>
</template>

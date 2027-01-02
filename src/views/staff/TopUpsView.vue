<script setup>
import BIcon from '../../components/BIcon.vue'
import { onMounted, ref, watch } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, fmtStamp } from '../../lib/format'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import { useAlerts } from '../../stores/alerts'
import ReasonModal from '../../components/ReasonModal.vue'
const session = useSession(); const toast = useToast(); const alerts = useAlerts()
const tab = ref('pending'); const list = ref(null); const busy = ref(''); const rejecting = ref(null)
async function load () { try { list.value = (await api.get('/wallet/requests', { params: { status: tab.value } })).data } catch (e) { toast.error(errMsg(e)) } }
onMounted(load)
watch(tab, () => { list.value = null; load() })
watch(() => alerts.data.pendingTopUps, load)
async function approve (r) {
  if (!confirm(`Have you seen ${peso(r.amount)} with ref ${r.reference} in the gym's ${r.method || 'GCash'}?`)) return
  busy.value = r._id
  try { await api.post(`/wallet/requests/${r._id}/approve`); toast.success(`${peso(r.amount)} added for ${r.member.name}.`) } catch (e) { toast.error(errMsg(e)) } finally { busy.value = ''; load(); alerts.refresh() }
}
</script>
<template>
  <div class="flex flex-wrap items-center justify-between gap-3"><h1 class="h1"><BIcon name="wallet" class="mr-2 align-[-.15em]" />Load requests</h1><button class="btn" @click="tab = tab === 'pending' ? 'done' : 'pending'">{{ tab === 'pending' ? session.isOwner ? 'Completed' : 'Completed today' : 'Pending' }}</button></div>
  <p class="mt-2 max-w-prose text-soft">Before approving, check in the gym's GCash or AUB app that the money was received and the reference number matches. For cash, add load from the member's profile.</p>
  <p v-if="list && !list.length" class="mt-6 text-soft">{{ tab === 'pending' ? 'No pending requests.' : 'None yet.' }}</p>
  <ul v-if="list?.length" class="card mt-6 divide-y divide-line">
    <li v-for="r in list" :key="r._id" class="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
      <div class="min-w-0"><p class="num font-display text-3xl leading-none font-bold">{{ peso(r.amount) }}</p><p class="mt-1 font-semibold">{{ r.member?.name }} <span class="font-normal text-soft">{{ r.member?.memberNo }}</span></p><p class="text-sm text-soft">{{ r.method || 'GCash' }} ref <span class="font-mono wrap-anywhere text-fg select-all">{{ r.reference }}</span>, {{ fmtStamp(r.createdAt) }}</p></div>
      <div v-if="r.status === 'Pending'" class="flex gap-2"><button class="btn" @click="rejecting = r">Reject</button><button class="btn btn-mint" :disabled="busy === r._id" @click="approve(r)">Approve</button></div>
      <p v-else :class="['text-sm', r.status === 'Approved' ? 'text-mint' : 'text-rose']">{{ r.status === 'Approved' ? 'Approved' : `Rejected: ${r.reason}` }}<span class="block text-soft">{{ r.reviewedByName }}</span></p>
    </li>
  </ul>
  <ReasonModal v-if="rejecting" title="Reject load request" note="The member will see the reason." :url="`/wallet/requests/${rejecting._id}/reject`" action="Reject" @close="rejecting = null" @done="rejecting = null; load(); alerts.refresh()" />
</template>

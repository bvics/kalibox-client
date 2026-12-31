<script setup>
import BIcon from '../../components/BIcon.vue'
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api, errMsg } from '../../lib/api'
import { fmtStamp } from '../../lib/format'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import { useAlerts } from '../../stores/alerts'
import MemberPhoto from '../../components/MemberPhoto.vue'
import ReasonModal from '../../components/ReasonModal.vue'
const router = useRouter(); const session = useSession(); const toast = useToast(); const alerts = useAlerts()
const tab = ref('pending'); const list = ref(null); const busy = ref(''); const rejecting = ref(null)
async function load () { try { list.value = (await api.get('/registrations', { params: { status: tab.value } })).data } catch (e) { toast.error(errMsg(e)) } }
onMounted(load)
watch(tab, () => { list.value = null; load() })
watch(() => alerts.data.pendingRegistrations, load)
async function approve (r) {
  if (!confirm(`I-approve si ${r.name} (${r.login})? Makakapag-login na siya bilang member.`)) return
  busy.value = r._id
  try {
    const { data } = await api.post(`/registrations/${r._id}/approve`)
    toast.success(`Member na si ${r.name} (${data.memberNo}).`)
    router.push(`/members/${data.memberId}`) // dito sisingilin ang membership
  } catch (e) { toast.error(errMsg(e)); load() } finally { busy.value = ''; alerts.refresh() }
}
</script>
<template>
  <RouterLink to="/members" class="text-sm text-soft hover:text-fg">Bumalik sa members</RouterLink>
  <div class="mt-2 flex flex-wrap items-center justify-between gap-3"><h1 class="h1"><BIcon name="people" class="mr-2 align-[-.15em]" />Mga nag-register</h1><button class="btn" @click="tab = tab === 'pending' ? 'done' : 'pending'">{{ tab === 'pending' ? session.isOwner ? 'Mga tinanggihan' : 'Mga tinanggihan ngayon' : 'Mga naghihintay' }}</button></div>
  <p class="mt-2 max-w-prose text-soft">{{ tab === 'pending' ? 'I-check muna kung kaharap mo ang taong nasa picture at kung kanya ang mobile number bago i-approve.' : 'Kusang nabubura pagkalipas ng 30 araw. Pwede silang mag-register ulit.' }}</p>
  <p v-if="list && !list.length" class="mt-6 text-soft">{{ tab === 'pending' ? 'Walang naghihintay na registration.' : 'Wala pa.' }}</p>
  <ul v-if="list?.length" class="card mt-6 divide-y divide-line">
    <li v-for="r in list" :key="r._id" class="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
      <MemberPhoto v-if="r.status === 'Pending'" :path="`/registrations/${r._id}/photo`" :v="r.photoAt ? Date.parse(r.photoAt) : 0" :name="r.name" class="size-24 rounded-xl" />
      <div class="min-w-0 flex-1 basis-40"><p class="font-semibold wrap-anywhere">{{ r.name }}</p><p class="text-sm text-soft"><span class="num text-fg select-all">{{ r.login }}</span>, {{ fmtStamp(r.createdAt) }}</p></div>
      <div v-if="r.status === 'Pending'" class="flex gap-2"><button class="btn" @click="rejecting = r">Tanggihan</button><button class="btn btn-mint" :disabled="busy === r._id" @click="approve(r)">I-approve</button></div>
      <p v-else class="text-sm wrap-anywhere text-rose">Tinanggihan: {{ r.reason }}<span class="block text-soft">{{ r.reviewedByName }}</span></p>
    </li>
  </ul>
  <ReasonModal v-if="rejecting" title="Tanggihan ang registration" note="Makikita niya ang dahilan kapag sinubukan niyang mag-login." :url="`/registrations/${rejecting._id}/reject`" action="Tanggihan" @close="rejecting = null" @done="rejecting = null; load(); alerts.refresh()" />
</template>

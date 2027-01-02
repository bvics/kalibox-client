<script setup>
import { computed, ref } from 'vue'
import { api, errMsg } from '../lib/api'
import { fmtDate, fmtTime } from '../lib/format'
import { useAlerts } from '../stores/alerts'
import { useToast } from '../stores/toast'
import BIcon from './BIcon.vue'
import MemberPhoto from './MemberPhoto.vue'
import StatusBadge from './StatusBadge.vue'
// Mga member na nag-scan gamit ang ibang cellphone: hindi pa naka-check in hangga't walang pasya
const emit = defineEmits(['in'])
const alerts = useAlerts(); const toast = useToast(); const busy = ref(false)
const rows = computed(() => alerts.data.devices || [])
async function decide (r, action) {
  if (busy.value) return
  busy.value = true
  try {
    const { data } = await api.post(`/checkins/device/${r._id}`, { action, at: r.at })
    if (alerts.popup?.type === 'Device') alerts.popup = null
    toast.success(action === 'reject' ? 'Rejected. The member was not checked in.' : action === 'move' ? 'Phone updated and member checked in.' : 'Checked in, this time only.')
    if (action !== 'reject') emit('in', data)
  } catch (e) { toast.error(errMsg(e)) } finally { await alerts.refresh(); busy.value = false }
}
</script>
<template>
  <section v-for="r in rows" :key="`${r._id}-${r.at}`" class="card mt-4 overflow-hidden border-2 !border-rose" :aria-label="`Different phone: ${r.name}`">
    <p class="flex items-center gap-2 bg-[#d61f4f] px-5 py-3 text-lg font-bold text-white"><BIcon name="warning" />Different phone. Not checked in yet.</p>
    <div class="flex flex-col gap-5 p-5 min-[480px]:flex-row min-[480px]:items-center">
      <MemberPhoto :path="`/members/${r._id}/photo`" :v="r.photo" :name="r.name" class="size-40 rounded-xl" />
      <div class="min-w-0">
        <p class="font-display text-2xl leading-tight font-bold break-words">{{ r.name }}</p>
        <p class="mt-1 text-sm text-soft">{{ r.memberNo }}, {{ fmtTime(new Date(r.at)) }} <StatusBadge class="ml-1" :status="r.membership.status" /></p>
        <p class="mt-3 text-sm">Using now: <strong>{{ r.label }}</strong></p>
        <p v-if="r.owner" class="text-sm text-rose">This phone belongs to <strong>{{ r.owner }}</strong></p>
        <p class="text-sm">Registered: <strong>{{ r.registered ? `${r.registered.label}, since ${fmtDate(r.registered.at)}` : 'none yet' }}</strong></p>
        <p v-if="r.checkedInAt" class="text-sm text-rose">Already checked in earlier, {{ fmtTime(r.checkedInAt) }}</p>
      </div>
    </div>
    <div class="border-t border-line p-5">
      <p class="font-semibold">Is this the person in the picture?</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="btn btn-mint" :disabled="busy" @click="decide(r, 'move')">Yes, switch to this phone</button>
        <button class="btn" :disabled="busy" @click="decide(r, 'once')">Yes, this time only</button>
        <button class="btn text-rose" :disabled="busy" @click="decide(r, 'reject')">No, reject</button>
      </div>
    </div>
  </section>
</template>

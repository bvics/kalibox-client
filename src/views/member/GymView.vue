<script setup>
import { onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { fmtStamp } from '../../lib/format'
import { useSession } from '../../stores/session'
import BIcon from '../../components/BIcon.vue'
import GymContact from '../../components/GymContact.vue'
import HoursTable from '../../components/HoursTable.vue'
import WaiverText from '../../components/WaiverText.vue'
const session = useSession(); const d = ref(null); const error = ref('')
async function load () { error.value = ''; try { d.value = (await api.get('/gym-info')).data } catch (e) { error.value = errMsg(e) } }
onMounted(load)
</script>
<template>
  <h1 class="h1"><BIcon name="clock" class="mr-2 align-[-.15em]" />Hours and rules</h1>
  <div v-if="error" class="mt-4" role="alert"><p class="text-rose">{{ error }}</p><button class="btn mt-3" @click="load">Try again</button></div>
  <div v-if="d" class="mt-5 grid items-start gap-4 lg:grid-cols-[22rem_1fr]">
    <section class="card p-5"><h2 class="h2">Gym hours</h2><HoursTable v-if="d.hours.length" class="mt-2" :info="d" /><template v-else><p class="mt-2 text-soft">The hours are not posted yet. Please ask the front desk.</p><p v-if="d.note" class="mt-3 text-sm whitespace-pre-line wrap-anywhere">{{ d.note }}</p></template></section>
    <section class="card p-5"><h2 class="h2">Gym rules</h2><WaiverText v-if="d.rules" class="mt-3" :text="d.rules" /><p v-else class="mt-2 text-soft">No rules posted yet.</p></section>
  </div>
  <p v-if="d?.at" class="mt-4 text-sm text-soft">Updated {{ fmtStamp(d.at) }}</p>
  <GymContact class="mt-4" :gym="session.settings" />
</template>

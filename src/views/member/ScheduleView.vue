<script setup>
import BIcon from '../../components/BIcon.vue'
import { computed, onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDay, fmtHour } from '../../lib/format'
import { useToast } from '../../stores/toast'
const toast = useToast(); const list = ref(null); const busy = ref('')
async function load () { try { list.value = (await api.get('/classes')).data } catch (e) { toast.error(errMsg(e)) } }
onMounted(load)
const days = computed(() => Object.entries((list.value || []).reduce((o, c) => { (o[c.date] ||= []).push(c); return o }, {})))
async function toggle (c) {
  busy.value = c._id
  try { await (c.mine ? api.delete(`/classes/${c._id}/signup`) : api.post(`/classes/${c._id}/signup`)); toast.success(c.mine ? 'Sign-up cancelled.' : `You have joined ${c.title}!`) } catch (e) { toast.error(errMsg(e)) } finally { await load(); busy.value = '' }
}
</script>
<template>
  <h1 class="h1"><BIcon name="calendar" class="mr-2 align-[-.15em]" />Night classes</h1>
  <p class="mt-2 text-soft">Pay at the front desk or with your wallet after the class.</p>
  <p v-if="list && !list.length" class="mt-6">No classes posted yet. Please check again tomorrow.</p>
  <section v-for="[date, items] in days" :key="date" class="mt-8"><h2 class="h2">{{ fmtDay(date) }}</h2>
    <ul class="mt-3 grid gap-3 md:grid-cols-2"><li v-for="c in items" :key="c._id" :class="['card flex items-center justify-between gap-4 p-4', c.mine && 'outline-2 outline-brand']">
      <div class="min-w-0"><p class="num text-sm text-soft">{{ fmtHour(c.startTime) }} to {{ fmtHour(c.endTime) }}</p><p class="text-lg leading-tight font-bold wrap-anywhere">{{ c.title }}</p><p class="num text-sm text-soft"><template v-if="c.coach">{{ c.coach }}, </template>{{ c.fee ? peso(c.fee) : 'Free' }}, {{ c.booked >= c.capacity ? 'full' : `${c.capacity - c.booked} ${c.capacity - c.booked === 1 ? 'slot' : 'slots'} left` }}</p></div>
      <span v-if="c.started || c.attended" class="shrink-0 text-sm text-soft">{{ c.attended ? 'You attended' : c.mine ? 'You have joined' : 'Already started' }}</span>
      <button v-else :class="['btn shrink-0', !c.mine && 'btn-brand']" :disabled="busy === c._id || (!c.mine && c.booked >= c.capacity)" @click="toggle(c)">{{ c.mine ? 'Cancel sign-up' : c.booked >= c.capacity ? 'Full' : 'Join' }}</button>
    </li></ul>
  </section>
</template>

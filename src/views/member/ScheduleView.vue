<script setup>
import BIcon from '../../components/BIcon.vue'
import { computed, ref, watch } from 'vue'
import { api, errMsg } from '../../lib/api'
import { fmtDate, fmtHour, peso, shiftDay, todayKey, weekOf } from '../../lib/format'
import { useToast } from '../../stores/toast'
import WeekNav from '../../components/WeekNav.vue'
import WeekTable from '../../components/WeekTable.vue'
const toast = useToast(); const list = ref(null); const busy = ref('')
const today = todayKey(); const now = weekOf(today); const week = ref(now)
let seq = 0
async function load () {
  const n = ++seq
  try { const { data } = await api.get('/classes', { params: { from: week.value, to: shiftDay(week.value, 6) } }); if (n === seq) list.value = data } catch (e) { toast.error(errMsg(e)) }
}
watch(week, load, { immediate: true })
const items = computed(() => (list.value || []).map(c => ({ ...c, col: c.date, full: c.booked >= c.capacity })))
const coming = computed(() => items.value.some(c => c.date >= today))
const cols = computed(() => [0, 1, 2, 3, 4, 5, 6].map(n => shiftDay(week.value, n)).filter((d, n) => n < 6 || items.value.some(c => c.date === d)).map(d => ({ key: d, label: fmtDate(d, { weekday: 'long' }), sub: d === today ? 'Today' : fmtDate(d, { month: 'short', day: 'numeric' }), on: d === today })))
const state = c => (c.attended ? 'You attended' : c.mine ? 'You have joined' : c.date < today ? 'Done' : 'Already started')
async function toggle (c) {
  busy.value = c._id
  try { await (c.mine ? api.delete(`/classes/${c._id}/signup`) : api.post(`/classes/${c._id}/signup`)); toast.success(c.mine ? 'Sign-up cancelled.' : `You have joined ${c.title}!`) } catch (e) { toast.error(errMsg(e)) } finally { await load(); busy.value = '' }
}
</script>
<template>
  <h1 class="h1"><BIcon name="calendar" class="mr-2 align-[-.15em]" />Weekly schedule</h1>
  <p class="mt-2 text-soft">Press Join to reserve a slot. If the class has a fee, pay at the front desk or with your wallet after the class.</p>
  <WeekNav v-model="week" :min="now" :max="shiftDay(now, 7)" />
  <p v-if="list && !coming" class="mt-6">{{ week === now ? 'No more classes this week. Check next week.' : 'No classes posted yet. Please check again later.' }}</p>
  <WeekTable v-if="items.length" class="mt-4" :cols="cols" :items="items" :list-from="today">
    <template #item="{ item: c, table }"><div :class="[table ? 'flex flex-1 flex-col items-center justify-between gap-2 rounded-lg bg-raised px-1 py-2 text-center' : 'flex items-center justify-between gap-4 p-4', c.mine && 'outline-2 -outline-offset-2 outline-brand']">
      <div class="min-w-0"><p v-if="!table" class="num text-sm text-soft">{{ fmtHour(c.startTime) }} to {{ fmtHour(c.endTime) }}</p><p :class="['font-bold wrap-anywhere', !table && 'text-lg leading-tight']">{{ c.title }}</p><p v-if="c.coach" :class="['text-soft wrap-anywhere', table ? 'text-xs' : 'text-sm']">{{ c.coach }}</p><p :class="['num text-soft', table ? 'text-xs' : 'text-sm']">{{ c.fee ? peso(c.fee) : 'Free' }}<template v-if="!c.started">, {{ c.full ? 'full' : `${c.capacity - c.booked} ${c.capacity - c.booked === 1 ? 'slot' : 'slots'} left` }}</template></p></div>
      <span v-if="c.started || c.attended" :class="['shrink-0 text-soft', table ? 'text-xs' : 'text-sm']">{{ state(c) }}</span>
      <button v-else :class="['btn shrink-0', table && 'btn-sm', !c.mine && 'btn-brand']" :disabled="busy === c._id || (!c.mine && c.full)" :aria-label="c.mine ? 'Cancel sign-up' : undefined" @click="toggle(c)">{{ c.mine ? (table ? 'Cancel' : 'Cancel sign-up') : c.full ? 'Full' : 'Join' }}</button>
    </div></template>
  </WeekTable>
</template>

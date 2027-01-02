<script setup>
import { computed, onMounted, ref } from 'vue'
import { api, errMsg } from '../lib/api'
import { fmtStamp, WEEKDAYS } from '../lib/format'
import { useSession } from '../stores/session'
import { useToast } from '../stores/toast'
const session = useSession(); const toast = useToast()
const d = ref(null); const f = ref(null); const busy = ref(false); const error = ref('')
const form = x => ({ days: WEEKDAYS.map(w => { const h = x.hours.find(y => y.day === w.day); return { day: w.day, name: w.name, on: !!h, open: h?.open || '06:00', close: h?.close || '21:00' } }), note: x.note, rules: x.rules })
const set = x => { d.value = x; f.value = form(x) }
async function load () { error.value = ''; try { set((await api.get('/gym-info')).data) } catch (e) { error.value = errMsg(e) } }
onMounted(load)
const changed = computed(() => JSON.stringify(f.value) !== JSON.stringify(form(d.value)))
function copy () { const { on, open, close } = f.value.days[0]; for (const x of f.value.days) Object.assign(x, { on, open, close }) }
async function save () {
  busy.value = true; error.value = ''
  const hours = f.value.days.filter(x => x.on).map(({ day, open, close }) => ({ day, open, close }))
  try { set((await api.put('/gym-info', { version: d.value.version, hours, note: f.value.note, rules: f.value.rules })).data); toast.success('Hours and rules saved.') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <section class="card p-5" aria-label="Hours and rules">
    <h2 class="h2">Hours and rules</h2>
    <p class="mt-1 text-sm text-soft">Members see this in the app, under Hours and rules.</p>
    <form v-if="f" class="mt-4 grid gap-4" @submit.prevent="save">
      <div class="grid gap-2">
        <div v-for="x in f.days" :key="x.day" class="grid min-h-11 items-center gap-2 min-[340px]:grid-cols-2 sm:grid-cols-[9rem_9rem_9rem]">
          <label class="col-span-full flex min-h-9 cursor-pointer items-center gap-3 sm:col-span-1"><input v-model="x.on" type="checkbox" class="size-5 shrink-0 accent-brand" :aria-label="`Open on ${x.name}`">{{ x.name }}</label>
          <template v-if="x.on"><input v-model="x.open" type="time" class="input" required :aria-label="`${x.name} opening time`"><input v-model="x.close" type="time" class="input" required :aria-label="`${x.name} closing time`"></template>
          <span v-else class="col-span-full text-sm text-soft sm:col-span-2">Closed</span>
        </div>
      </div>
      <button type="button" class="btn btn-sm justify-self-start" @click="copy">Copy Monday to all days</button>
      <label><span class="label">Note about the hours (optional)</span><textarea v-model="f.note" class="input" rows="2" maxlength="300" placeholder="Closed on holidays"></textarea></label>
      <label><span class="label">Gym rules (start a line with "- " to make a list)</span><textarea v-model="f.rules" class="input" rows="10" maxlength="10000"></textarea></label>
      <p v-if="d.at" class="text-sm text-soft">Last changed by {{ d.byName }}, {{ fmtStamp(d.at) }}</p>
      <button class="btn btn-brand justify-self-start" :disabled="busy || !changed || !!session.viewer">Save hours and rules</button>
    </form>
    <p v-if="error" class="mt-3 text-sm text-rose" role="alert">{{ error }}</p>
  </section>
</template>

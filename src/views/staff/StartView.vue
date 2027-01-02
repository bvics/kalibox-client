<script setup>
/*
| Initial setup ng admin, isang hakbang bawat pahina. Nasa server ang natapos na, kaya pwedeng
| ituloy sa ibang araw o device. Kapag tapos na, nawawala sa menu at Dashboard; mabubuksan pa rin sa Guide.
*/
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, errMsg } from '../../lib/api'
import { useSettingsForm } from '../../lib/settingsForm'
import { STEPS } from '../../lib/setup'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import AccountFields from '../../components/AccountFields.vue'
import BIcon from '../../components/BIcon.vue'
import DeskQr from '../../components/DeskQr.vue'
import GymFields from '../../components/GymFields.vue'
import PriceFields from '../../components/PriceFields.vue'
import PushCard from '../../components/PushCard.vue'
import StaffAccounts from '../../components/StaffAccounts.vue'
import WeeklyEditor from '../../components/WeeklyEditor.vue'
import EmployeesTab from './EmployeesTab.vue'
import PrinterView from './PrinterView.vue'
const session = useSession(); const toast = useToast(); const route = useRoute(); const router = useRouter()
const { f, save, reset } = useSettingsForm()
const busy = ref(false); const error = ref(''); const count = ref(null); const qr = ref(false); const head = ref(null)
const setup = computed(() => session.settings.setup)
const isDone = key => setup.value.steps.includes(key)
const left = computed(() => STEPS.filter(s => !isDone(s.key)))
// Kapag walang hakbang sa address: ang unang hindi pa tapos
const at = computed(() => { const i = STEPS.findIndex(s => s.key === route.query.step); return i >= 0 ? i : route.query.step === 'finish' || !left.value.length ? STEPS.length : STEPS.indexOf(left.value[0]) })
const step = computed(() => STEPS[at.value])
const isForm = computed(() => ['gym', 'prices', 'payments'].includes(step.value?.key))
const empty = computed(() => {
  const v = f.value
  return { payments: !(v.gcashQr || v.gcashNumber || v.aubQr || v.aubNumber), employees: count.value === 0, schedule: count.value === 0, accounts: count.value === 1 }[step.value?.key]
})
const go = i => router.push({ path: '/start', query: { step: STEPS[i]?.key || 'finish' } })
watch(at, async () => { error.value = ''; count.value = null; reset(); await nextTick(); head.value?.focus({ preventScroll: true }) })
async function run (fn) { busy.value = true; error.value = ''; try { await fn() } catch (e) { error.value = errMsg(e) } finally { busy.value = false } }
const mark = async body => { session.settings = (await api.post('/settings/setup', body)).data }
const next = () => run(async () => { const i = at.value; if (isForm.value) await save(); await mark({ step: STEPS[i].key }); await go(i + 1) })
const finish = () => run(async () => { await mark({ done: true }); toast.success('Initial setup complete.'); router.push('/dashboard') })
const registerUrl = `${location.origin}/register`
</script>
<template>
  <div class="flex flex-wrap items-center justify-between gap-3"><h1 class="h1"><BIcon name="list" class="mr-2 align-[-.15em]" />Initial setup</h1><RouterLink :to="setup.done ? '/guide' : '/dashboard'" class="btn btn-sm">{{ setup.done ? 'Close' : 'Continue later' }}</RouterLink></div>
  <p class="mt-1 max-w-prose text-sm text-soft">{{ setup.done ? 'Already complete. You can go through the steps again anytime.' : 'Do these once before the gym starts using the app. Your progress is saved after each step.' }}</p>
  <div class="mt-4 flex items-center gap-3"><progress class="setup-bar h-2 min-w-0 flex-1" :value="STEPS.length - left.length" :max="STEPS.length" aria-label="Setup progress" /><span class="num shrink-0 text-sm text-soft">{{ STEPS.length - left.length }} of {{ STEPS.length }} done</span></div>

  <div class="mt-5 gap-6 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
    <nav class="hidden lg:block" aria-label="Setup steps"><ol class="grid gap-1">
      <li v-for="(s, i) in STEPS" :key="s.key"><RouterLink :to="{ path: '/start', query: { step: s.key } }" :aria-current="i === at ? 'step' : null" :class="['flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm', i === at ? 'bg-panel font-semibold shadow-sm' : 'hover:bg-raised']"><BIcon v-if="isDone(s.key)" name="check" class="text-mint" /><span v-else class="num w-[1.15em] shrink-0 text-center text-soft">{{ i + 1 }}</span>{{ s.title }}<span v-if="isDone(s.key)" class="sr-only">, done</span></RouterLink></li>
      <li><RouterLink :to="{ path: '/start', query: { step: 'finish' } }" :aria-current="!step ? 'step' : null" :class="['flex min-h-10 items-center rounded-lg px-3 pl-10 text-sm', !step ? 'bg-panel font-semibold shadow-sm' : 'hover:bg-raised']">Finish</RouterLink></li>
    </ol></nav>

    <section v-if="step" :key="step.key" class="min-w-0">
      <p class="num text-sm text-soft">Step {{ at + 1 }} of {{ STEPS.length }}</p>
      <h2 ref="head" tabindex="-1" class="h2 !text-2xl outline-none">{{ step.title }}</h2>
      <p class="mt-1 max-w-prose text-soft">{{ step.text }}</p>

      <form v-if="isForm" id="setup-form" class="card mt-4 grid gap-4 p-5" @submit.prevent="next">
        <GymFields v-if="step.key === 'gym'" v-model="f" />
        <PriceFields v-else-if="step.key === 'prices'" v-model="f" />
        <template v-else><AccountFields v-model="f" via="GCash" /><AccountFields v-model="f" via="AUB" /></template>
      </form>
      <EmployeesTab v-else-if="step.key === 'employees'" @count="count = $event" />
      <WeeklyEditor v-else-if="step.key === 'schedule'" @count="count = $event" />
      <div v-else-if="step.key === 'accounts'" class="card mt-4 p-5"><StaffAccounts @count="count = $event" /></div>
      <div v-else-if="step.key === 'qr'" class="card mt-4 p-5">
        <ol class="grid list-decimal gap-2 pl-5"><li>Open the QR and press <strong>Print</strong>.</li><li>Post it at the front desk.</li><li>Scan it with a member's app to test it.</li></ol>
        <p class="mt-3 text-sm text-soft">It stays the same every day. To print it again, go to Check-in and press Front desk QR.</p>
        <button class="btn btn-brand mt-4" @click="qr = true"><BIcon name="qr" />Open front desk QR</button>
      </div>
      <div v-else-if="step.key === 'device'" class="mt-4 grid gap-6"><PushCard /><div><h3 class="h2">Receipt printer</h3><PrinterView embed /></div></div>
      <div v-else class="card mt-4 p-5">
        <ol class="grid list-decimal gap-2 pl-5"><li>In <strong>Members</strong>, press <strong>Add member</strong>.</li><li>Enter the name and mobile number. Check <strong>Student</strong> if they have a school ID.</li><li>Enter the date their annual membership ends in <strong>Current expiration</strong>, and their <strong>Monthly plan until</strong> date if they have one.</li><li>Give them the temporary password.</li></ol>
        <p class="mt-3 text-sm text-soft">No payment is recorded for these. Members can also register on their own at <span class="font-semibold wrap-anywhere text-fg select-all">{{ registerUrl }}</span>, then staff approves them.</p>
        <RouterLink to="/members" class="btn mt-4"><BIcon name="people" />Open Members</RouterLink>
        <p class="mt-3 text-sm text-soft">Come back here through <strong>Initial setup</strong> in the menu, then press Done when everyone is added.</p>
      </div>

      <p v-if="error" class="mt-4 text-sm text-rose" role="alert">{{ error }}</p>
      <div class="mt-5 flex flex-wrap gap-2">
        <button :type="isForm ? 'submit' : 'button'" :form="isForm ? 'setup-form' : null" class="btn btn-brand" :disabled="busy" @click="isForm || next()">{{ empty ? 'We do not need this' : isForm ? 'Save and continue' : 'Done, continue' }}</button>
        <button v-if="!isDone(step.key)" type="button" class="btn" :disabled="busy" @click="go(at + 1)">Skip for now</button>
        <button v-if="at" type="button" class="btn" :disabled="busy" @click="go(at - 1)">Back</button>
      </div>
    </section>

    <section v-else class="min-w-0">
      <h2 ref="head" tabindex="-1" class="h2 !text-2xl outline-none">{{ left.length ? 'Almost done' : 'Everything is ready' }}</h2>
      <p class="mt-1 max-w-prose text-soft">{{ left.length ? 'These steps were skipped. Finish them to complete the setup.' : 'You can change any of these later in Settings, Classes, and Attendance and payroll.' }}</p>
      <ul v-if="left.length" class="card mt-4 max-w-lg divide-y divide-line overflow-hidden"><li v-for="s in left" :key="s.key"><RouterLink :to="{ path: '/start', query: { step: s.key } }" class="flex min-h-12 items-center justify-between gap-3 px-4 py-2 hover:bg-raised"><span class="font-semibold">{{ s.title }}</span><span class="shrink-0 text-sm text-brand">Open</span></RouterLink></li></ul>
      <div v-else class="card mt-4 max-w-lg p-5"><h3 class="font-semibold">Every day, in this order</h3><ol class="mt-2 grid list-decimal gap-2 pl-5"><li>Enter the opening cash in <strong>Cash drawer</strong>.</li><li>Check people in and accept payments in <strong>Check-in</strong>.</li><li>Mark who attended each class.</li><li>Save the attendance, then count and close the drawer.</li></ol>
        <p class="mt-3 text-sm text-soft">The steps for each page are in <RouterLink to="/guide" class="text-brand underline">Guide</RouterLink>. You can also open this setup again from there.</p></div>
      <p v-if="error" class="mt-4 text-sm text-rose" role="alert">{{ error }}</p>
      <div class="mt-5 flex flex-wrap gap-2"><button v-if="!left.length && !setup.done" class="btn btn-brand" :disabled="busy" @click="finish">Finish setup</button><button class="btn" @click="go(STEPS.length - 1)">Back</button></div>
    </section>
  </div>
  <DeskQr v-if="qr" @close="qr = false" />
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, signed, fmtDate, fmtHour, variance } from '../../lib/format'
import { setupPending, stepsLeft } from '../../lib/setup'
import { useSession } from '../../stores/session'
import BIcon from '../../components/BIcon.vue'
import DayBars from '../../components/DayBars.vue'
const session = useSession()
const d = ref(null); const error = ref('')
async function load () { try { d.value = (await api.get('/dashboard')).data; error.value = '' } catch (e) { error.value = errMsg(e) } }
const again = () => { if (!document.hidden) load() }
let timer
onMounted(() => { load(); timer = setInterval(again, 60000); document.addEventListener('visibilitychange', again) })
onBeforeUnmount(() => { clearInterval(timer); document.removeEventListener('visibilitychange', again) })

const kilo = c => (c >= 100000 ? `${Number((c / 100000).toFixed(1))}k` : String(c / 100))
const cashNote = computed(() => { const c = d.value.cash; return c.status === 'None' ? 'Cash drawer is not open yet' : c.status === 'Open' ? 'Cash drawer is open' : `Closed: ${variance(c.variance)[0].toLowerCase()}` })
const tiles = computed(() => {
  const x = d.value
  return [
    ...(x.money ? [['Income today', peso(x.money.today.revenue), `Expenses today: ${peso(x.money.today.expenses)}`, '/reports']] : []),
    ['Expected in drawer', peso(x.cash.expected), cashNote.value, '/cash'],
    ['Gym visits today', x.visits.today, `${x.visits.walkIns} ${x.visits.walkIns === 1 ? 'walk-in' : 'walk-ins'}`, '/desk'],
    ['Active members', x.members.active, `${x.members.joined} new ${x.money ? 'this month' : 'today'}`, '/members'],
    ...(x.money ? [] : [['Classes today', x.classes.length, `${x.classes.reduce((t, c) => t + c.booked, 0)} signed up`, '/classes']])
  ]
})
const todo = computed(() => {
  const { pending: p, cash, unclosed = [] } = d.value
  return [
    setupPending(session.settings) && ['list', 'Finish the initial setup', stepsLeft(session.settings), '/start'],
    cash.status === 'None' && ['cash', 'Enter today\'s opening cash', '', '/cash'],
    ...unclosed.map(u => ['cash', `Cash drawer was not closed on ${fmtDate(u)}`, '', `/cash?date=${u}`]),
    p.registrations && ['people', 'New registrations to approve', p.registrations, '/members/registrations'],
    p.topUps && ['wallet', 'Loads to confirm', p.topUps, '/topups'],
    p.rates.count && ['receipt', `Unpaid daily rates today, ${peso(p.rates.total)}`, p.rates.count, '/desk'],
    p.fees.count && ['calendar', `Unpaid classes, ${peso(p.fees.total)}`, p.fees.count, '/alerts'],
    p.unmarked && ['badge', 'Employees with no attendance today', p.unmarked, '/attendance']
  ].filter(Boolean)
})
const months = computed(() => {
  const m = d.value.money
  return [['Income', m.month.revenue, m.previous.revenue], ['Expenses', m.month.expenses, m.previous.expenses], ['Net', m.month.net, m.previous.net]]
})
const left = n => (n ? `${n} ${n === 1 ? 'day' : 'days'} left` : 'Last day')
</script>
<template>
  <h1 class="h1"><BIcon name="home" class="mr-2 align-[-.15em]" />Dashboard</h1>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <template v-if="d">
    <div class="mt-4 grid grid-cols-1 gap-3 min-[340px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
      <RouterLink v-for="[label, value, note, to] in tiles" :key="label" :to="to" class="card min-w-0 p-4 transition hover:shadow-md"><span class="block text-sm text-soft">{{ label }}</span><span class="mt-1 block text-xl font-bold wrap-anywhere sm:text-2xl">{{ value }}</span><span class="mt-1 block text-xs text-soft">{{ note }}</span></RouterLink>
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <section class="card min-w-0 p-5"><h2 class="h2">Needs attention</h2>
        <p v-if="!todo.length" class="mt-3 flex items-center gap-2 text-mint"><BIcon name="check" />Nothing, all good.</p>
        <ul v-else class="mt-2 divide-y divide-line"><li v-for="[icon, text, count, to] in todo" :key="text"><RouterLink :to="to" class="flex min-h-11 items-center gap-3 py-2 text-sm hover:underline"><BIcon :name="icon" class="text-soft" /><span class="min-w-0 flex-1">{{ text }}</span><span v-if="count" class="num rounded-full bg-sun px-2 text-xs font-bold text-ink">{{ count }}</span></RouterLink></li></ul>
      </section>
      <section v-if="d.money" class="card min-w-0 p-5"><h2 class="h2">This month</h2>
        <table class="num table mt-2"><thead><tr><th class="!px-0"><span class="sr-only">Type</span></th><th class="!pr-0 !pl-2 text-right">{{ fmtDate(d.date, { month: 'short' }) }} 1–{{ Number(d.date.slice(8)) }}</th><th class="!pr-0 !pl-2 text-right">{{ fmtDate(d.money.previous.from, { month: 'short' }) }} 1–{{ Number(d.money.previous.to.slice(8)) }}</th></tr></thead>
          <tbody><tr v-for="[label, a, b] in months" :key="label" :class="label === 'Net' && 'font-bold'"><td class="!px-0 !py-2">{{ label }}</td><td :class="['!py-2 !pr-0 !pl-2 text-right', label === 'Net' && (a < 0 ? 'text-rose' : 'text-mint')]">{{ signed(a) }}</td><td class="!py-2 !pr-0 !pl-2 text-right font-normal text-soft">{{ signed(b) }}</td></tr></tbody></table>
        <RouterLink to="/reports?tab=mtd" class="mt-2 inline-block py-1 text-sm text-brand hover:underline">Full monthly report</RouterLink>
      </section>
      <DayBars v-if="d.money" title="Income per day" unit="Income" :days="d.money.days" :format="peso" :tick="kilo" />
      <DayBars v-if="d.visits.days" title="Gym visits per day" unit="Count" :days="d.visits.days" />
      <section class="card min-w-0 p-5"><h2 class="h2">Members</h2>
        <dl class="num mt-2 grid grid-cols-[1fr_auto] gap-y-1.5 text-sm"><dt>Active</dt><dd class="text-right font-semibold">{{ d.members.active }}</dd><dt>Expired</dt><dd class="text-right font-semibold">{{ d.members.expired }}</dd><dt>No annual membership</dt><dd class="text-right font-semibold">{{ d.members.none }}</dd></dl>
        <h3 class="mt-4 text-sm font-semibold">Expiring soon: {{ d.members.expiring }}</h3>
        <ul class="mt-1 divide-y divide-line text-sm"><li v-for="m in d.expiring" :key="m._id"><RouterLink :to="`/members/${m._id}`" class="flex min-h-10 items-center justify-between gap-3 py-1.5 hover:underline"><span class="min-w-0 wrap-anywhere">{{ m.name }}</span><span class="shrink-0 text-sun">{{ left(m.daysLeft) }}</span></RouterLink></li></ul>
      </section>
      <section class="card min-w-0 p-5"><h2 class="h2">Classes today</h2>
        <p v-if="!d.classes.length" class="mt-3 text-soft">No classes today.</p>
        <ul v-else class="mt-2 divide-y divide-line text-sm"><li v-for="c in d.classes" :key="c._id"><RouterLink :to="`/classes/${c._id}`" class="flex min-h-11 items-center justify-between gap-3 py-2 hover:underline"><span class="min-w-0 wrap-anywhere">{{ c.title }}<span class="block text-soft">{{ fmtHour(c.startTime) }}<template v-if="c.coach">, {{ c.coach }}</template></span></span><span class="num shrink-0 font-semibold">{{ c.booked }}/{{ c.capacity }}</span></RouterLink></li></ul>
      </section>
    </div>
  </template>
</template>

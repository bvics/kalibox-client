<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, signed, fmtDate, fmtHour, variance } from '../../lib/format'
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
const cashNote = computed(() => { const c = d.value.cash; return c.status === 'None' ? 'Hindi pa bukas ang kaha' : c.status === 'Open' ? 'Bukas ang kaha' : `Sarado na: ${variance(c.variance)[0].toLowerCase()}` })
const tiles = computed(() => {
  const x = d.value
  return [
    ...(x.money ? [['Kita ngayon', peso(x.money.today.revenue), `Gastos ngayon: ${peso(x.money.today.expenses)}`, '/reports']] : []),
    ['Dapat nasa kaha', peso(x.cash.expected), cashNote.value, '/cash'],
    ['Nag-gym ngayon', x.visits.today, `${x.visits.walkIns} walk-in`, '/desk'],
    ['Active na member', x.members.active, `${x.members.joined} bagong sali ${x.money ? 'ngayong buwan' : 'ngayon'}`, '/members'],
    ...(x.money ? [] : [['Classes ngayon', x.classes.length, `${x.classes.reduce((t, c) => t + c.booked, 0)} naka-sign up`, '/classes']])
  ]
})
const todo = computed(() => {
  const { pending: p, cash, unclosed = [] } = d.value
  return [
    cash.status === 'None' && ['cash', 'Ilagay ang opening cash ngayong araw', '', '/cash'],
    ...unclosed.map(u => ['cash', `Hindi naisara ang kaha noong ${fmtDate(u)}`, '', `/cash?date=${u}`]),
    p.registrations && ['people', 'Bagong nag-register na ia-approve', p.registrations, '/members/registrations'],
    p.topUps && ['wallet', 'GCash load na iko-confirm', p.topUps, '/topups'],
    p.rates.count && ['receipt', `Hindi pa bayad na daily rate ngayon, ${peso(p.rates.total)}`, p.rates.count, '/desk'],
    p.fees.count && ['calendar', `Hindi pa bayad na class, ${peso(p.fees.total)}`, p.fees.count, '/alerts'],
    p.unmarked && ['badge', 'Empleyadong walang attendance ngayon', p.unmarked, '/attendance']
  ].filter(Boolean)
})
const months = computed(() => {
  const m = d.value.money
  return [['Kita', m.month.revenue, m.previous.revenue], ['Gastos', m.month.expenses, m.previous.expenses], ['Neto', m.month.net, m.previous.net]]
})
const left = n => (n ? `${n} araw na lang` : 'Huling araw na')
</script>
<template>
  <h1 class="h1"><BIcon name="home" class="mr-2 align-[-.15em]" />Dashboard</h1>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <template v-if="d">
    <div class="mt-4 grid grid-cols-1 gap-3 min-[340px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
      <RouterLink v-for="[label, value, note, to] in tiles" :key="label" :to="to" class="card min-w-0 p-4 transition hover:shadow-md"><span class="block text-sm text-soft">{{ label }}</span><span class="mt-1 block text-xl font-bold wrap-anywhere sm:text-2xl">{{ value }}</span><span class="mt-1 block text-xs text-soft">{{ note }}</span></RouterLink>
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <section class="card min-w-0 p-5"><h2 class="h2">Kailangang asikasuhin</h2>
        <p v-if="!todo.length" class="mt-3 flex items-center gap-2 text-mint"><BIcon name="check" />Wala, ayos ang lahat.</p>
        <ul v-else class="mt-2 divide-y divide-line"><li v-for="[icon, text, count, to] in todo" :key="text"><RouterLink :to="to" class="flex min-h-11 items-center gap-3 py-2 text-sm hover:underline"><BIcon :name="icon" class="text-soft" /><span class="min-w-0 flex-1">{{ text }}</span><span v-if="count" class="num rounded-full bg-sun px-2 text-xs font-bold text-ink">{{ count }}</span></RouterLink></li></ul>
      </section>
      <section v-if="d.money" class="card min-w-0 p-5"><h2 class="h2">Ngayong buwan</h2>
        <table class="num table mt-2"><thead><tr><th class="!px-0"><span class="sr-only">Uri</span></th><th class="!pr-0 !pl-2 text-right">{{ fmtDate(d.date, { month: 'short' }) }} 1–{{ Number(d.date.slice(8)) }}</th><th class="!pr-0 !pl-2 text-right">{{ fmtDate(d.money.previous.from, { month: 'short' }) }} 1–{{ Number(d.money.previous.to.slice(8)) }}</th></tr></thead>
          <tbody><tr v-for="[label, a, b] in months" :key="label" :class="label === 'Neto' && 'font-bold'"><td class="!px-0 !py-2">{{ label }}</td><td :class="['!py-2 !pr-0 !pl-2 text-right', label === 'Neto' && (a < 0 ? 'text-rose' : 'text-mint')]">{{ signed(a) }}</td><td class="!py-2 !pr-0 !pl-2 text-right font-normal text-soft">{{ signed(b) }}</td></tr></tbody></table>
        <RouterLink to="/reports?tab=mtd" class="mt-2 inline-block py-1 text-sm text-brand hover:underline">Buong report ng buwan</RouterLink>
      </section>
      <DayBars v-if="d.money" title="Kita kada araw" unit="Kita" :days="d.money.days" :format="peso" :tick="kilo" />
      <DayBars v-if="d.visits.days" title="Nag-gym kada araw" unit="Bilang" :days="d.visits.days" />
      <section class="card min-w-0 p-5"><h2 class="h2">Mga member</h2>
        <dl class="num mt-2 grid grid-cols-[1fr_auto] gap-y-1.5 text-sm"><dt>Active</dt><dd class="text-right font-semibold">{{ d.members.active }}</dd><dt>Expired na</dt><dd class="text-right font-semibold">{{ d.members.expired }}</dd><dt>Walang annual membership</dt><dd class="text-right font-semibold">{{ d.members.none }}</dd></dl>
        <h3 class="mt-4 text-sm font-semibold">Malapit nang mag-expire: {{ d.members.expiring }}</h3>
        <ul class="mt-1 divide-y divide-line text-sm"><li v-for="m in d.expiring" :key="m._id"><RouterLink :to="`/members/${m._id}`" class="flex min-h-10 items-center justify-between gap-3 py-1.5 hover:underline"><span class="min-w-0 wrap-anywhere">{{ m.name }}</span><span class="shrink-0 text-sun">{{ left(m.daysLeft) }}</span></RouterLink></li></ul>
      </section>
      <section class="card min-w-0 p-5"><h2 class="h2">Classes ngayon</h2>
        <p v-if="!d.classes.length" class="mt-3 text-soft">Walang class ngayong araw.</p>
        <ul v-else class="mt-2 divide-y divide-line text-sm"><li v-for="c in d.classes" :key="c._id"><RouterLink :to="`/classes/${c._id}`" class="flex min-h-11 items-center justify-between gap-3 py-2 hover:underline"><span class="min-w-0 wrap-anywhere">{{ c.title }}<span class="block text-soft">{{ fmtHour(c.startTime) }}<template v-if="c.coach">, {{ c.coach }}</template></span></span><span class="num shrink-0 font-semibold">{{ c.booked }}/{{ c.capacity }}</span></RouterLink></li></ul>
      </section>
    </div>
  </template>
</template>

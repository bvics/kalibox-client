<script setup>
import BIcon from '../../components/BIcon.vue'
import { onMounted, ref, watch } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDate, fmtTime, todayKey, TYPE, FROM, variance, payMethod } from '../../lib/format'
import { cashLines, contactLine, exportExcel, exportPdf } from '../../lib/report'
import PaymentActions from '../../components/PaymentActions.vue'
import PaymentNotes from '../../components/PaymentNotes.vue'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
const session = useSession(); const toast = useToast()
const date = ref(todayKey()); const r = ref(null); const busy = ref(false)
let seq = 0
// Hindi nagpapadala ng petsa ang staff: laging ngayong araw, kahit naiwang bukas ang page
async function load () { if (!date.value) return; const n = ++seq; try { const { data } = await api.get('/reports/eod', { params: session.isOwner ? { date: date.value } : {} }); if (n === seq) { r.value = data; if (!session.isOwner) date.value = data.date } } catch (e) { toast.error(errMsg(e)) } }
onMounted(load); watch(date, load)
async function out (fn) { busy.value = true; try { await fn(r.value, session.settings) } catch (e) { console.error(e); toast.error('Could not create the file. Please try again.') } finally { busy.value = false } }
const print = () => window.print()
</script>
<template>
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div><h1 class="h1"><BIcon name="chart" class="mr-2 align-[-.15em]" />End-of-Day report</h1><p v-if="!session.isOwner" class="no-print mt-1 text-sm text-soft">Today, {{ fmtDate(date) }}</p><p class="mt-2 hidden print:block">{{ session.settings.gymName }}, {{ fmtDate(date) }}<br>{{ contactLine(session.settings) }}</p></div>
    <div class="no-print flex flex-wrap gap-2"><input v-if="session.isOwner" v-model="date" type="date" class="input !w-auto" aria-label="Report date" :max="todayKey()"><button class="btn" :disabled="!r || busy" @click="out(exportExcel)">Excel</button><button class="btn" :disabled="!r || busy" @click="out(exportPdf)">PDF</button><button class="btn" :disabled="!r" @click="print">Print</button></div>
  </div>
  <template v-if="r">
    <p class="mt-8 text-soft">Total income</p>
    <p class="num font-display text-4xl leading-none font-bold text-mint sm:text-5xl">{{ peso(r.totalRevenue) }}</p>
    <div class="card mt-6 overflow-x-auto" tabindex="0" role="region" aria-label="Report table"><table class="table num"><thead><tr><th>Income</th><th class="!text-right">Cash</th><th class="!text-right">GCash</th><th class="!text-right">AUB</th><th class="!text-right">Wallet</th><th class="!text-right">Total</th></tr></thead><tbody><tr v-for="x in r.revenue" :key="x.type"><td class="min-w-40">{{ TYPE[x.type] }} <span class="text-soft">({{ x.count }})</span></td><td class="text-right">{{ peso(x.Cash) }}</td><td class="text-right">{{ peso(x.GCash) }}</td><td class="text-right">{{ peso(x.AUB) }}</td><td class="text-right">{{ peso(x.Wallet) }}</td><td class="text-right font-semibold">{{ peso(x.total) }}</td></tr></tbody></table></div>
    <div class="mt-6 grid gap-6 lg:grid-cols-2">
      <section class="card p-5"><h2 class="h2">Money received</h2>
        <dl class="num mt-3 grid grid-cols-[1fr_auto] gap-y-2"><dt>Cash payments</dt><dd class="text-right font-semibold">{{ peso(r.cash.sales) }}</dd><dt>Cash load</dt><dd class="text-right font-semibold">{{ peso(r.cash.loads) }}</dd><dt>Received in GCash</dt><dd class="text-right font-semibold">{{ peso(r.gcashReceived) }}</dd><dt>Received in AUB</dt><dd class="text-right font-semibold">{{ peso(r.aubReceived) }}</dd><dt class="text-soft">Wallet load included ({{ r.topUps.count }})</dt><dd class="text-right text-soft">{{ peso(r.topUps.total) }}</dd><dt v-if="r.discounts.count" class="text-soft">Discounts given ({{ r.discounts.count }})</dt><dd v-if="r.discounts.count" class="text-right text-soft">{{ peso(r.discounts.total) }}</dd><dt v-if="r.voided.count" class="text-soft">Voided ({{ r.voided.count }})</dt><dd v-if="r.voided.count" class="text-right text-soft">{{ peso(r.voided.total) }}</dd></dl>
        <p class="mt-3 text-sm text-soft">Wallet load is not income yet. It becomes income when the member uses it. Current balance of all wallets: {{ peso(r.walletHeld) }}.</p>
      </section>
      <section class="card p-5"><h2 class="h2">Attendance</h2>
        <dl class="num mt-3 grid grid-cols-[1fr_auto] gap-y-2"><dt>Total gym visits</dt><dd class="text-right font-semibold">{{ r.attendance.total }}</dd><dt class="text-soft">Active members</dt><dd class="text-right">{{ r.attendance.active }}</dd><dt class="text-soft">Expired or no membership</dt><dd class="text-right">{{ r.attendance.nonActive }}</dd><dt class="text-soft">Walk-in</dt><dd class="text-right">{{ r.attendance.walkIn }}</dd><dt class="text-soft">On a monthly plan</dt><dd class="text-right">{{ r.attendance.monthly }}</dd><dt>Joined classes</dt><dd class="text-right font-semibold">{{ r.attendance.classAttended }}</dd><template v-for="c in r.attendance.classes" :key="c.title + c.startTime"><dt class="text-soft">{{ c.title }}</dt><dd class="text-right">{{ c.attended }} of {{ c.signedUp }}</dd></template></dl>
      </section>
    </div>
    <div class="mt-6 grid gap-6 lg:grid-cols-2">
      <section class="card p-5"><h2 class="h2">Cash count</h2>
        <dl class="num mt-3 grid grid-cols-[1fr_auto] gap-y-2"><template v-for="[k, v] in cashLines(r)" :key="k"><dt>{{ k }}</dt><dd class="text-right">{{ peso(v) }}</dd></template><dt class="font-semibold">Expected in drawer</dt><dd class="text-right font-semibold">{{ peso(r.cash.expected) }}</dd>
          <template v-if="r.cash.closing"><dt class="font-semibold">Actual count</dt><dd class="text-right font-semibold">{{ peso(r.cash.closing.counted) }}</dd><dt class="font-semibold">Result</dt><dd :class="['text-right font-semibold', variance(r.cash.closing.counted - r.cash.expected)[1]]">{{ variance(r.cash.closing.counted - r.cash.expected)[0] }}</dd></template></dl>
        <p v-if="r.cash.closing?.remarks" class="mt-3 text-sm">Explanation: {{ r.cash.closing.remarks }}</p>
        <p v-if="r.cash.closing" class="mt-3 text-sm text-soft">Closed by {{ r.cash.closing.byName }}, {{ fmtTime(r.cash.closing.at) }}</p>
        <p v-else class="mt-3 text-sm text-sun">{{ r.cash.status === 'None' ? 'The cash drawer was not opened on this day.' : 'The cash drawer is not closed yet.' }}</p>
      </section>
      <section class="card p-5"><h2 class="h2">Expenses: <span class="num">{{ peso(r.expenses.total) }}</span></h2>
        <p v-if="!r.expenses.rows.length" class="mt-3 text-soft">No expenses on this day.</p>
        <ul v-else class="mt-2 divide-y divide-line text-sm"><li v-for="e in r.expenses.rows" :key="e._id" class="flex justify-between gap-3 py-2"><span class="min-w-0 wrap-anywhere">{{ e.description }}<span class="block text-soft">{{ e.category }}, {{ FROM[e.paidFrom] }}</span></span><span class="num shrink-0 font-semibold">{{ peso(e.amount) }}</span></li></ul>
      </section>
    </div>
    <section v-if="r.unpaid.length" class="mt-6 rounded-xl border border-rose bg-panel p-5"><h2 class="h2">Unpaid</h2><ul class="num mt-2"><li v-for="(u, i) in r.unpaid" :key="i" class="flex justify-between gap-3 py-1"><span>{{ u.name }}, {{ u.what }}</span><span>{{ peso(u.amount) }}</span></li></ul></section>
    <section v-if="r.voids.length" class="mt-8"><h2 class="h2">Voided</h2><ul class="card mt-3 divide-y divide-line text-sm"><li v-for="v in r.voids" :key="v._id" class="flex justify-between gap-3 px-4 py-3"><span class="min-w-0 wrap-anywhere">{{ v.name }}, {{ v.description }}<span class="block text-soft">{{ payMethod(v) }}, voided by {{ v.byName }}</span></span><span class="num shrink-0 font-semibold">{{ peso(v.amount) }}</span></li></ul></section>
    <section v-if="r.payments.length" class="mt-8"><h2 class="h2">All payments</h2><div class="card mt-3 overflow-x-auto" tabindex="0" role="region" aria-label="Report table"><table class="table num"><thead><tr><th>Time</th><th>Name</th><th>Details</th><th>Payment</th><th class="!text-right">Amount</th></tr></thead><tbody><tr v-for="p in r.payments" :key="p._id"><td class="whitespace-nowrap text-soft">{{ fmtTime(p.at) }}</td><td>{{ p.name }}<PaymentActions v-if="session.canEdit(r.date)" :p="p" class="no-print !flex" @done="load" /></td><td class="min-w-44">{{ p.description }}<PaymentNotes :p="p" /></td><td>{{ payMethod(p) }}</td><td class="text-right">{{ peso(p.amount) }}</td></tr></tbody></table></div></section>
  </template>
</template>

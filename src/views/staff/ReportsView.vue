<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSession } from '../../stores/session'
import EodReport from './EodReport.vue'
import PeriodReport from './PeriodReport.vue'
const session = useSession(); const route = useRoute(); const router = useRouter()
const TABS = [['eod', 'End of Day'], ['mtd', 'Month to Date'], ['ytd', 'Year to Date']]
// Admin lang ang may MTD at YTD: may neto at sahod ang mga ito
const tab = computed(() => (session.isOwner && TABS.some(t => t[0] === route.query.tab) ? route.query.tab : 'eod'))
</script>
<template>
  <div v-if="session.isOwner" class="no-print mb-5 flex flex-wrap gap-2"><button v-for="[k, l] in TABS" :key="k" :class="['btn', tab === k && 'btn-brand']" :aria-pressed="tab === k" @click="router.replace({ query: k === 'eod' ? {} : { tab: k } })">{{ l }}</button></div>
  <EodReport v-if="tab === 'eod'" />
  <PeriodReport v-else :key="tab" :yearly="tab === 'ytd'" />
</template>

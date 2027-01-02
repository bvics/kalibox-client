<script setup>
// Lahat ng presyo at commission sa Settings. Ang setup ay RateFields (tatlong presyo lang).
const f = defineModel({ type: Object, required: true })
const ROWS = [
  ['Daily', ['memberDayRate', 'Member daily rate'], ['regularDayRate', 'Regular daily rate']],
  ['Student daily', ['studentMemberDayRate', 'Student daily rate, member'], ['studentDayRate', 'Student daily rate, non-member']],
  ['Monthly', ['memberMonthlyRate', 'Monthly rate, member'], ['monthlyRate', 'Monthly rate, non-member']],
  ['Student monthly', ['studentMemberMonthlyRate', 'Student monthly rate, member'], ['studentMonthlyRate', 'Student monthly rate, non-member']]
]
const PAY = [['commissionMonthly', 'Monthly client (₱)'], ['commissionStudent', 'Student (₱)'], ['commissionRegular', 'Regular client (₱)']]
</script>
<template>
  <div class="grid grid-cols-2 items-end gap-x-3 sm:max-w-md">
    <label><span class="label">Annual membership, first year (₱)</span><input v-model="f.membershipFee" class="input" inputmode="decimal" required></label>
    <label><span class="label">Membership renewal (₱)</span><input v-model="f.renewalRate" class="input" inputmode="decimal" required></label>
  </div>
  <div class="grid grid-cols-2 items-center gap-x-3 gap-y-2 sm:grid-cols-[9rem_1fr_1fr]">
    <span class="hidden sm:block" /><span class="label !mb-0">Member (₱)</span><span class="label !mb-0">Non-member (₱)</span>
    <template v-for="[name, ...cols] in ROWS" :key="name"><span class="col-span-2 mt-2 font-semibold sm:col-span-1 sm:mt-0">{{ name }}</span><input v-for="[k, l] in cols" :key="k" v-model="f[k]" class="input" inputmode="decimal" :aria-label="`${l} (₱)`" required></template>
  </div>
  <p class="text-sm text-soft">Member means the annual membership is active. A monthly plan covers daily visits and all classes for 1 month.</p>
  <h2 class="h2 mt-4">Coach commission</h2>
  <p class="text-sm text-soft">Fixed amount for each client who attends, for every class. A student on a monthly plan counts as a monthly client.</p>
  <div class="grid gap-4 sm:grid-cols-3"><label v-for="[k, l] in PAY" :key="k"><span class="label">{{ l }}</span><input v-model="f[k]" class="input" inputmode="decimal" required></label></div>
  <h2 class="h2 mt-4">Reminders and discounts</h2>
  <div class="grid gap-4 sm:grid-cols-2">
    <label><span class="label">Reminder before expiration (days)</span><input v-model="f.expiringDays" type="number" min="1" max="90" class="input" required></label>
    <label><span class="label">Maximum staff discount (%)</span><input v-model="f.staffDiscountMax" type="number" min="0" max="100" class="input" aria-describedby="disc-help" required></label>
  </div>
  <p id="disc-help" class="text-sm text-soft">If 0, only admins can give discounts. Admins have no limit.</p>
  <p class="text-sm text-soft">New prices only apply to future check-ins.</p>
</template>

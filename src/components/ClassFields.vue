<script setup>
// Mga field na pareho sa isang class at sa weekly schedule
defineProps({ f: { type: Object, required: true }, titles: { type: Array, default: () => [] } })
</script>
<template>
  <label class="col-span-2"><span class="label">Class</span><input v-model="f.title" class="input" list="kinds" maxlength="60" placeholder="E.g. Hybrid, Advanced" required></label><datalist id="kinds"><option v-for="t in titles" :key="t" :value="t" /></datalist>
  <label class="col-span-2"><span class="label">Coach (optional)</span><input v-model="f.coach" class="input" maxlength="60"></label>
  <slot />
  <label><span class="label">Start</span><input v-model="f.startTime" type="time" class="input" required></label>
  <label><span class="label">End</span><input v-model="f.endTime" type="time" class="input" required></label>
  <label><span class="label">Regular fee (₱)</span><input v-model="f.regularFee" class="input" inputmode="decimal" required></label>
  <label><span class="label">Member fee (₱)</span><input v-model="f.memberFee" class="input" inputmode="decimal" required></label>
  <p class="col-span-2 -mt-2 text-sm text-soft">Enter 0 if the class is free.</p>
  <label class="col-span-2"><span class="label">Number of slots</span><input v-model="f.capacity" type="number" min="1" max="500" class="input" required></label>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useSession } from '../stores/session'
import { loadGuide } from '../lib/guide'
import BIcon from '../components/BIcon.vue'
import GuideText from '../components/GuideText.vue'
const session = useSession(); const route = useRoute()
const groups = ref(null); const failed = ref(false); const q = ref(''); const zoom = ref(-1)
async function load () { failed.value = false; try { groups.value = await loadGuide(session.user.role) } catch { failed.value = true } }
onMounted(load)
watch(() => route.params.topic, () => { zoom.value = -1 })
const all = computed(() => (groups.value || []).flatMap(g => g.topics))
const at = computed(() => all.value.findIndex(t => t.id === route.params.topic))
const topic = computed(() => all.value[at.value])
// Lahat ng salitang tina-type ay dapat nasa paksa
const found = computed(() => {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean)
  return (groups.value || []).map(g => ({ ...g, topics: g.topics.filter(t => words.every(w => t.text.toLowerCase().includes(w))) })).filter(g => g.topics.length)
})
</script>
<template>
  <template v-if="topic">
    <RouterLink to="/guide" class="no-print inline-flex min-h-10 items-center gap-2 text-sm text-soft hover:text-fg"><BIcon name="back" />Lahat ng gabay</RouterLink>
    <article class="mt-2 max-w-3xl">
      <h1 class="h1">{{ topic.title }}</h1>
      <template v-for="(b, i) in topic.blocks" :key="topic.id + i">
        <figure v-if="b.type === 'img'" class="mt-4">
          <img v-if="b.phone" :src="b.src" :alt="b.caption" :width="b.w" :height="b.h" loading="lazy" class="h-auto w-56 rounded-xl border border-line">
          <button v-else type="button" class="block w-full cursor-zoom-in overflow-x-auto rounded-xl border border-line" :aria-label="`${zoom === i ? 'Paliitin' : 'Palakihin'} ang picture: ${b.caption}`" :aria-pressed="zoom === i" @click="zoom = zoom === i ? -1 : i"><img :src="b.src" alt="" :width="b.w" :height="b.h" loading="lazy" :class="['h-auto', zoom === i ? 'w-[1180px] max-w-none cursor-zoom-out' : 'w-full']"></button>
          <figcaption class="mt-1 text-sm text-soft">{{ b.caption }}<template v-if="!b.phone">. Pindutin para {{ zoom === i ? 'lumiit' : 'lumaki' }}.</template></figcaption>
        </figure>
        <component :is="b.type" v-else-if="b.type !== 'p'" :class="['mt-3 grid gap-2 pl-6', b.type === 'ol' ? 'list-decimal' : 'list-disc']"><li v-for="(parts, n) in b.items" :key="n" class="pl-1"><GuideText :parts="parts" /></li></component>
        <p v-else class="mt-3"><GuideText :parts="b.items[0]" /></p>
      </template>
    </article>
    <nav class="no-print mt-8 grid max-w-3xl gap-2 border-t border-line pt-4 sm:grid-cols-2" aria-label="Ibang paksa">
      <RouterLink v-if="all[at - 1]" :to="`/guide/${all[at - 1].id}`" class="btn justify-start text-left">Nauna: {{ all[at - 1].title }}</RouterLink>
      <RouterLink v-if="all[at + 1]" :to="`/guide/${all[at + 1].id}`" class="btn justify-start text-left sm:col-start-2">Susunod: {{ all[at + 1].title }}</RouterLink>
    </nav>
  </template>
  <template v-else>
    <h1 class="h1"><BIcon name="help" class="mr-2 align-[-.15em]" />Gabay</h1>
    <p class="mt-1 text-sm text-soft">Paano gamitin ang app. Pumili ng paksa o maghanap.</p>
    <div v-if="failed" class="mt-6" role="alert"><p>Hindi nabuksan ang gabay. I-check ang internet.</p><button class="btn mt-3" @click="load">Subukan ulit</button></div>
    <template v-if="groups">
      <label class="mt-4 block max-w-xl"><span class="sr-only">Maghanap sa gabay</span><input v-model="q" type="search" class="input" placeholder="Hal. discount, void, load"></label>
      <p v-if="!found.length" class="mt-6 text-soft" role="status">Walang tumugma. Subukan ang ibang salita.</p>
      <section v-for="g in found" :key="g.title" class="mt-6">
        <h2 v-if="g.title" class="h2 mb-3">{{ g.title }}</h2>
        <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3"><li v-for="t in g.topics" :key="t.id"><RouterLink :to="`/guide/${t.id}`" class="card flex h-full min-h-12 items-center px-4 py-3 font-semibold hover:bg-raised">{{ t.title }}</RouterLink></li></ul>
      </section>
    </template>
  </template>
</template>

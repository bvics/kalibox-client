<script setup>
// Text lang ang laman: "- " sa simula ng linya = listahan. Walang HTML na pinapatakbo.
import { computed } from 'vue'
const props = defineProps({ text: { type: String, required: true } })
const blocks = computed(() => {
  const out = []
  for (const l of props.text.split('\n')) {
    const li = l.match(/^\s*[-•] (.+)/); const last = out.at(-1)
    if (!l.trim()) out.push(null)
    else if (last && !!last.list === !!li) last.lines.push(li ? li[1] : l)
    else out.push({ list: !!li, lines: [li ? li[1] : l] })
  }
  return out.filter(Boolean)
})
</script>
<template>
  <div class="grid gap-3 text-sm leading-relaxed wrap-anywhere"><template v-for="(b, i) in blocks" :key="i"><ul v-if="b.list" class="grid list-disc gap-1 pl-5"><li v-for="(l, k) in b.lines" :key="k">{{ l }}</li></ul><p v-else class="whitespace-pre-line">{{ b.lines.join('\n') }}</p></template></div>
</template>

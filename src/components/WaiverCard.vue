<script setup>
import { computed, onMounted, ref } from 'vue'
import { api, errMsg } from '../lib/api'
import { fmtStamp } from '../lib/format'
import { useSession } from '../stores/session'
import { useToast } from '../stores/toast'
import Modal from './Modal.vue'
import WaiverText from './WaiverText.vue'
const session = useSession(); const toast = useToast()
const w = ref(null); const text = ref(''); const again = ref(false); const busy = ref(false); const error = ref(''); const preview = ref(false)
const set = d => { w.value = d; text.value = d.text; again.value = false }
async function load () { error.value = ''; try { set((await api.get('/settings/waiver')).data) } catch (e) { error.value = errMsg(e) } }
onMounted(load)
const changed = computed(() => text.value.trim() !== w.value.text || again.value)
async function save () {
  if (again.value && !confirm('All members will have to agree again the next time they open the app. Continue?')) return
  busy.value = true; error.value = ''
  try { set((await api.put('/settings/waiver', { text: text.value, again: again.value, version: w.value.version })).data); toast.success('Waiver saved.') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <section class="card p-5" aria-label="Membership waiver">
    <h2 class="h2">Membership waiver</h2>
    <p class="mt-1 text-sm text-soft">Members must agree to this when they log in, before they can use the app. Each member is asked only once.</p>
    <form v-if="w" class="mt-4 grid gap-4" @submit.prevent="save">
      <label><span class="label">Waiver (start a line with "- " to make a list)</span><textarea v-model="text" class="input" rows="14" maxlength="10000" required></textarea></label>
      <label class="flex cursor-pointer items-start gap-3 text-sm"><input v-model="again" type="checkbox" class="mt-0.5 size-5 shrink-0 accent-brand"><span>Ask all members to agree again<span class="block text-soft">Use this for important changes. If not checked, only members who have not agreed yet will see the new waiver.</span></span></label>
      <p v-if="w.at" class="text-sm text-soft">Last changed by {{ w.byName }}, {{ fmtStamp(w.at) }}</p>
      <div class="flex flex-wrap gap-2"><button class="btn btn-brand" :disabled="busy || !changed || !!session.viewer">Save waiver</button><button type="button" class="btn" @click="preview = true">Preview</button></div>
    </form>
    <p v-if="error" class="mt-3 text-sm text-rose" role="alert">{{ error }}</p>
    <Modal v-if="preview" title="Membership waiver" @close="preview = false"><WaiverText :text="text" /></Modal>
  </section>
</template>

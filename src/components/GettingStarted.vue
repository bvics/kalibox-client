<script setup>
// Maikling paalala sa bagong member. Kapag isinara, hindi na babalik sa device na ito.
import { ref } from 'vue'
import { canInstall, install } from '../lib/install'
import { useSession } from '../stores/session'
import BIcon from './BIcon.vue'
const session = useSession()
const KEY = `kalibox_started_${session.user._id}`
const open = ref(localStorage.getItem(KEY) !== '1')
function close () { open.value = false; if (!session.viewer) localStorage.setItem(KEY, '1') }
</script>
<template>
  <section v-if="open" class="card mb-4 p-4" aria-label="Getting started">
    <h2 class="h2">Getting started</h2>
    <ol class="mt-3 grid list-decimal gap-3 pl-5">
      <li v-if="canInstall"><strong>Install the app</strong> so you do not have to look for the link again.<button type="button" class="btn btn-sm mt-2 flex" @click="install"><BIcon name="download" />Install app</button></li>
      <li><strong>Scan to check in</strong> when you arrive at the gym. Allow the camera if your phone asks.</li>
      <li><strong>Use only this phone</strong> to check in. If you change phones, staff will approve the new one at the front desk.</li>
    </ol>
    <div class="mt-4 flex flex-wrap gap-2"><button type="button" class="btn btn-brand" @click="close">Got it</button><RouterLink to="/guide" class="btn">Read the guide</RouterLink></div>
  </section>
</template>

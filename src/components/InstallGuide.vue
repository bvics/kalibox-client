<script setup>
import { installMode, installPrompt, installOpen, install } from '../lib/install'
import { isIOS } from '../lib/receipt'
import { useSession } from '../stores/session'
import { useToast } from '../stores/toast'
import BIcon from './BIcon.vue'
import Modal from './Modal.vue'
const session = useSession(); const toast = useToast()
const url = location.origin
async function copy () { try { await navigator.clipboard.writeText(url); toast.success('Link copied.') } catch { toast.error('Could not copy. Press and hold the link instead.') } }
</script>
<template>
  <Modal title="Install the app" @close="installOpen = false">
    <div v-if="installPrompt"><p>Ready to install. It opens like a regular app, with no need to find the link again.</p><button type="button" class="btn btn-brand mt-4 w-full" @click="install"><BIcon name="download" />Install now</button></div>
    <template v-else-if="installMode === 'inapp'">
      <p>You opened this inside another app, where it cannot be installed. Open it in {{ isIOS ? 'Safari' : 'Chrome' }} first:</p>
      <ol class="mt-3 grid list-decimal gap-2 pl-5"><li>Press the three dots at the top or bottom of the screen.</li><li>Choose <strong>Open in {{ isIOS ? 'Safari' : 'Chrome' }}</strong> or <strong>Open in browser</strong>.</li><li>Press <strong>Install app</strong> there.</li></ol>
      <p class="mt-4 text-sm text-soft">Or copy this link and paste it in {{ isIOS ? 'Safari' : 'Chrome' }}:</p><p class="mt-1 font-semibold wrap-anywhere select-all">{{ url }}</p>
      <button type="button" class="btn mt-3 w-full" @click="copy">Copy link</button>
    </template>
    <template v-else-if="installMode === 'ios'">
      <ol class="grid list-decimal gap-3 pl-5"><li>Press <BIcon name="share" class="mx-0.5 align-[-.15em]" /><strong>Share</strong>. If you cannot see it, press the three dots first.</li><li>Scroll down and press <strong>Add to Home Screen</strong>.</li><li>Press <strong>Add</strong>.</li><li>Open KALIBOX from your Home Screen and log in there.</li></ol>
      <p v-if="!session.isStaff && !session.isSuper" class="mt-4 rounded-lg bg-sun p-3 text-sm text-ink"><strong>Best done before you register or check in for the first time.</strong> iPhone treats the installed app as a separate device. If this browser is already registered to your account, staff will need to approve the app once at the front desk.</p>
    </template>
    <ol v-else-if="installMode === 'mac'" class="grid list-decimal gap-3 pl-5"><li>In the Safari menu bar, press <strong>File</strong>.</li><li>Choose <strong>Add to Dock</strong>, then press <strong>Add</strong>.</li></ol>
    <template v-else>
      <ol class="grid list-decimal gap-3 pl-5"><li>Press the three dots at the top of the browser.</li><li>Press <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li><li>Press <strong>Install</strong>.</li></ol>
      <p class="mt-4 text-sm text-soft">Not there? Open this page in Chrome. If it is already installed, open KALIBOX from your Home Screen.</p>
    </template>
  </Modal>
</template>

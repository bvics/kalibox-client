<script setup>
import { ref } from 'vue'
import { errMsg } from '../../lib/api'
import { useSettingsForm } from '../../lib/settingsForm'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import AccountFields from '../../components/AccountFields.vue'
import BackupCard from '../../components/BackupCard.vue'
import BIcon from '../../components/BIcon.vue'
import GymInfoCard from '../../components/GymInfoCard.vue'
import GymFields from '../../components/GymFields.vue'
import PriceFields from '../../components/PriceFields.vue'
import PushCard from '../../components/PushCard.vue'
import StaffAccounts from '../../components/StaffAccounts.vue'
import WaiverCard from '../../components/WaiverCard.vue'
const session = useSession(); const toast = useToast(); const busy = ref(false)
const { f, save: send } = useSettingsForm()
async function save () { busy.value = true; try { await send(); toast.success('Settings saved.') } catch (e) { toast.error(errMsg(e)) } finally { busy.value = false } }
</script>
<template>
  <h1 class="h1"><BIcon name="gear" class="mr-2 align-[-.15em]" />Settings</h1>
  <PushCard class="mt-6" />
  <template v-if="session.isOwner">
    <form class="card mt-6 grid gap-4 p-5" @submit.prevent="save">
      <h2 class="h2">Gym and prices</h2>
      <GymFields v-model="f" />
      <PriceFields v-model="f" />
      <AccountFields v-model="f" via="GCash" />
      <AccountFields v-model="f" via="AUB" />
      <p class="text-sm text-soft">GCash and AUB details are shown to members when they load their wallet, and at the front desk for payments.</p>
      <button class="btn btn-brand justify-self-start" :disabled="busy">Save</button>
    </form>
    <section class="card mt-6 p-5"><h2 class="h2">Admins and staff</h2><StaffAccounts /></section>
  </template>
  <GymInfoCard class="mt-6" />
  <WaiverCard class="mt-6" />
  <BackupCard v-if="session.isOwner" class="mt-6" />
</template>

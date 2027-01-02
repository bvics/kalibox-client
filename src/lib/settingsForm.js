import { ref } from 'vue'
import { api } from './api'
import { fromCents, toCents } from './format'
import { useSession } from '../stores/session'

// Form ng gym, presyo, at GCash/AUB. Gamit sa Settings at sa initial setup
export function useSettingsForm () {
  const session = useSession()
  const MONEY = Object.keys(session.settings).filter(k => /Rate$|^commission|^membershipFee$/.test(k))
  const each = (o, fn) => Object.fromEntries(MONEY.map(k => [k, fn(o[k])]))
  const fresh = () => ({ ...session.settings, staffDiscountMax: session.settings.staffDiscountMax ?? 0, ...each(session.settings, fromCents) })
  const f = ref(fresh())
  const reset = () => { f.value = fresh() }
  async function save () {
    const { setup, lastBackupAt, ...v } = f.value
    session.settings = (await api.put('/settings', { ...v, expiringDays: Number(v.expiringDays), staffDiscountMax: Number(v.staffDiscountMax), ...each(v, toCents) })).data
  }
  return { f, save, reset }
}

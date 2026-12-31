import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '../lib/api'
import { beep } from '../lib/sound'

// Kinukuha kada 10 segundo habang nakabukas ang staff screen
export const useAlerts = defineStore('alerts', () => {
  const data = ref({ alerts: [], unread: 0, pendingTopUps: 0, pendingRegistrations: 0, unpaid: [], devices: [], cash: '' })
  const popup = ref(null)
  let timer = null
  let seen = null
  // Mga expired na nakita na sa mismong scan sa device na ito
  const local = new Set()

  async function refresh () {
    try {
      const { data: d } = await api.get('/alerts')
      data.value = d
      const fresh = seen ? d.alerts.filter(a => !seen.has(a._id) && !a.readAt && !local.has(a.link)) : []
      seen = new Set(d.alerts.map(a => a._id))
      if (fresh.length) {
        popup.value = fresh.find(a => a.type === 'Expired') || fresh[0]
        beep(popup.value.type === 'Expired' ? 'panic' : 'warn')
      }
    } catch { /* susubok ulit sa susunod */ }
  }
  function start () { if (!timer) { refresh(); timer = setInterval(() => { if (!document.hidden) refresh() }, 10000) } }
  function stop () { clearInterval(timer); timer = null; seen = null; popup.value = null }
  const handled = memberId => local.add(`/members/${memberId}`)
  return { data, popup, refresh, start, stop, handled }
})

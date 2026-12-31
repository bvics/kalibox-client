import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { todayKey } from '../lib/format'
import { api, getToken, setToken } from '../lib/api'

export const useSession = defineStore('session', () => {
  const user = ref(null)
  const settings = ref(null)
  const viewer = ref('') // pangalan ng superadmin kapag nagvi-view
  const isSuper = computed(() => user.value?.role === 'SuperAdmin')
  const isOwner = computed(() => user.value?.role === 'Owner')
  const isStaff = computed(() => ['Owner', 'Staff'].includes(user.value?.role))

  // Staff: ngayong araw lang ang nagagalaw. Server ang nagpapatupad.
  const canEdit = date => isOwner.value || date === todayKey()

  function apply (d) {
    if (d.token) setToken(d.token)
    user.value = d.user
    settings.value = d.settings
    viewer.value = d.viewer || ''
    document.title = d.settings?.gymName || 'KALIBOX'
  }
  function logout () { setToken(null); user.value = null }
  // Habang binubuksan ang app: 'loading' | 'failed' | ''
  const boot = ref('')
  let retry = null
  let loading = null
  // Hindi nila-logout ang user kapag tulog o hindi maabot ang server: maghihintay ng "Subukan ulit"
  async function load () {
    while (getToken()) {
      boot.value = 'loading'
      try { apply((await api.get('/auth/me')).data); break } catch (e) {
        if (e.response?.status === 401) { setToken(null); continue } // kung natapos ang view, babalik sa superadmin
        boot.value = 'failed'
        await new Promise(resolve => { retry = resolve })
      }
    }
    boot.value = ''
  }
  function restore () {
    if (user.value || !getToken()) return Promise.resolve()
    loading ||= load().finally(() => { loading = null })
    return loading
  }
  return { user, settings, viewer, boot, isSuper, isOwner, isStaff, canEdit, apply, logout, restore, retry: () => retry?.() }
})

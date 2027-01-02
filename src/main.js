import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-ext-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-ext-600.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-ext-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-ext-700.css'
import './style.css'
import App from './App.vue'
import router from './router'
import { setUnauthorizedHandler } from './lib/api'
import { useSession } from './stores/session'
import { useToast } from './stores/toast'
import { registerServiceWorker } from './lib/pwa'
import './lib/install' // maaga, para masalo ang install prompt ng browser

const app = createApp(App)
app.use(createPinia())
app.use(router)
setUnauthorizedHandler(message => {
  if (!useSession().user) return
  useSession().logout()
  if (message) useToast().error(message)
  router.push('/login')
})
registerServiceWorker()
app.mount('#app')

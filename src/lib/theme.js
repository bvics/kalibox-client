import { ref } from 'vue'
/*
| Light o dark sa loob ng app. Kada account ang pinili, naka-save sa device na ito: pwedeng
| magkaiba ang dalawang staff sa iisang computer. LAST ang binabasa ng index.html para hindi
| kumislap ng puti habang nagbubukas.
*/
const LAST = 'kalibox_theme'
const set = (key, on) => (on ? localStorage.setItem(key, 'dark') : localStorage.removeItem(key))
export const dark = ref(localStorage.getItem(LAST) === 'dark')
export function loadTheme (id) { dark.value = localStorage.getItem(`${LAST}_${id}`) === 'dark'; set(LAST, dark.value) }
export function toggleTheme (id) { dark.value = !dark.value; set(LAST, dark.value); set(`${LAST}_${id}`, dark.value) }

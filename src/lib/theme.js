import { ref } from 'vue'
/*
| Light o dark sa loob ng app; dark ang default. Kada account ang pinili, naka-save sa device na ito: pwedeng
| magkaiba ang dalawang staff sa iisang computer. LAST ang binabasa ng index.html para hindi
| kumislap ng puti habang nagbubukas.
*/
const LAST = 'kalibox_theme'
const isDark = key => localStorage.getItem(key) !== 'light'
const set = (key, on) => localStorage.setItem(key, on ? 'dark' : 'light')
export const dark = ref(isDark(LAST))
export function loadTheme (id) { dark.value = isDark(`${LAST}_${id}`); set(LAST, dark.value) }
export function toggleTheme (id) { dark.value = !dark.value; set(LAST, dark.value); set(`${LAST}_${id}`, dark.value) }

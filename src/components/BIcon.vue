<script>
import qr from 'bootstrap-icons/icons/qr-code-scan.svg?raw'
import people from 'bootstrap-icons/icons/people-fill.svg?raw'
import calendar from 'bootstrap-icons/icons/calendar-week-fill.svg?raw'
import wallet from 'bootstrap-icons/icons/wallet-fill.svg?raw'
import bell from 'bootstrap-icons/icons/bell-fill.svg?raw'
import chart from 'bootstrap-icons/icons/bar-chart-fill.svg?raw'
import gear from 'bootstrap-icons/icons/gear-fill.svg?raw'
import logout from 'bootstrap-icons/icons/box-arrow-right.svg?raw'
import x from 'bootstrap-icons/icons/x-lg.svg?raw'
import back from 'bootstrap-icons/icons/arrow-left.svg?raw'
import warning from 'bootstrap-icons/icons/exclamation-triangle-fill.svg?raw'
import check from 'bootstrap-icons/icons/check-circle-fill.svg?raw'
import key from 'bootstrap-icons/icons/key-fill.svg?raw'
import cash from 'bootstrap-icons/icons/cash-stack.svg?raw'
import receipt from 'bootstrap-icons/icons/receipt.svg?raw'
import badge from 'bootstrap-icons/icons/person-check-fill.svg?raw'
import home from 'bootstrap-icons/icons/speedometer2.svg?raw'
import list from 'bootstrap-icons/icons/list.svg?raw'
import records from 'bootstrap-icons/icons/journal-text.svg?raw'
import printer from 'bootstrap-icons/icons/printer.svg?raw'
import pencil from 'bootstrap-icons/icons/pencil.svg?raw'
import trash from 'bootstrap-icons/icons/trash.svg?raw'
import history from 'bootstrap-icons/icons/clock-history.svg?raw'
import person from 'bootstrap-icons/icons/person-fill.svg?raw'
import eye from 'bootstrap-icons/icons/eye.svg?raw'
import eyeOff from 'bootstrap-icons/icons/eye-slash.svg?raw'
import moon from 'bootstrap-icons/icons/moon-stars-fill.svg?raw'
import sun from 'bootstrap-icons/icons/sun-fill.svg?raw'
import download from 'bootstrap-icons/icons/download.svg?raw'
import share from 'bootstrap-icons/icons/box-arrow-up.svg?raw'
import help from 'bootstrap-icons/icons/question-circle.svg?raw'
const ICONS = { help, download, share, moon, sun, person, history, eye, eyeOff, records, printer, pencil, trash, cash, receipt, badge, home, list, qr, people, calendar, wallet, bell, chart, gear, logout, x, back, warning, check, key }
</script>
<script setup>
defineProps({ name: { type: String, required: true } })
</script>
<template><span class="inline-block size-[1.15em] shrink-0 [&>svg]:size-full" aria-hidden="true" v-html="ICONS[name]" /></template>

<script setup>
import { computed, ref } from 'vue'
import { RAWBT_INSTALL, canSerial, choosePort, isAndroid, isIOS, printer, setBaud, setPrinter, testPrint } from '../../lib/printer'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import BIcon from '../../components/BIcon.vue'
defineProps({ embed: Boolean }) // nasa loob ng initial setup
const session = useSession(); const toast = useToast()
const busy = ref(false); const asked = ref(false); const trouble = ref(false); const redo = ref(false)
const phone = isAndroid || isIOS
const METHODS = [
  isAndroid && { key: 'rawbt', title: 'Bluetooth or USB thermal printer', note: 'Uses the free RawBT app. This is the usual choice.' },
  !phone && { key: 'system', title: 'USB thermal printer', note: 'Plugged into this computer. Wi-Fi printers also work.' },
  !phone && { key: 'serial', title: 'Bluetooth thermal printer', note: canSerial ? 'Prints directly, with no print window.' : 'Requires Chrome or Edge.', off: !canSerial },
  phone && { key: 'system', title: 'Other printer', note: 'Wi-Fi printer, or save as PDF.' }
].filter(Boolean)
const name = computed(() => METHODS.find(m => m.key === printer.value.method)?.title)
// Nakapili na agad ang karaniwang gamit sa device na ito
const method = ref(name.value ? printer.value.method : METHODS[0].key)
const done = computed(() => printer.value.ready && name.value && !redo.value)
function choose (k) { method.value = k; asked.value = trouble.value = false }
async function run (fn) { busy.value = true; try { return await fn() } catch (e) { toast.error(e.message || 'Something went wrong.'); trouble.value = true } finally { busy.value = false } }
const pick = () => run(async () => { setPrinter({ method: 'serial', ready: false }); if (await choosePort()) { trouble.value = false; toast.success('Printer selected. Now run a test print.') } })
const test = () => run(async () => { if (!done.value) setPrinter({ method: method.value, ready: false }); await testPrint(session.settings); asked.value = true })
function works () { setPrinter({ ready: true }); asked.value = trouble.value = redo.value = false; toast.success('The printer is ready.') }
const again = () => { redo.value = true; asked.value = false; method.value = printer.value.method }
</script>
<template>
  <h1 v-if="!embed" class="h1"><BIcon name="printer" class="mr-2 align-[-.15em]" />Printer</h1>
  <p class="mt-1 max-w-prose text-sm text-soft">For receipts, on this device only ({{ isAndroid ? 'Android' : isIOS ? 'iPhone or iPad' : 'computer' }}). Set up each device that will print separately.</p>

  <section v-if="done" class="card mt-6 max-w-2xl p-5">
    <p class="flex items-center gap-2 text-lg font-bold text-mint" role="status"><BIcon name="check" />Printer is ready</p>
    <p class="mt-1 text-sm text-soft">{{ name }}, {{ printer.width }}mm paper</p>
    <label class="mt-4 flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" class="size-5 shrink-0 accent-brand" :checked="printer.auto" @change="setPrinter({ auto: $event.target.checked })"><span>Print the receipt automatically after payment</span></label>
    <p class="mt-2 text-sm text-soft">To reprint: <RouterLink to="/records" class="inline-block py-1 text-brand underline">Payment records</RouterLink>, then the printer icon.</p>
    <div class="mt-4 flex flex-wrap gap-2"><button class="btn" :disabled="busy" @click="test">Test print</button><button class="btn" @click="again">Set up again</button></div>
  </section>

  <template v-else>
    <fieldset class="mt-6 max-w-2xl"><legend class="h2 mb-3">Which printer will you use here?</legend>
      <div class="grid gap-3 sm:grid-cols-2">
        <label v-for="m in METHODS" :key="m.key" :class="['card block border-2 p-4 has-focus-visible:outline-2 has-focus-visible:outline-brand', method === m.key ? '!border-brand' : 'border-transparent', m.off ? '' : 'cursor-pointer']">
          <input type="radio" name="printer" class="sr-only" :value="m.key" :checked="method === m.key" :disabled="m.off" @change="choose(m.key)">
          <span class="flex items-center justify-between gap-2 font-semibold">{{ m.title }}<BIcon v-if="method === m.key" name="check" class="text-brand" /></span><span class="mt-1 block text-sm text-soft">{{ m.note }}</span>
        </label>
      </div>
      <p v-if="isIOS" class="mt-3 text-sm text-sun">Regular Bluetooth thermal printers do not work with iPhone and iPad. Use an Android device or a computer.</p>
      <p v-else-if="!phone" class="mt-3 text-sm text-soft">Using Android? Open this page on that phone or tablet.</p>
    </fieldset>

    <ol class="card mt-6 max-w-2xl divide-y divide-line px-5">
      <template v-if="method === 'rawbt'">
        <li class="step"><h2>Install RawBT</h2><p>It is free on the Play Store. Press <b>Install</b>, then come back here. Skip this if it is already installed.</p><a :href="RAWBT_INSTALL" class="btn mt-3">Open Play Store</a></li>
        <li class="step"><h2>Connect the printer</h2><ul><li><b>Bluetooth:</b> turn on the printer. Pair it in your phone's Bluetooth settings. Usual PIN: 0000 or 1234.</li><li><b>USB:</b> plug it in with an OTG adapter and allow RawBT when asked.</li><li>Open RawBT and select your printer there.</li></ul></li>
      </template>
      <template v-else-if="method === 'serial'">
        <li class="step"><h2>Pair the printer with the computer</h2><p>Turn on the printer. On Windows: Settings, Bluetooth &amp; devices, <b>Add device</b>. Usual PIN: 0000 or 1234.</p></li>
        <li class="step"><h2>Select printer</h2><p>The browser will show a list. Select the printer, then <b>Connect</b>.</p><div class="mt-3 flex flex-wrap items-center gap-3"><button class="btn" :disabled="busy" @click="pick">Select printer</button><span v-if="printer.port" class="flex items-center gap-1.5 text-sm text-mint"><BIcon name="check" />Printer selected</span></div></li>
      </template>
      <template v-else>
        <li v-if="!phone" class="step"><h2>Install the printer on the computer</h2><p>Plug in the USB cable and install the driver that came with the printer. On Windows, make it the <b>default printer</b> in Settings, Bluetooth &amp; devices, Printers &amp; scanners.</p></li>
        <li v-else class="step"><h2>Prepare the printer</h2><p>The printer and this device must be on the same Wi-Fi.</p></li>
        <li class="step"><h2>In the print window</h2><p>Select your printer and the paper size. Set margins to <b>None</b>, and turn off <b>Headers and footers</b>. The browser will remember this.</p></li>
      </template>
      <li class="step"><h2>Try it</h2>
        <fieldset class="mt-3"><legend class="label">Paper width</legend><div class="grid max-w-sm grid-cols-2 gap-2"><label v-for="[w, l] in [[58, '58mm (small)'], [80, '80mm (large)']]" :key="w" :class="['btn has-focus-visible:outline-2 has-focus-visible:outline-fg', printer.width === w && 'border-brand bg-brand text-white hover:bg-brand']"><input type="radio" name="width" class="sr-only" :checked="printer.width === w" @change="setPrinter({ width: w })">{{ l }}</label></div></fieldset>
        <button class="btn btn-brand mt-4" :disabled="busy" @click="test"><BIcon name="printer" />{{ busy ? 'One moment…' : 'Test print' }}</button>
      </li>
    </ol>
  </template>

  <section v-if="asked" class="card mt-4 max-w-2xl border-2 !border-brand p-5" role="status">
    <p class="font-semibold">Did the paper print, with "Right" at the far edge?</p>
    <div class="mt-3 flex flex-wrap gap-2"><button class="btn btn-mint" @click="works">Yes, it works</button><button class="btn" @click="trouble = true; asked = false">Nothing or garbled</button></div>
  </section>
  <section v-if="trouble" class="card mt-4 max-w-2xl p-5">
    <h2 class="h2">Try these</h2>
    <ul class="mt-2 grid list-disc gap-1.5 pl-5 text-sm">
      <li>Make sure the printer is on, charged, and has paper. If it moves but prints blank, the paper is upside down.</li>
      <li>Cut off or wrapping lines? Change the paper width.</li>
      <template v-if="method === 'rawbt'"><li>Did the Play Store open? RawBT is not installed yet.</li><li>Run a test print inside RawBT. If that also fails, the problem is the printer connection.</li><li>If the phone asks which app to use, choose RawBT and <b>Always</b>.</li></template>
      <template v-else-if="method === 'serial'"><li>Only one device can be connected at a time. Disconnect the printer from other phones or computers first.</li><li>Turn the printer off and on, then select it again.</li><li><label class="flex flex-wrap items-center gap-2">Garbled text? Change the speed (baud rate):<select class="input !w-auto" :value="printer.baud" @change="setBaud($event.target.value)"><option v-for="b in [9600, 19200, 38400, 57600, 115200]" :key="b">{{ b }}</option></select></label></li></template>
      <li v-else>Print a test page from your computer or phone settings. If that also fails, the problem is the driver or cable.</li>
    </ul>
  </section>
  <details v-if="!phone && (done ? printer.method : method) === 'system'" class="card mt-4 max-w-2xl p-5 text-sm"><summary class="cursor-pointer font-semibold">Remove the print window for each receipt (optional)</summary><p class="mt-2">Right-click the Chrome shortcut, choose <b>Properties</b>, and at the end of <b>Target</b> add a space and <code>--kiosk-printing</code>. Close all Chrome windows and open it again using the shortcut. Receipts will then print directly to the default printer.</p></details>
</template>
<style scoped>
@reference "../../style.css";
ol { counter-reset: s; }
.step { counter-increment: s; @apply relative py-5 pl-11; }
.step::before { content: counter(s); @apply absolute top-5 left-0 grid size-7 place-items-center rounded-full bg-brand text-sm font-bold text-white; }
.step h2 { @apply font-semibold; }
.step p, .step ul { @apply mt-1 text-sm text-soft; }
.step ul { @apply grid list-disc gap-1 pl-5; }
</style>

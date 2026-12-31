<script setup>
import { computed, ref } from 'vue'
import { RAWBT_INSTALL, canSerial, choosePort, isAndroid, isIOS, printer, setBaud, setPrinter, testPrint } from '../../lib/printer'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import BIcon from '../../components/BIcon.vue'
const session = useSession(); const toast = useToast()
const busy = ref(false); const asked = ref(false); const trouble = ref(false); const redo = ref(false)
const phone = isAndroid || isIOS
const METHODS = [
  isAndroid && { key: 'rawbt', title: 'Bluetooth o USB thermal printer', note: 'Gamit ang libreng RawBT app. Ito ang karaniwang pinipili.' },
  !phone && { key: 'system', title: 'USB thermal printer', note: 'Nakasaksak sa computer na ito. Pwede rin ang Wi-Fi printer.' },
  !phone && { key: 'serial', title: 'Bluetooth thermal printer', note: canSerial ? 'Diretso ang print, walang lalabas na print window.' : 'Kailangan ng Chrome o Edge na browser.', off: !canSerial },
  phone && { key: 'system', title: 'Ibang printer', note: 'Wi-Fi printer, o i-save bilang PDF.' }
].filter(Boolean)
const name = computed(() => METHODS.find(m => m.key === printer.value.method)?.title)
// Nakapili na agad ang karaniwang gamit sa device na ito
const method = ref(name.value ? printer.value.method : METHODS[0].key)
const done = computed(() => printer.value.ready && name.value && !redo.value)
function choose (k) { method.value = k; asked.value = trouble.value = false }
async function run (fn) { busy.value = true; try { return await fn() } catch (e) { toast.error(e.message || 'Hindi nagawa.'); trouble.value = true } finally { busy.value = false } }
const pick = () => run(async () => { setPrinter({ method: 'serial', ready: false }); if (await choosePort()) { trouble.value = false; toast.success('Napili ang printer. Mag-test print na.') } })
const test = () => run(async () => { if (!done.value) setPrinter({ method: method.value, ready: false }); await testPrint(session.settings); asked.value = true })
function works () { setPrinter({ ready: true }); asked.value = trouble.value = redo.value = false; toast.success('Handa na ang printer.') }
const again = () => { redo.value = true; asked.value = false; method.value = printer.value.method }
</script>
<template>
  <h1 class="h1"><BIcon name="printer" class="mr-2 align-[-.15em]" />Printer</h1>
  <p class="mt-1 max-w-prose text-sm text-soft">Para sa resibo, sa device na ito lang ({{ isAndroid ? 'Android' : isIOS ? 'iPhone o iPad' : 'computer' }}). I-setup nang hiwalay ang bawat device na magpi-print.</p>

  <section v-if="done" class="card mt-6 max-w-2xl p-5">
    <p class="flex items-center gap-2 text-lg font-bold text-mint" role="status"><BIcon name="check" />Handa na ang printer</p>
    <p class="mt-1 text-sm text-soft">{{ name }}, {{ printer.width }}mm na papel</p>
    <label class="mt-4 flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" class="size-5 shrink-0 accent-brand" :checked="printer.auto" @change="setPrinter({ auto: $event.target.checked })"><span>Kusang i-print ang resibo pagkabayad</span></label>
    <p class="mt-2 text-sm text-soft">Para sa reprint: <RouterLink to="/records" class="inline-block py-1 text-brand underline">Payment records</RouterLink>, saka ang icon ng printer.</p>
    <div class="mt-4 flex flex-wrap gap-2"><button class="btn" :disabled="busy" @click="test">Test print</button><button class="btn" @click="again">Ulitin ang setup</button></div>
  </section>

  <template v-else>
    <fieldset class="mt-6 max-w-2xl"><legend class="h2 mb-3">Anong printer ang gagamitin dito?</legend>
      <div class="grid gap-3 sm:grid-cols-2">
        <label v-for="m in METHODS" :key="m.key" :class="['card block border-2 p-4 has-focus-visible:outline-2 has-focus-visible:outline-brand', method === m.key ? '!border-brand' : 'border-transparent', m.off ? '' : 'cursor-pointer']">
          <input type="radio" name="printer" class="sr-only" :value="m.key" :checked="method === m.key" :disabled="m.off" @change="choose(m.key)">
          <span class="flex items-center justify-between gap-2 font-semibold">{{ m.title }}<BIcon v-if="method === m.key" name="check" class="text-brand" /></span><span class="mt-1 block text-sm text-soft">{{ m.note }}</span>
        </label>
      </div>
      <p v-if="isIOS" class="mt-3 text-sm text-sun">Hindi gumagana sa iPhone at iPad ang karaniwang Bluetooth thermal printer. Gumamit ng Android o computer.</p>
      <p v-else-if="!phone" class="mt-3 text-sm text-soft">Android ba ang gagamitin? Buksan ang page na ito sa mismong cellphone o tablet.</p>
    </fieldset>

    <ol class="card mt-6 max-w-2xl divide-y divide-line px-5">
      <template v-if="method === 'rawbt'">
        <li class="step"><h2>I-install ang RawBT</h2><p>Libre ito sa Play Store. Pindutin ang <b>Install</b>, saka bumalik dito. Laktawan kung naka-install na.</p><a :href="RAWBT_INSTALL" class="btn mt-3">Buksan ang Play Store</a></li>
        <li class="step"><h2>Ikonekta ang printer</h2><ul><li><b>Bluetooth:</b> i-on ang printer. Sa Bluetooth settings ng cellphone, i-pair ito. Karaniwang PIN: 0000 o 1234.</li><li><b>USB:</b> isaksak gamit ang OTG adapter at payagan ang RawBT kapag nagtanong.</li><li>Buksan ang RawBT at piliin doon ang printer mo.</li></ul></li>
      </template>
      <template v-else-if="method === 'serial'">
        <li class="step"><h2>I-pair ang printer sa computer</h2><p>I-on ang printer. Sa Windows: Settings, Bluetooth &amp; devices, <b>Add device</b>. Karaniwang PIN: 0000 o 1234.</p></li>
        <li class="step"><h2>Piliin ang printer</h2><p>Lalabas ang listahan ng browser. Piliin ang printer, saka <b>Connect</b>.</p><div class="mt-3 flex flex-wrap items-center gap-3"><button class="btn" :disabled="busy" @click="pick">Piliin ang printer</button><span v-if="printer.port" class="flex items-center gap-1.5 text-sm text-mint"><BIcon name="check" />May napili na</span></div></li>
      </template>
      <template v-else>
        <li v-if="!phone" class="step"><h2>I-install ang printer sa computer</h2><p>Isaksak ang USB at i-install ang driver na kasama ng printer. Sa Windows, gawin itong <b>default printer</b> sa Settings, Bluetooth &amp; devices, Printers &amp; scanners.</p></li>
        <li v-else class="step"><h2>Ihanda ang printer</h2><p>Dapat nasa iisang Wi-Fi ang printer at ang device na ito.</p></li>
        <li class="step"><h2>Tandaan sa print window</h2><p>Piliin ang printer mo at ang laki ng papel. Gawing <b>None</b> ang margins, at i-off ang <b>Headers and footers</b>. Tatandaan ito ng browser.</p></li>
      </template>
      <li class="step"><h2>Subukan</h2>
        <fieldset class="mt-3"><legend class="label">Lapad ng papel</legend><div class="grid max-w-sm grid-cols-2 gap-2"><label v-for="[w, l] in [[58, '58mm (maliit)'], [80, '80mm (malaki)']]" :key="w" :class="['btn has-focus-visible:outline-2 has-focus-visible:outline-fg', printer.width === w && 'border-brand bg-brand text-white hover:bg-brand']"><input type="radio" name="width" class="sr-only" :checked="printer.width === w" @change="setPrinter({ width: w })">{{ l }}</label></div></fieldset>
        <button class="btn btn-brand mt-4" :disabled="busy" @click="test"><BIcon name="printer" />{{ busy ? 'Sandali…' : 'Test print' }}</button>
      </li>
    </ol>
  </template>

  <section v-if="asked" class="card mt-4 max-w-2xl border-2 !border-brand p-5" role="status">
    <p class="font-semibold">May lumabas bang papel, at nasa dulo ang "Kanan"?</p>
    <div class="mt-3 flex flex-wrap gap-2"><button class="btn btn-mint" @click="works">Oo, ayos na</button><button class="btn" @click="trouble = true; asked = false">Wala o magulo</button></div>
  </section>
  <section v-if="trouble" class="card mt-4 max-w-2xl p-5">
    <h2 class="h2">Subukan ang mga ito</h2>
    <ul class="mt-2 grid list-disc gap-1.5 pl-5 text-sm">
      <li>Tiyaking naka-on ang printer, may charge, at may papel. Kung gumagalaw pero blangko, baligtad ang papel.</li>
      <li>Putol o lumilipat ng linya? Palitan ang lapad ng papel.</li>
      <template v-if="method === 'rawbt'"><li>Bumukas ang Play Store? Hindi pa naka-install ang RawBT.</li><li>Mag-test print sa loob ng RawBT. Kung ayaw rin doon, nasa koneksyon ng printer ang problema.</li><li>Kapag nagtanong ang cellphone kung aling app, piliin ang RawBT at <b>Always</b>.</li></template>
      <template v-else-if="method === 'serial'"><li>Isang device lang ang pwedeng nakakonekta. I-disconnect muna ang printer sa ibang cellphone o computer.</li><li>Patayin at i-on ang printer, saka piliin ulit.</li><li><label class="flex flex-wrap items-center gap-2">Magulo ang letra? Palitan ang bilis (baud rate):<select class="input !w-auto" :value="printer.baud" @change="setBaud($event.target.value)"><option v-for="b in [9600, 19200, 38400, 57600, 115200]" :key="b">{{ b }}</option></select></label></li></template>
      <li v-else>Mag-print ng test page mula sa settings ng computer o cellphone. Kung ayaw rin doon, sa driver o kable ang problema.</li>
    </ul>
  </section>
  <details v-if="!phone && (done ? printer.method : method) === 'system'" class="card mt-4 max-w-2xl p-5 text-sm"><summary class="cursor-pointer font-semibold">Alisin ang print window kada resibo (opsyonal)</summary><p class="mt-2">Right-click ang shortcut ng Chrome, piliin ang <b>Properties</b>, at sa dulo ng <b>Target</b> ay magdagdag ng espasyo at <code>--kiosk-printing</code>. Isara ang lahat ng Chrome at buksan ulit gamit ang shortcut. Diretso na ang print sa default printer.</p></details>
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

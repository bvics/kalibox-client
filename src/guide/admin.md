# Gabay ng Admin

Para sa may-ari ng KALIBOX. Lahat ng nasa Gabay ng Staff ay kaya rin ng admin. Nandito ang mga bagay na admin lang ang makakagawa.

## Unang setup

![Settings](images/gabay-settings.webp)

1. Mag-login, buksan ang **Settings**, at ilagay ang pangalan, address, at contact number ng gym.
2. Ilagay ang **Annual membership**, **Regular daily rate**, at **Member daily rate**. Kung libre ang araw-araw na punta ng member, gawing **0** ang Member daily rate.
3. Sa **Paalala bago mag-expire**, ilagay kung ilang araw bago ang expiration lalabas ang babala.
4. Sa **Pinakamalaking discount ng staff**, ilagay ang limit na %. Kapag **0**, admin lang ang makakapagbigay ng discount.
5. Pindutin ang **I-save**.
6. Sa **Check-in**, pindutin ang **QR ng front desk**, i-print, at ipaskil.
7. Kung may thermal printer, buksan ang **Printer** sa device na magpi-print at sundan ang mga hakbang.

Ang bagong presyo ay para lang sa mga susunod na check-in. Hindi nito binabago ang mga nakaraang bayad.

## GCash ng gym

![GCash sa Settings](images/gabay-settings-gcash.webp)

1. Ilagay ang GCash number at pangalan.
2. Sa GCash app, buksan ang QR para tumanggap ng pera at i-save ang picture.
3. Pindutin ang **Mag-upload ng QR**, piliin ang picture, saka **I-save**.

Lalabas ito sa mga member kapag nagpapa-load, at sa front desk kapag GCash ang bayad.

## Mga account ng admin at staff

![Mga admin at staff](images/gabay-settings-staff.webp)

**Magdagdag:** sa ibaba ng **Settings**, piliin ang uri ng account, ilagay ang pangalan, username, at temporary password, saka **Idagdag**. Papalitan nila ang password sa unang login. Bigyan ng sariling account ang bawat staff para malinaw kung sino ang gumawa ng ano.

**Nakalimutan ang password:** pindutin ang **Reset password** at ibigay ang bagong temporary password.

**Umalis na sa trabaho:** pindutin ang **I-deactivate**. Hindi na sila makaka-login, pero nananatili ang mga record nila.

Pantay ang lahat ng admin. Magdagdag ng ikalawang admin para may makapag-reset ng password mo kapag nakalimutan mo.

## Mga dating member ng gym

![Dating member](images/gabay-dating-member.webp)

Para sa mga nagbayad na ng membership bago gamitin ang app:

1. Sa **Members**, pindutin ang **Magdagdag ng member** at ilagay ang pangalan at mobile number.
2. Sa **Kasalukuyang expiration**, ilagay ang petsa kung kailan matatapos ang membership niya.
3. Pindutin ang **I-save** at ibigay sa kanya ang temporary password.

Kung siya mismo ang nag-register, buksan ang profile niya, pindutin ang **I-edit**, at doon ilagay ang petsa.

Walang itatalang bayad, kaya hindi ito papasok sa kita. Pag-renew niya, idudugtong ang 1 taon sa petsang ito kung hindi pa tapos.

Admin lang ang makakapaglagay nito. Kapag nagbayad na siya ng membership sa app, hindi na ito mababago.

## Dashboard

![Dashboard ng admin](images/gabay-admin-dashboard.webp)

Makikita agad ang kita ngayon, dapat nasa kaha, mga nag-gym, at mga kailangang asikasuhin. Kasama ang kita, gastos, at neto ng buwan, at ang graph ng mga huling araw.

## Mga nakaraang araw

Admin lang ang nakakakita ng nakaraan. Palitan ang petsa sa **Payment records**, **Kaha**, **Gastos**, **Attendance**, at **Report**.

Pwede ring mag-edit o mag-void ng lumang bayad. Kung cash ang bayad, kailangang bukas ang kaha ng araw na iyon.

## Kaha at pera ng may-ari

![Kaha na naisara](images/gabay-kaha-sarado.webp)

- **History:** listahan ng bawat araw at kung tugma, kulang, o sobra.
- **Buksan ulit:** para sa araw na naisara na pero may kailangang itama. Ilagay ang dahilan, itama, saka isara ulit.
- **Naglagay ang may-ari:** personal na pera mong idinagdag sa kaha. Hindi ito kita.
- **Kumuha ang may-ari:** perang kinuha mo. Hindi ito gastos.

Kung ikaw ang nagbayad ng bill mula sa sarili mong pera, itala ito sa **Gastos** at piliin ang **Pera ng may-ari** sa **Galing sa**.

## Mga empleyado

![Bagong empleyado](images/gabay-empleyado-bago.webp)

Sa **Attendance at payroll**, piliin ang **Mga empleyado**, saka **Magdagdag ng empleyado**. Ilagay ang posisyon at daily rate.

Iba ito sa account na pang-login. Pwedeng may empleyadong walang account, gaya ng utility.

## Payroll

![Bayad ng sahod](images/gabay-payroll-bayad.webp)

1. Tiyaking kumpleto ang attendance sa **Araw-araw**.
2. Sa **Payroll**, piliin ang **Mula** at **Hanggang**.
3. Pindutin ang **Bayaran** sa tapat ng empleyado.
4. Ilagay ang **Dagdag** (hal. holiday) at **Kaltas** (hal. bale, SSS), at kung para saan.
5. Piliin kung saan galing ang pera, saka **Itala na nabayaran**.
6. Pindutin ang **Payslip** para i-print.

Paano kinukuwenta: isang araw ang Present, kalahati ang Half Day. Ang OT ay daily rate ÷ 8 × 1.25 kada oras. Walang bayad ang leave at day off; ilagay sa Dagdag kung babayaran.

Hindi kinukuwenta ng app ang SSS, PhilHealth, Pag-IBIG, at buwis. Ilagay ang mga ito sa Kaltas.

Naka-lock ang mga araw na nabayaran na. Kung may mali, i-**Void** muna ang sahod, itama ang attendance, saka bayaran ulit. Hindi nakikita ng staff kung kanino ang sahod.

## Mga report

![Month to Date](images/gabay-report-mtd.webp)

- **End of Day:** buod ng isang araw.
- **Month to Date:** isang buwan, o piliin ang **Custom** para sa sariling petsa.
- **Year to Date:** bawat buwan ng taon.

May **Excel**, **PDF**, at **I-print** ang bawat isa.

Tandaan sa pagbasa:

- **Neto** = kita − gastos.
- Hindi pa kita ang load ng wallet hangga't hindi ginagamit.
- Bawas na ang discount sa kita, at hindi kasama ang na-void.
- Hindi kasama sa kita at gastos ang inilagay o kinuha ng may-ari.

## Audit trail

![Audit trail](images/gabay-audit.webp)

Nakatala rito ang bawat void, edit, discount, pagbura, reset ng password, at pagbabago sa settings: kung sino, kailan, ano ang dati, at ang dahilan. Admin lang ang nakakakita, hindi ito nababago sa app, at 2 taon itong itinatago.

Silipin ito linggo-linggo. Pumili sa **Uri** o **Sino** para mas mabilis.

## Notifications

Sa **Settings**, i-on ang **Push notifications** sa bawat device na gustong makatanggap ng alerts. Sa iPhone, i-"Add to Home Screen" muna ang app.

## Kapag may problema

- **Nakalimutan ang password mo:** ipa-reset sa kapwa admin, o sa RDT Systems.
- **Hindi tugma ang kaha:** tingnan sa Payment records kung may maling paraan ng bayad, at sa Gastos kung may hindi naitala.
- **Mali ang halaga ng bayad:** i-void at singilin ulit. Paraan, reference, at pangalan ng walk-in lang ang naie-edit.
- **Matagal magbukas ang app:** maghintay ng hanggang isang minuto.

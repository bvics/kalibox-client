# Gabay ng Staff

Para sa front desk ng KALIBOX. Ang araw na ito lang ang makikita at mababago ng staff. Admin ang lapitan para sa mga nakaraang araw.

## Araw-araw na gagawin

1. **Pagbukas:** ilagay ang opening cash sa **Kaha**.
2. **Buong araw:** mag-check in ng mga dumarating at maningil. Bantayan ang **Load** at **Alerts**.
3. **Bago magsara:** singilin ang mga hindi pa bayad, i-save ang **Attendance**, saka **Bilangin at isara ang kaha**.

![Dashboard ng staff](images/gabay-staff-dashboard.webp)

Nasa **Dashboard** ang lahat ng kailangang asikasuhin. Pindutin ang isang linya para mapunta roon.

## Buksan ang kaha

![Opening cash](images/gabay-kaha-bukas.webp)

1. Bilangin ang panukli sa kaha bago magsimula.
2. Pumunta sa **Kaha** at pindutin ang **Ilagay ang opening cash**.
3. Ilagay ang kabuuan. Kung may idinagdag ang may-ari mula sa sarili niyang pera, ilagay kung magkano iyon.
4. Pindutin ang **I-save**.

Mali ang nailagay? Pindutin ang **Baguhin ang opening**.

## Mag-check in ng member

![Check-in](images/gabay-checkin.webp)

Tatlong paraan:

- **Member ang mag-scan** ng QR na nakapaskil sa front desk, gamit ang app niya.
- **Staff ang mag-scan** ng QR ng member: pindutin ang **Camera**, o gumamit ng USB scanner.
- **I-type** ang pangalan, mobile number, o member number (hal. KB-0008), saka **Check in**.

Pagkatapos:

1. Ikumpara ang picture sa taong kaharap mo.
2. Tingnan ang kulay. **Berde** ang aktibo, **dilaw** ang malapit nang mag-expire, **pula** ang expired.
3. Pindutin ang **Singilin** kung may daily rate.

Mananatili sa screen ang huling nag-check in hanggang may sumunod. Pindutin ang pangalan sa listahan sa ibaba para ipakita ulit ang iba.

![Expired na member](images/gabay-checkin-expired.webp)

Kapag expired, regular rate ang sisingilin. Paalalahanan silang mag-renew. Lalabas din dito ang mga luma nilang hindi pa bayad.

**"Bagong register na cellphone":** ngayon lang na-register ang cellphone sa account na ito. Tiyaking siya talaga ang nasa picture.

**QR ng front desk:** pindutin ang button sa itaas para i-print ang QR na ipapaskil.

## Ibang cellphone ang gamit ng member

![Ibang cellphone](images/gabay-device.webp)

Isang cellphone lang ang naka-register kada member. Kapag nag-scan siya gamit ang iba, hindi siya mache-check in. May lalabas na pulang card sa **Check-in**.

Ikumpara ang picture sa taong kaharap mo, saka pumili:

- **Oo, ilipat sa cellphone na ito:** nagpalit siya ng cellphone. Ito na ang gagamitin niya, at hindi na makakapag-check in ang luma.
- **Oo, ngayon lang:** siya nga, pero hiram o pansamantala ang cellphone.
- **Hindi, tanggihan:** hindi siya ang nasa picture.

Tingnan din kung nakasulat na cellphone ito ng ibang member, o kung naka-check in na siya kanina. Senyales iyon na ipinahiram ang account. Nakatala sa audit trail ang bawat pasya.

## Walk-in

1. Sa **Check-in**, ilagay ang pangalan sa kahon ng **Walk-in**. Pwedeng blangko.
2. Pindutin ang **Singilin** at tanggapin ang bayad.

## Tumanggap ng bayad

![Hating bayad](images/gabay-bayad-hati.webp)

1. Piliin ang paraan: **Cash**, **GCash**, **Hati**, o **Wallet**.
2. Sa **GCash**, ipakita ang number o QR ng gym. Hintaying pumasok ang bayad bago ituloy.
3. Sa **Hati**, ilagay kung magkano ang cash. Kusang lalabas ang natitira para sa GCash.
4. Sa **Wallet**, dapat sapat ang laman. Para lang ito sa member.
5. Pindutin ang **Tanggapin ang bayad**.

**Discount:** pindutin ang **Magbigay ng discount**, piliin ang % o ₱, at ilagay ang dahilan. May limit ang staff na itinakda ng admin.

![Discount](images/gabay-bayad-discount.webp)

## Membership

Sa Check-in o sa profile ng member, pindutin ang **Gawing member** o **I-renew**, saka tanggapin ang bayad. 1 taon ang idadagdag. Kung may natitira pa, idudugtong ito sa dulo.

## Gumawa ng account ng member

![Bagong member](images/gabay-member-bago.webp)

1. Pumunta sa **Members** at pindutin ang **Magdagdag ng member**.
2. Ilagay ang pangalan at mobile number.
3. Ibigay sa member ang temporary password na lalabas. Isang beses lang ito ipapakita.
4. Sa profile niya, pindutin ang **Lagyan ng picture**.

Dati nang member at may natitira pang membership? Huwag pindutin ang **Gawing member**. Ipalagay sa admin ang kasalukuyang expiration niya.

## I-approve ang mga nag-register

![Mga nag-register](images/gabay-registrations.webp)

1. Sa **Members**, pindutin ang **Tingnan** sa dilaw na paalala.
2. Tiyaking kaharap mo ang nasa picture at kanya ang mobile number.
3. Pindutin ang **I-approve**, o **Tanggihan** at ilagay ang dahilan.

## Profile ng member

![Profile ng member](images/gabay-member-profile.webp)

- **I-edit:** pangalan, mobile number, at notes. Staff at admin lang ang nakakakita ng notes.
- **Palitan ang picture:** kumuha o pumili ng bago.
- **Cellphone:** kung ano ang naka-register at mula kailan.
- **Bagong QR:** papalitan agad ang QR ng member. Hindi na gagana ang luma.
- **Reset password:** gagawa ng bagong temporary password na ibibigay mo sa member.
- **I-deactivate:** hindi na siya makaka-login o makaka-check in. Pwedeng i-activate ulit.

## Load ng wallet

**Cash:** sa profile ng member, pindutin ang **Mag-load**, ilagay ang halaga, saka **Idagdag ang load**.

**GCash:** ang member ang magpapadala ng request.

![Load requests](images/gabay-load-requests.webp)

1. Buksan ang **Load**.
2. Tingnan sa GCash app ng gym kung pumasok ang pera at tugma ang halaga at reference number.
3. Saka lang pindutin ang **I-approve**. Kung walang pumasok, **Tanggihan** at ilagay ang dahilan.

## Classes

![Bagong class](images/gabay-class-bago.webp)

**Mag-post:** sa **Classes**, pindutin ang **Mag-post ng class** at punan ang form. Sa **Ulitin linggo-linggo**, pwedeng hanggang 12 linggo sabay-sabay.

![Listahan ng class](images/gabay-class-roster.webp)

**Markahan ang dumalo:** buksan ang class sa araw nito.

- **Dumalo + cash:** dumalo at nagbayad ng cash.
- **GCash / Hati / Wallet / Discount:** para sa ibang paraan ng bayad.
- **Dumalo, bayad mamaya:** dumalo pero hindi pa bayad. Lalabas ito sa Alerts.
- **Hindi dumalo:** bawiin ang marka kung nagkamali.

May humabol? Hanapin sila sa **Magdagdag ng member**.

## Payment records

![Payment records](images/gabay-records.webp)

Nandito ang bawat check-in, membership, at class ngayong araw, bayad man o hindi. Pwedeng maghanap ng pangalan, pumili sa **Ipakita**, o kunin bilang **Excel**.

Sa kanan ng bawat row:

- **Printer:** i-print o i-reprint ang resibo. Pwede rin sa buong papel o PDF.
- **Lapis (I-edit):** kung mali ang paraan ng bayad, reference, o pangalan ng walk-in.
- **Basurahan (I-void):** kung mali ang halaga o hindi tumuloy. Ibalik ang pera, saka maningil ulit kung kailangan.

![I-edit ang bayad](images/gabay-bayad-edit.webp)

Kailangan ng dahilan sa bawat edit at void. Nakikita ng admin kung sino ang gumawa.

## Printer ng resibo

![Setup ng printer](images/gabay-printer.webp)

Buksan ang **Printer** sa menu, sa mismong device na magpi-print. Isang beses lang ito kada device.

**Android cellphone o tablet (Bluetooth o USB):**

1. Pindutin ang **Buksan ang Play Store** at i-install ang **RawBT**. Libre ito.
2. I-on ang printer at i-pair sa Bluetooth settings ng cellphone. Karaniwang PIN: 0000 o 1234. Kung USB, isaksak gamit ang OTG adapter.
3. Buksan ang RawBT at piliin ang printer mo.
4. Bumalik sa app, piliin ang lapad ng papel, at pindutin ang **Test print**.
5. May lumabas? Pindutin ang **Oo, ayos na**.

**Computer, USB:** i-install ang driver ng printer at gawin itong default printer, saka mag-**Test print**. Sa print window, gawing **None** ang margins.

**Computer, Bluetooth:** sa Chrome o Edge lang. I-pair ang printer sa computer, pindutin ang **Piliin ang printer**, saka mag-**Test print**.

Hindi gumagana sa iPhone at iPad ang karaniwang Bluetooth thermal printer.

**Kusang resibo:** i-check ang **I-print ang resibo pagkabayad** sa bintana ng bayad. Tatandaan ito ng device.

**Reprint:** sa **Payment records**, pindutin ang icon ng printer, saka **I-print**.

**Walang lumabas o magulo?** Pindutin ang **Wala o magulo** pagkatapos ng test print para sa mga dapat subukan. Naitala pa rin ang bayad kahit hindi nakapag-print.

## Gastos at galaw ng cash

![Bagong gastos](images/gabay-gastos-bago.webp)

**May binili o binayaran:** sa **Gastos**, pindutin ang **Magdagdag ng gastos**. Piliin nang tama ang **Galing sa**. Ang **Cash sa kaha** lang ang ibinabawas sa bilang ng kaha.

**Iba pang galaw ng cash**, sa **Kaha**:

- **Cash in:** idinagdag na pera, gaya ng panukli.
- **Cash out:** kinuhang pera na hindi gastos, gaya ng deposito sa bangko.
- **Naglagay ang may-ari** o **Kumuha ang may-ari:** personal na pera ng may-ari.

## Attendance ng empleyado

![Attendance](images/gabay-attendance.webp)

1. Buksan ang **Attendance**.
2. Pindutin ang **Present lahat ng walang marka**, saka palitan ang hindi pumasok, half day, o may OT.
3. Pindutin ang **I-save**.

## Isara ang kaha

![Bilangin at isara](images/gabay-kaha-bilang.webp)

1. Sa **Kaha**, pindutin ang **Bilangin at isara ang kaha**.
2. Ilagay kung ilang piraso ng bawat pera, o pindutin ang **Kabuuan na lang ang ilagay**.
3. Tingnan ang **Resulta**. Kung kulang o sobra, bilangin ulit. Kung ganoon pa rin, ilagay ang paliwanag.
4. Pindutin ang **Isara ang kaha**.

Isara lang ito kapag tapos na ang lahat ng singil. Hindi na matatanggap ang cash pagkasara, at admin lang ang makakapagbukas ulit.

Gusto lang mag-check sa tanghali? Gamitin ang **Bilangin lang, hindi isasara**.

## Report ng araw

![End-of-Day report](images/gabay-staff-report.webp)

Nasa **Report** ang buod ng araw: kita, load, gastos, kaha, at attendance. Pwede itong gawing Excel o PDF, o i-print.

## Kapag may problema

- **Matagal magbukas ang app:** maghintay ng hanggang isang minuto. Natutulog ang server kapag matagal na walang gumagamit.
- **"Sarado na ang kaha":** ipabukas ulit sa admin.
- **"Luma na ang QR" o "Hindi kilala ang QR":** screenshot o pinalitan na ang QR. Ipabukas sa member ang app sa sarili niyang cellphone.
- **May lumabas na "May bagong bersyon ang app":** pindutin ang **I-update**.
- **Nakalimutan ang password mo:** ipa-reset sa admin.

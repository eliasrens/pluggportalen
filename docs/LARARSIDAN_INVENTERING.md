# Lärarsidan – inventering före omgörningen (epic #802, #803)

Spec: [`UTVECKLINGSUPPDRAG_LARARSIDA_STRUKTUR.md`](UTVECKLINGSUPPDRAG_LARARSIDA_STRUKTUR.md) §0.1 "Ingen funktion får försvinna".
Godkänd förhandsvisning: [`preview/preview-lararsida-struktur.html`](../preview/preview-lararsida-struktur.html).

**Så läses tabellen**

- **Var i dag** = före #803 (toppnav Översikt · Klasser · Material · Prov · Live och tävlingar · Statistik · Admin + Logga ut).
- **Var efter** = planerad plats enligt specen DEL 1–8. Bokstaven i hakparentes säger vilken sub-issue som flyttar den:
  **A** #803 (toppmeny, profilmeny, omdirigeringar) · **B** Mina klasser · **C** Elever och Admin · **D** Material · **E** Hem + Prov-räknare · **F** Hjälp. "–" = ligger redan rätt.
- **Vem**: *alla* = årskurslärare och admin, *admin* = bara admin. Behörigheterna ändras inte (reglerna och Cloud Functions spärrar på riktigt, se [`BEHORIGHETER.md`](BEHORIGHETER.md)).
- **Klick** räknas från en annan lärarsida (toppmenyn syns), med klassen redan vald där klassen kommer ihåg. "A:" = efter #803, "B:" = efter #804, "C:" = efter #805, "slut:" = efter hela epicen.
- **Läget efter B (#804):** Statistik och Klasser är EN flik, **Mina klasser** (`#/larare/mina-klasser`), med klassväljaren och flikarna
  Hur går det? · Vad eleverna ser · Fokusläge · Elever. Raderna märkta [B] nedan ligger där de ska.
- **Läget efter C (#805):** Elever är en kompakt tabell (en rad per elev, menyn ⋯), och Admin är en sida med kort
  (`#/larare/admin`). Admin → Klasser & elevkonton finns inte längre: elever, mynt och Klasscentret ligger i Mina klasser →
  Elever (admin), skapa/döp om/ta bort klass på Admin-sidan. Se §3.1 och §9.
- Koderna (`flikar.…`, `sektioner.…`, `statistik.…`) är raderna i placeringskartan [`src/teacher-struktur.js`](../src/teacher-struktur.js).
  `test/lararsida-inventering.test.js` kräver att varje flik i `TEACHER_TABS`, sektion i `CLASS_SECTIONS` och flik i `STATS_TABS`
  har en rad där, att rollen stämmer och att den går att nå i toppmenyn – och att varje kod står i det här dokumentet.

## 1. Toppmenyns flikar (`TEACHER_TABS`)

| Funktion | Var i dag | Vem | Var efter omgörningen | Klick i dag → efter |
| --- | --- | --- | --- | --- |
| Översikt/Hem `flikar.hem` (`#/larare/hem`, förr `#/larare/oversikt`) | Översikt | alla | **Hem** [A: byter namn och adress; E: ny Hem-sida] | 1 → 1 |
| Statistik `flikar.statistik` (`#/larare/statistik`) | Statistik (eget toppval) | alla | Mina klasser → **Hur går det?** [B: ingen egen flik längre – gamla adressen omdirigeras dit] | 1 → 1 |
| Klasser / Mina klasser `flikar.klasser` (`#/larare/mina-klasser`, förr `#/larare/klasser`) | Klasser | alla | **Mina klasser** → Hur går det? · Vad eleverna ser · Fokusläge · Elever [B] | 1 → A: 2 · B: 2 (Mina klasser → flik; Hur går det? 1) |
| Material `flikar.material` (`#/larare/material?flik=…`), förr Plugga-material `#/larare/innehall`, Bråkresan testläge `#/larare/brakresan` och Hitta rätt! `#/larare/hitta-ratt` | Material → Plugga-material · Bråkresan · Hitta rätt! (tre flikar) | alla (Hitta rätt!: admin) | **Material** med underflikar Plugga-områden · Läsresan · Ekvationsresan · Bråkresan · Hitta rätt! · Schack; de gamla adresserna omdirigeras (`?prov=` följer med) [D #806] | 1–2 → 1–2 |
| Mina prov `flikar.prov` (`#/larare/prov`) | Prov → Mina prov | alla | Prov → Mina prov, "Att rätta" överst [E] | 1 → 1 |
| Provtillfällen `flikar.provtillfallen` (`#/larare/prov/tillfallen`) | Prov → Provtillfällen | alla | Prov → Provtillfällen | 2 → 2 |
| Läxor `flikar.laxor` (`#/larare/laxor`, projektorvyn `#/larare/laxor/visa?id=`) | – (ny, epic #936) | alla | **Läxor** (egen toppflik): listan per klass och vecka, Ny läxa, mallen Läsläxa; snabbval "Lägg upp läxa" på Hem [#938] | – → 1 |
| Live `flikar.live` (`#/larare/live`) | Live och tävlingar → Live | alla | **Live** (byter namn) | 1 → 1 |
| Fråga klassen `flikar.fraga` (`#/larare/fraga`, `?vy=ny` = formuläret) | – (ny i #931, epic #929) | alla | Live → **Fråga klassen**: lista per klass + skapa-formulär; Snabbval på Hem | – → 2 (Snabbval: 1) |
| Mattematchen `flikar.mattematchen` (`#/larare/mattematchen`) | Live och tävlingar → Mattematchen | admin | Live → Mattematchen + kort på Admin [C] | 2 → 2 |
| Klasser & elevkonton (förr `flikar.adminklasser`, `#/larare/admin/klasser`) | Admin → Klasser & elevkonton | admin | **Borta som flik i C:** skapa/döp om/ta bort klass = kort på Admin-sidan, elever/mynt/Klasscentret = Mina klasser → Elever. Adressen omdirigeras (§10) | 1 → C: 2 (Admin → kort) |
| Admin-sidan `flikar.admin` (`#/larare/admin`) | – (ny i C) | admin | **Admin** → kort: Skapa klass · Döp om klass · Ta bort klass · Lärarkonton · Säsong · Hitta rätt! · Mattematchen; underraden Översikt · Lärarkonton · Säsong [C] | – → 1 |
| Lärarkonton `flikar.konton` (`#/larare/konton`) | Admin → Lärarkonton | admin | Admin → Lärarkonton (kort och underflik) [C] | 2 → 2 |
| Säsong och tillägg `flikar.sasong` (`#/larare/admin/sasong`) | Admin → Säsong | admin | Admin → Säsong (kort och underflik) [C] | 2 → 2 |
| Hjälp och guide `flikar.hjalp` (`#/larare/hjalp`) | – (ny) | alla | Profilmenyn → Hjälp och guide: sju guider med 3–5 steg och direktlänkar [A: platshållare; F #808: guiderna, se §11] | – → 2 |

## 2. Toppmenyns ram

| Funktion | Var i dag | Vem | Var efter omgörningen | Klick i dag → efter |
| --- | --- | --- | --- | --- |
| "Inloggad som …" | Ruta i toppnaven (dold under 900 px) | alla | Profilmenyn: knapp med kontots namn ▾ → "Inloggad som …" [A] | 0 → 1 (namnet syns på knappen: 0) |
| Logga ut | Eget val sist i toppnaven | alla | Profilmenyn → Logga ut [A] | 1 → 2 |
| Admin (genväg) | Toppval Admin | admin | Toppval Admin + Profilmenyn → Admin (smala skärmar) [A] | 1 → 1 |
| Smal skärm | Flikarna scrollar i sidled | alla | ☰ Meny med samma val [A] | 1 → 2 |
| Lärarinloggningen (spärren) | `#/larare`, alla lärarsidor | – | Oförändrad; landar på Hem (eller sidan man ville till) [A] | – |
| "Det här kan bara admin göra." | Admin-route öppnad av årskurskonto | årskurs | Oförändrad | – |

## 3. Klassens sektioner (`CLASS_SECTIONS`)

I dag: klasslista till vänster, sektionsflikar till höger. Klasser (`#/larare/klasser`) visar Områden · Lägen per område · Synlighet · Fokusläge · Schack · Inloggning; Statistik visar Statistik; Admin → Klasser & elevkonton visar Elever · Klasscentret (+ skapa/döp om/ta bort).

Efter B (#804): Mina klasser = klassknappar överst (fler än 8 → sök + rullgardin) och fyra flikar (`MINA_FLIKAR` i `src/teacher-mina-val.js`). Sektionerna är oförändrade; Schack är en underflik i Hur går det? (`statistik.schack`).

Efter C (#805): Inloggning och Elever är samma kompakta elevtabell (`src/teacher-elever-tabell.js`); admin får fler val i den (§3.1). Admin → Klasser & elevkonton är borta; skapa/döp om/ta bort klass ligger på Admin-sidan (§9).

| Funktion | Var i dag | Vem | Var efter omgörningen | Klick i dag → efter |
| --- | --- | --- | --- | --- |
| Inloggning `sektioner.inloggning`: användarnamn, lösenord (Visa, Sätt nytt lösenord, Generera enkelt lösenord), Skriv ut inloggningskort (Markera alla/Avmarkera alla, Skriv ut) | Klasser → klass → Inloggning | alla (årskurs: användarnamnet låst) | Mina klasser → **Elever**: kompakt tabell (Namn · Användarnamn · Lösenord Visa · ⋯ Byt lösenord), Skriv ut inloggningskort överst, sök [B, C] | 2 → 2 (se §3.1) |
| Elever `sektioner.elever`: elevkonton, namn/avatar, +10/+50/Ge mynt, Ta ur klassen, Ta bort konto, Förbered konton/Generera alla/Skapa N konton/Kopiera alla, Lägg till valda | Admin → Klasser & elevkonton → klass → Elever | admin | Mina klasser → **Elever** (admin): samma tabell + Mynt (Visa) och i ⋯ Ändra namn och avatar, Ge mynt, Ta ur klassen, Ta bort konto; överst Ge hela klassen mynt och Lägg till elev (Skapa nya elevkonton / Lägg till befintliga) [B, C] | 3 → 2 (se §3.1) |
| Områden `sektioner.omraden`: tilldela arbetsområden (Spara områden, Rensa – visa allt) | Klasser → klass → Områden | alla | Mina klasser → Vad eleverna ser → **1. Områden** (hela namn) [B] | 2 → 2 |
| Lägen per område `sektioner.lagen`: dölj övningslägen (Visa alla, Spara lägen per område) | Klasser → klass → Lägen per område | alla | Mina klasser → Vad eleverna ser → **3. Avancerat** (ihopfällt) [B] | 2 → 3 |
| Synlighet `sektioner.synlighet`: moduler på/av (Spara moduler, Visa alla); byar (Spara byar, Dölj för alla andra klasser, Visa för alla) bara admin | Klasser → klass → Synlighet | alla (byar: admin) | Mina klasser → Vad eleverna ser → **2. Delar i elevernas meny** [B] | 2 → 2 |
| Fokusläge `sektioner.fokus`: Lås klassen (mål, sluttid, vad eleven får göra efter inlämning #788), +N min, Lås upp nu | Klasser → klass → Fokusläge | alla | Mina klasser → **Fokusläge** [B] | 2 → 2 |
| Schack `sektioner.schack`: Slå på/Stäng av schack, pågående partier (Titta = åskådarläge, Avsluta partiet), topplistan (Dölj/Visa för eleverna, Nollställ topplistan), statistik | Klasser → klass → Schack | alla | Flyttad till statistikens underflik `statistik.schack` (se §4) [B] | 2 → 2 |
| Klasscentret `sektioner.klasscenter`: vem får inreda (Alla får inreda, Spara), kassörer (Spara kassörer), Lägg från klasskassan, insamling med donatorer, pokaler, historik | Admin → Klasser & elevkonton → klass → Klasscentret | admin | Mina klasser → **Elever** (admin, under elevtabellen) [B, C] | 3 → 2 |
| Anpassningar per elev `sektioner.anpassningar` (#867, ny efter epic #802): Matchdagen på/av per elev, frågekällor, svarssätt, klocka, lugnt läge, paus, Återställ lagnamn, Spara | – (ny) | alla | Mina klasser → **Elever** → Anpassningar per elev (under tabellen) | – → 3 |
| Statistik `sektioner.statistik` (matrisen + underflikarna nedan) | Statistik → klass | alla | Mina klasser → **Hur går det?** [B] | 1 → 1 |
| Skapa en ny klass (+ N elevkonton) | Admin → Klasser & elevkonton → Skapa en ny klass | admin | Admin → kort **Skapa klass** (samma formulär och kontoeditor); landar sedan på klassens Elever med lösenorden kvar [C] | 2 → 2 |
| Döp om klass | Admin → Klasser & elevkonton → klass → Döp om (prompt) | admin | Admin → kort **Döp om klass** → namnfält + Spara namn per klass [C] | 3 → 3 |
| Ta bort klassen | Admin → Klasser & elevkonton → klass → Ta bort klassen (confirm) | admin | Admin → kort **Ta bort klass** → Ta bort… → bekräftelseruta på sidan [C] | 4 → 4 |
| Vald klass kommer ihåg (`?klass=&sektion=`) | Per sidläge i URL:en | alla | `?klass=` (id eller namn, t.ex. `4B`) + `&flik=` + `&del=` och klassen i `localStorage` (`pp:larare:klass`), gamla `?sektion=` leder till rätt flik [B] | – |
| Fokuslåset 🔒 på klasser med aktivt fokusläge | Klasslistan till vänster | alla | Klassknappen (rullgardinen: "🔒 4B") [B] | 0 → 0 |
| Veckoschema (#901, efter epic #802): Aktivera veckoschemat, raden om läget, veckan Mån–Fre, + Lägg till lektion (ämne, från, till, flera dagar), kort → Ändra / Ta bort, "välj" ämne när gissningen misslyckas | – (ny) | alla | Mina klasser → **Fokusläge** → sektionen Veckoschema längst ned (ingen ny flik); sparas direkt med Sparat ✓ | – → aktivera: 1 · lektion alla dagar: ≤ 6 |
| 📅 på klasser med aktiverat veckoschema (#901) | – (ny) | alla | Klassknappen efter 🔒 (rullgardinen: "🔒 📅 4B") | – → 0 |
| "Sparat ✓" per steg | – (bara rad vid Spara-knappen) | alla | Vad eleverna ser: stegets rubrik visar Sparat ✓ / Inte sparat än / Kunde inte spara [B] | – |

### 3.1 Elevtabellen i detalj (C, #805)

Klick räknas från en annan lärarsida med klassen vald: Mina klasser (1) → Elever (2). "B:" = medlemshanteraren efter #804.
Destruktiva val ligger bara i menyn ⋯ och bekräftas i en ruta under raden (aldrig `confirm()`), som specen kräver – därför
blir några adminval ett eller två klick längre än i B. Ge mynt till alla, som förut krävde ett klick per elev, blir mycket kortare.

| Funktion | Vem | B (#804) | Efter C | Klick B → C |
| --- | --- | --- | --- | --- |
| Se lösenordet | alla | rad → Inloggning (dialog) | Lösenord → **Visa** på raden (en läsning, bara den eleven) | 3 → 3 |
| Byt lösenord (Generera enkelt lösenord, Sätt nytt) | alla | rad → Inloggning → Spara | ⋯ → **Byt lösenord** (samma dialog) → Spara; okänt lösenord: Visa → Sätt nytt | 4 → 5 (okänt: 4 → 5) (längre: specen §3.4 lägger valet i menyn ⋯) |
| Byt användarnamn | admin | rad → Inloggning → Spara | ⋯ → Byt lösenord eller användarnamn → Spara | 4 → 5 (längre: specen §3.4 lägger valet i menyn ⋯) |
| Skriv ut inloggningskort | alla | knapp överst | knapp överst (oförändrad dialog) | 3 → 3 |
| Sök elev på namn | alla | – | sökfält överst (namn eller användarnamn) | – → 2 |
| Mynt per elev (saldo) | admin | syntes bara efter Ge | Mynt → **Visa** (en läsning, bara den eleven); efter Ge mynt syns nya saldot | – → 3 |
| Ge mynt (+10/+50/antal) | admin | Ge på raden | ⋯ → Ge mynt → Ge | 3 → 5 (längre: specen §3.4 lägger valet i menyn ⋯) |
| Ge hela klassen mynt | admin | – (ett Ge per elev) | knapp överst → antal → Ge → Ja, ge mynt | 3 × N → 5 |
| Ändra namn och avatar | admin | fält på raden → Spara | ⋯ → Ändra namn och avatar → Spara | 3 → 5 (längre: specen §3.4 lägger valet i menyn ⋯) |
| Ta ur klassen | admin | knapp på raden (utan bekräftelse) | ⋯ → Ta ur klassen → bekräfta | 3 → 5 (längre: specen §3.4 kräver menyn ⋯ och bekräftelse i en ruta) |
| Ta bort konto | admin | knapp på raden → `confirm()` | ⋯ → Ta bort konto → bekräfta | 4 → 5 (längre: specen §3.4 lägger valet i menyn ⋯) |
| Skapa nya elevkonton (Förbered konton, kontoeditorn, lösenordspanelen) | admin | Skapa nya elevkonton (fälld) → Förbered | Lägg till elev → Förbered (delen är öppen) | 4 → 4 |
| Lägg till befintliga elever (Lägg till valda) | admin | Lägg till befintliga (fälld) → Lägg till valda | Lägg till elev → Lägg till befintliga (fälld) → Lägg till valda | 4 → 5 (längre: Lägg till elev är en knapp för hela klassen, §3.4) |

Årskurslärare ser aldrig Mynt-kolumnen, Ge hela klassen mynt, Lägg till elev eller adminvalen i ⋯ (`menyFor(false)` i
`src/teacher-elever-val.js`, testat i `test/lararsida-elever-admin.test.js`). Reglerna spärrar dem ändå (`studentData`, `students`,
`classes` – `test/firestore-rules-roller-klasser-elever.test.js`).

## 4. Statistikens underflikar (`STATS_TABS`)

Alla ligger i dag under Statistik → klass → underflik, och efter B under Mina klasser → Hur går det? → underflik (samma tabeller, oförändrade). Senast valda underflik kommer ihåg (`lastStatsTab`, nu i `localStorage` `pp:larare:statsflik` + `&del=` i adressen, så även efter omladdning). Avstängd modul (Plugga, Läsresan, Ekvationsresan, Bråkresan, Schack) → underfliken nedtonad "· av"; klick visar "X är avstängd för 4B. Eleverna ser den inte. Slå på den under Vad eleverna ser" med länk dit, och statistiken/nivåerna står kvar under texten [B]. (Ekvationsresans och Bråkresans egna "avstängd"-rader med det gamla namnet "Synliga moduler" är ersatta av den gemensamma texten.)

| Funktion | Var i dag | Vem | Var efter omgörningen | Klick i dag → efter |
| --- | --- | --- | --- | --- |
| Ämnen `statistik.amnen`: stjärnmatris elever × områden, elevdetalj | Statistik → Ämnen | alla | Mina klasser → Hur går det? → Ämnen [B] | 2 → 2 |
| Per område `statistik.omraden`: klasstabell per ämne/område, frågekategorier | Statistik → Per område | alla | Hur går det? → Per område [B] | 2 → 2 |
| Läsresan `statistik.lasresan`: översikt, elevdetalj, Ändra nivå för klassen…, Spara nivå/Spara startnivå per elev, Ämnesläsning | Statistik → Läsresan | alla (pokalutdelning vid klassbyte: admin) | Hur går det? → Läsresan (nivåerna kvar här) [B] | 2 → 2 |
| Ekvationsresan `statistik.ekvationsresan`: översikt, räknegång, Ändra nivå för klassen…, Spara nivå | Statistik → Ekvationsresan | alla | Hur går det? → Ekvationsresan [B] | 2 → 2 |
| Prov `statistik.prov`: klassens provtillfällen + varje elevs prov över tid (tillfällets färggränser, #796) | Statistik → Prov | alla | Hur går det? → Prov [B] | 2 → 2 |
| Bråkresan `statistik.brakresan`: Översikt, Matris, Rekommendationer (Rekommendera, Avsluta/Ta bort), elevdetalj, Testa utmaningarna | Statistik → Bråkresan | alla | Hur går det? → Bråkresan [B] | 2 → 2 |
| Mattematchen `statistik.mattematchen`: välj period → klassens tabell | Statistik → Mattematchen | alla | Hur går det? → Mattematchen [B] | 2 → 2 |
| Live `statistik.live`: klassens Live-matcher + elevernas summa | Statistik → Live | alla | Hur går det? → Live [B] | 2 → 2 |
| Schack `statistik.schack`: Slå på/Stäng av schack, pågående partier (Titta = åskådarläge, Avsluta partiet), topplistan (Dölj/Visa för eleverna, Nollställ topplistan), statistik (förr sektionen `sektioner.schack`) | Klasser → klass → Schack | alla | Hur går det? → **Schack**; på/av även i Vad eleverna ser → 2 [B] | 2 → 2 |
| Matchdagen `statistik.matchdagen` (#869): en rad per elev med Matchdagen (speltid 7 dagar/totalt, matcher, andel rätt totalt och per källa, division, säsong, senast spelat); klick → senaste matcherna, veckolinje, lagnamn + Återställ lagnamn. Visas bara när någon elev i klassen har Matchdagen | – (ny) | alla | Hur går det? → **Matchdagen** [–] | – → 2 |
| Hitta rätt! (klassens statistik) | – (finns inte i dag) | – | **Ingen underflik i B:** det finns ingen statistik per klass för Hitta rätt! (topplistorna gäller hela skolan, #609). På/av ligger i Vad eleverna ser → 2 [B] | – |

## 5. Hem (dagens Översikt)

**Läget efter E (#807):** Hem (`src/teacher-hem.js`) ersätter översikten (`teacher-overview.js` borttagen). Läsningarna:
[`LARARSIDAN_HEM_LASNINGAR.md`](LARARSIDAN_HEM_LASNINGAR.md). Varje adress på Hem är en riktig lärar-route (inventeringstestet).

| Funktion | Var i dag | Vem | Var efter omgörningen | Klick i dag → efter |
| --- | --- | --- | --- | --- |
| Klasskort (elevantal, fokusläge på/av) | Översikt → Mina klasser | alla (årskurs: egna klasser) | Hem → Mina klasser: kompakta kort (namn, elever, fokusläge till hh:mm, "Jobbar med: …", "Övat den här veckan: 18 av 23"); klick → Mina klasser → Hur går det? [E] | 1 → 1 |
| Klasskortets snabbval Statistik | Översikt → kort → Statistik | alla | Klick på kortet → Hur går det? [E] | 1 → 1 |
| Klasskortets snabbval Fokusläge | Översikt → kort → Fokusläge | alla | Hem → Att göra "Fokusläge är på i 4A" → **Stäng av** (direkt); slå på: kortet → flik Fokusläge [E] | 1 → av: 1 · på: 2 |
| Klasskortets snabbval Inloggning | Översikt → kort → Inloggning | alla | Kortet → flik Elever; Kom igång steg 1 och "inte övat"-raden → Visa leder dit direkt [E] | 1 → 2 (Kom igång/Visa: 1) |
| Pågående Live → Öppna projektorvy | Översikt → Pågående Live | alla (årskurs: där en egen klass deltar) | Hem → Att göra: "Live-match pågår" / "väntar i lobbyn" → Öppna [E] | 1 → 1 |
| Skapa Live-match | Översikt | alla | Hem → Snabbval: Starta Live [E] | 1 → 1 |
| Kom igång (4 steg som bockas av, Gör det nu, Dölj) | – (nytt) | årskurs (aldrig admin) | Hem överst [E] | – |
| Att göra: prov att rätta → Rätta, öppet prov → Öppna, fokusläge → Stäng av, Live → Öppna, elever som inte övat på 2 veckor → Visa | – (nytt) | alla | Hem [E] | – → 1 |
| Snabbval: Välj områden åt en klass, Skapa nytt område, Skapa ett prov, Starta Live, Fråga klassen (#931) | – (nytt) | alla | Hem [E] | – → 1 |
| Dölj klass / Visa alla (testklasser) | – (nytt) | admin | Hem → Mina klasser (sparas per lärare i webbläsarens localStorage) [E] | – → 1 |
| Märket "Prov 18" (prov som väntar på rättning) | – (nytt) | alla | Toppmenyn → Prov [E] | – |

## 6. Material

| Funktion | Var i dag | Vem | Var efter omgörningen | Klick i dag → efter |
| --- | --- | --- | --- | --- |
| Ämnesflikar, Allt material / Mitt material, årskursfilter, sortering (Område/Årskurs) | Material → Plugga-material | alla | Material → Plugga-områden, oförändrad (`material.plugga`) [D #806] | 1 → 1 |
| Nytt ämne | Plugga-material | admin | Plugga-områden [D] | 1 → 1 |
| Skapa nytt område (guiden steg 1–4, AI-verkstad: Kopiera AI-prompt, Infoga exempel, Kontrollera, Spara) | Plugga-material | alla | Plugga-områden [D] | 2 → 2 |
| Använd (→ klassens Områden) | Plugga-material → rad | alla | Plugga-områden → rad (→ Mina klasser → Vad eleverna ser) [D] | 2 → 2 |
| Duplicera (egen kopia) | Plugga-material → rad | alla | Plugga-områden → rad [D] | 2 → 2 |
| Redigera (guiden) | Plugga-material → rad (eget material) | alla (admin: allt) | Plugga-områden → rad, ikonknapp med `title`/`aria-label` (med områdets namn) [D #806] | 2 → 2 |
| Granska innehållet / underrader: redigera, lägg till, ta bort frågor, par, texter, spann (Ångra) | Plugga-material → rad | alla (eget) | Plugga-områden → rad [D] | 2 → 2 |
| Lägg till innehåll (Kopiera AI-prompt för mer innehåll, Visa exempel, Kontrollera, Lägg till i området) | Plugga-material → rad | alla (eget) | Plugga-områden → rad [D] | 2 → 2 |
| Skapa ämnestexter (Kopiera AI-prompt, Kontrollera, Förhandsgranska, Spara) | Plugga-material → rad | alla (eget) | Plugga-områden → rad [D] | 2 → 2 |
| Ta bort område (med bekräftelse) | Plugga-material → rad | alla (eget) | Plugga-områden → rad [D] | 2 → 2 |
| Bråkresan testläge `material.brakresan`: Granska med facit, Spela som elev, Kontrollera, Visa hjälp, Ny variant | Material → Bråkresan | alla | Material → Bråkresan (`material.brakresan`) [D #806] | 2 → 2 |
| Hitta rätt! `material.hitta-ratt`: Färdiga områden (Visa innehåll, Provspela, Duplicera till Mina områden), Mina områden (Redigera, Provspela, Duplicera, Skapa nytt), redigeraren (kartval, platssök i OpenStreetMap, bilder: Sök bild online/Ladda upp egen, frågor, Spara, Radera), provspel `?prov=` | Material → Hitta rätt! | admin | Material → Hitta rätt! (`material.hitta-ratt`, `?prov=` som förut) [D #806] | 2 → 2 |
| Läsresan: texter per nivå `material.lasresan` | – (lärarvy saknas) | – | Material → Läsresan: förklaring, nivåtabell och länk till nivåerna (Mina klasser → Hur går det? → Läsresan) [D #806] | – |
| Ekvationsresan: prova som lärare `material.ekvationsresan` | – (testläge saknas) | alla | Material → Ekvationsresan: nytt testläge på vald nivå, samma spelvy i ett minneslager, inget sparas [D #806] | – → 2 |
| Schack: prova mot datorn `material.schack` | – (testläge saknas) | alla | Material → Schack: nivåval och parti mot datorn, bara lokalt pågående parti, inga mynt/räknare [D #806] | – → 2 |

## 7. Prov

| Funktion | Var i dag | Vem | Var efter omgörningen | Klick i dag → efter |
| --- | --- | --- | --- | --- |
| Nytt prov, Redigera, Kör i klass, Kopiera (kollegors prov), Radera | Prov → Mina prov | alla (årskurs: ändrar egna) | Prov → Mina prov [E: "Att rätta" överst] | 1 → 1 |
| Redigeraren: Lägg till fråga (alla frågetyper), avsnitt, Flytta till…, Hämta från område, Skapa med AI (Kopiera prompten, Granska, Lägg till i provet), Förhandsvisa som elev, Skriv ut, Spara provet, inställningar (stavfel, färggränser #759, fråga om körda tillfällen #796), vad eleven får göra efter inlämning (#788) | Prov → Mina prov → prov | alla | Oförändrad | 2 → 2 |
| Provtillfällen: Öppna (nu/senare), Stäng, Öppna igen, Radera, Extra tid och anpassningar, Omprov, Kör ett prov i klass, Vidare (efter inlämning, #788), Uppdatera nu | Prov → Provtillfällen | alla | Prov → Provtillfällen | 2 → 2 |
| Översikt/Resultat för ett tillfälle (`#/larare/prov/tillfalle?t=`), fördjupad statistik och utskrift (#747) | Provtillfällen → Översikt | alla | Oförändrad | 3 → 3 |
| Rätta (`#/larare/prov/ratta?t=`): per fråga/per elev, Rätta alla automatiska frågor, halvpoäng, Lämna tillbaka, Avbryt, färggränser i efterhand (#796), pluggmynt vid återlämning (#746) | Provtillfällen → Rätta | alla | Prov → Att rätta → Rätta [E] (gamla vägen kvar) | 3 → slut: 2 |
| Märket "Prov 18" (prov som väntar på rättning) | – (nytt) | alla | Toppmenyn Prov [E, bara om räknarna är billiga] | – |

## 8. Live och Mattematchen

| Funktion | Var i dag | Vem | Var efter omgörningen | Klick i dag → efter |
| --- | --- | --- | --- | --- |
| Skapa lobby (Klassmatchen, Snilleblixten, Guldrushen, Datakuppen, Trollkarlen …), belöningar, Ändra nämnare | Live och tävlingar → Live | alla (motståndare valfri, en egen klass måste delta) | Live | 1 → 1 |
| Aktiva matcher: Öppna projektorvy (`?id=`), Radera; historik (← Till Live) | Live | alla | Live | 1 → 1 |
| Mattematchen: Skapa Mattematch, Spara ändringar, start/paus/avsluta, Nollställ tävlingen, resultat (Uppdatera) | Live och tävlingar → Mattematchen | admin | Live → Mattematchen + kort på Admin [C] | 2 → 2 |

## 9. Admin

| Funktion | Var i dag | Vem | Var efter omgörningen | Klick i dag → efter |
| --- | --- | --- | --- | --- |
| Lärarkonton: Nytt konto (klasser, Skapa ett lösenord åt mig), Hantera, Byt lösenord, Gör till admin/årskurskonto, Aktivera/Stäng av kontot, Radera kontot | Admin → Lärarkonton | admin | Admin → Lärarkonton (kort) [C] | 2 → 2 |
| Säsong: Sommar/Höst, Halloween på/av, slutdatum (Förval: 2 nov 23.59), Spara (Ja, ändra för alla) | Admin → Säsong | admin | Admin → Säsong (kort) [C] | 2 → 2 |
| Klasser och elevkonton (skapa/döp om/ta bort klass) | Admin → Klasser & elevkonton | admin | Admin → korten Skapa klass · Döp om klass · Ta bort klass (panel under korten, `?verktyg=`) [C] | 1 → 2 |
| Elever, mynt och Klasscentret för en klass | Admin → Klasser & elevkonton → klass | admin | Mina klasser → Elever (§3, §3.1); Admin-sidan länkar dit [C] | 3 → 2 |
| Hitta rätt! (paket och bilder), Mattematchen | Material resp. Live | admin | Kort på Admin + kvar i Material/Live [C] | 2 → 2 |

## 10. Gamla adresser (DEL 7)

Kartan ligger på ett ställe: `TEACHER_REDIRECTS` i [`src/teacher-shared.js`](../src/teacher-shared.js). `app.js` slår upp den
i `router()` innan rutten väljs (`location.replace`, så bakåtknappen inte studsar). Parametrar följer med (`?prov=`, `?klass=` …).
Ett mål som är samma route betyder "dagens sida är fortfarande platsen" – B–D byter bara målet när den nya platsen finns.

| Gammal | Ny (planerad) | Mål efter #803 |
| --- | --- | --- |
| `#/larare/oversikt` (och `#/larare`) | Hem | `#/larare/hem` |
| `#/larare/klasser` | Mina klasser → Vad eleverna ser | `#/larare/mina-klasser?flik=ser` (B) |
| `#/larare/statistik` (och `#/larare/klass`) | Mina klasser → Hur går det? | `#/larare/mina-klasser?flik=hur` (B) |
| `#/larare/admin/klasser` | Admin, och för en vald klass Mina klasser → Elever | `#/larare/admin`; med `?klass=` → `#/larare/mina-klasser?flik=elever&klass=…` (C) |
| `#/larare/innehall` (och `#/larare/prompter`) | Material → Plugga-områden | `#/larare/material?flik=plugga` (#806) |
| `#/larare/brakresan` | Material → Bråkresan | `#/larare/material?flik=brakresan` (#806) |
| `#/larare/hitta-ratt` | Material → Hitta rätt! (`?prov=` fungerar som förut) | `#/larare/material?flik=hitta-ratt` (#806; `?prov=`, `?vy=` följer med) |
| `#/larare/elever` | Mina klasser | `#/larare/mina-klasser?flik=elever` (B) |

Gamla `?sektion=` följer med och väljer fliken: omraden/lagen/synlighet → Vad eleverna ser, fokus → Fokusläge,
inloggning/elever/klasscenter → Elever, statistik → Hur går det?, schack → Hur går det? → Schack (`SEKTION_TILL_FLIK`).

## 11. Hjälp (F, #808)

Hjälptexter och guider är nya – ingen gammal funktion flyttas, så "Var i dag" är "–". Texterna står i `MINA_FLIKAR` (`hjalp`,
`hjalpAdmin`), `MATERIAL_FLIKAR` (`hint`) och guiderna i `src/teacher-hjalp-guider.js`; `test/lararsida-hjalp.test.js` kräver att
varje länk pekar på en riktig route, flik och underflik och inte på en gammal adress.

| Funktion | Var i dag | Vem | Var efter omgörningen | Klick i dag → efter |
| --- | --- | --- | --- | --- |
| Hjälptext överst i varje flik i Mina klasser (Hur går det? · Vad eleverna ser · Fokusläge · Elever; admin har egen text för Elever) | – (nytt) | alla | Överst i fliken: hopfällbar ruta "Hjälp" (1–2 meningar, länkar till rätt flik); valet sparas per ruta i `localStorage` (`pp:larare:hjalp:mina-<flik>`) [F] | – → 0 (syns direkt) |
| Hjälptext överst i varje underflik i Material | Raden "var ändrar jag klassens inställningar" (D) | alla (Hitta rätt!: admin) | Samma hopfällbara ruta (`pp:larare:hjalp:material-<flik>`); texten säger vad fliken är till och var klassinställningarna finns [F] | 0 → 0 |
| Hjälp och guide: Kom igång med en ny klass | – (nytt) | alla (steg 1 olika för admin och årskurs) | Profilmenyn → Hjälp och guide → guiden; länkar till Admin → Skapa klass (admin), Mina klasser → Elever, Vad eleverna ser [F] | – → 2 |
| Hjälp och guide: Välj vad eleverna ser · Fokusläge · Veckoschema (#901) · Ändra elevernas nivåer | – (nytt) | alla | Guiderna; länkar direkt till `?flik=ser|fokus` och `?flik=hur&del=lasresan|ekvationsresan` [F] | – → 2 |
| Hjälp och guide: Skapa ett område med AI · Gör ett prov och rätta det · Starta Live | – (nytt) | alla (Mattematchen-steget: admin) | Guiderna; länkar till Material → Plugga-områden, Prov (Nytt prov, Provtillfällen, Att rätta), Live [F] | – → 2 |

## 12. Att veta (rapport)

- **Klick i #803:** Klassinställningar (dagens Klasser) är ett klick längre bort i toppmenyn (Mina klasser → Klassinställningar),
  eftersom Mina klasser öppnar statistiken som blir "Hur går det?" i B. Från Hem är Fokusläge och Inloggning fortfarande ett klick
  (klasskortens snabbval). Logga ut är ett klick längre bort (profilmenyn) – det är det specen ber om.
- **Funktioner som inte passar perfekt:** inga borttagna. Lägen per område hamnar i ett ihopfällt steg (ett klick till), Schack
  får sin statistik i Hur går det? men på/av ligger kvar i Vad eleverna ser.
- **Iakttagelse:** schackets lärarsektion sa "Inga pluggmynt delas ut för schack", men sedan #798 ger första vinsten mot datorn
  mynt. **Rättat i B:** texten säger nu vad som ger mynt (första vinsten mot varje datornivå, lektionerna, pusslen – inte kompispartier).
- **B (#804):** Hitta rätt! får ingen underflik i Hur går det? – det finns ingen klassstatistik för den. Admin ser Elever (hela
  medlemshanteraren) i stället för Inloggning under fliken Elever, eftersom den redan har allt Inloggning har; två listor med samma
  elever under varandra vore förvirrande. Hem-kortens länkar (`#/larare/klasser?…&sektion=…`, `#/larare/statistik?…`) leder via
  omdirigeringen till rätt flik; E skriver om Hem.
- **F (#808):** Hjälptexterna och guiderna är nya och läser inget. Hjälprutan är öppen som standard och sparar bara "hopfälld" i `localStorage` (fungerar utan lagring). Platshållarsidan från A är ersatt; hjälplänkarna från B pekar nu direkt på `?flik=` och `&del=`, inte via omdirigeringar.
- **E (#807):** Översiktens tre snabbval per klasskort blev ett klick på kortet (Hur går det?) – Fokusläge och Inloggning är ett
  klick längre bort därifrån (kortet → fliken), men att **stänga av** ett fokusläge går direkt i Att göra, och Kom igång/Visa leder
  direkt till Elever. "Skapa nytt område" leder till Material → Plugga-områden (`#/larare/material?flik=plugga`, knappen Skapa nytt där);
  guiden öppnas inte direkt (Materialsidan är D:s, #806). Räknarna, läsningarna och deployen: `LARARSIDAN_HEM_LASNINGAR.md`.
- **C (#805):** Elever är en kompakt tabell med menyn ⋯ och Admin en sida med kort. Lösenord och mynt hämtas först när läraren
  klickar Visa (ett dokument för just den eleven) – inga nya läsningar när fliken öppnas. Admin-sidan läser inget när den öppnas;
  klasserna läses först när ett klassverktyg öppnas och elevkontona bara för Skapa klass (förra sidan läste båda direkt).
  "Ge hela klassen mynt" är nytt: samma `addCoins` som per elev, en elev i taget. Döp om och Ta bort klass använder fält och
  bekräftelseruta på sidan i stället för `prompt()`/`confirm()`. `#/larare/admin/klasser` omdirigeras till Admin, eller med
  `?klass=` till Mina klasser → Elever. Adminval i elevtabellen blir ett–två klick längre (menyn ⋯ + bekräftelse, som specen
  kräver) – se §3.1. Master-Detail-vyn (`teacher-classes-page/-master/-detail.js`) är borttagen; dess delar lever vidare i
  elevtabellen och Admin-sidan.

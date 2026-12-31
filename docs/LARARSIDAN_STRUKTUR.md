# Lärarsidan – struktur och synlighet efter roll

> **Ändrat i #994 (epic #985):** toppmenyn är ersatt av en vänstermeny (`src/larare-ram/`), klassen väljs i den, och sidorna har nya
> adresser. Menyn och adresserna som gäller står i [`LARARSIDAN_INVENTERING.md`](LARARSIDAN_INVENTERING.md) §2 och §8.
>
> **Ändrat i #996:** Hem och sidorna under Undervisning har det nya utseendet (`src/larare-undervisning/`, byggstenarna i
> `src/larare-ui/`). Hem har fem snabbval i stället för fyra, och klasserna är rader i stället för kort. Avsnittet om Hem nedan
> är uppdaterat.
>
> **Ändrat i #997:** Material, Admin och Hjälp och guide har det nya utseendet. Avsnitten om dem nedan är uppdaterade. Resten
> av dokumentet beskriver delarna på sidorna och gäller fortfarande.
>
> **Ändrat i #998:** menyn har sökningen "Vad vill du göra?" överst (Ctrl+K). Allt den hittar står i `src/larare-ram/sok-funktioner.js`,
> och överst i filen står hur man lägger till en rad. Valen står i inventeringen, 62–70.

Så är lärarsidan byggd efter omgörningen i epic #802 (Lärarsidan – enklare struktur; spec
[`UTVECKLINGSUPPDRAG_LARARSIDA_STRUKTUR.md`](UTVECKLINGSUPPDRAG_LARARSIDA_STRUKTUR.md)), ovanpå rollerna från epic #676
(Lärarkonton, #679). Funktionerna är **flyttade, inte ändrade**: behörigheten avgörs av Firestore-reglerna och Cloud
Functions (#678, [`BEHORIGHETER.md`](BEHORIGHETER.md)); gränssnittet döljer bara det kontot inte får använda.
Var varje enskild funktion hamnade står i [`LARARSIDAN_INVENTERING.md`](LARARSIDAN_INVENTERING.md); Hems läsningar i
[`LARARSIDAN_HEM_LASNINGAR.md`](LARARSIDAN_HEM_LASNINGAR.md).

## Toppmenyn och profilmenyn

Fem val för alla lärare och ett för admin (`TEACHER_GROUPS` och `TEACHER_TABS` i `src/teacher-shared.js`):

| Val | Adress | Innehåll | Admin | Årskurs |
| --- | --- | --- | --- | --- |
| **Hem** | `#/larare/hem` | Kom igång, Att göra, Snabbval, Mina klasser | ✓ | ✓ (Kom igång bara för årskurs) |
| **Mina klasser** | `#/larare/mina-klasser` | Klassväljare + fliken Hur går det? · Vad eleverna ser · Fokusläge · Elever | ✓ alla klasser | ✓ bara egna klasser |
| **Material** | `#/larare/material?flik=…` | Plugga-områden · Läsresan · Ekvationsresan · Bråkresan · Hitta rätt! · Schack | ✓ | ✓ utom Hitta rätt! |
| **Prov** | `#/larare/prov` | Mina prov (med Att rätta överst) · Provtillfällen | ✓ ändrar alla prov | ✓ ändrar bara egna, kopierar andras |
| **Live** | `#/larare/live` | Skapa Live-match, pågående matcher, historik · Mattematchen (admin) | ✓ | ✓ (Mattematchen dold) |
| **Admin** | `#/larare/admin/klasser` | Tre sidor i menyn: Klasser (skapa, döp om, ta bort) · Lärarkonton · Säsong. Korten är borta: Hitta rätt! ligger under Material och Mattematchen under Undervisning | ✓ | dold helt |

- **Profilmenyn** (kontots namn ▾ längst till höger): "Inloggad som …", **Hjälp och guide** (`#/larare/hjalp`), för admin
  också Admin och sist **Logga ut**. På smala skärmar fäller ☰ ut samma val som toppmenyn.
- **Märket på Prov** ("Prov 18"): antalet inlämnade prov som väntar på rättning i lärarens klasser. Samma siffror står i
  rutan **Att rätta** överst på Prov → Mina prov och som rader under Att göra på Hem. Räknaren skrivs på provtillfället
  (`rattStatus`, `attRatta`) och räknas ned när man rättar och lämnar tillbaka – se `LARARSIDAN_HEM_LASNINGAR.md`.
- Inloggning landar på Hem (eller på den lärarsida man försökte öppna). Rubriken på varje sida visar sidans namn.
- En admin-sida som öppnas direkt av ett årskurskonto visar "Det här kan bara admin göra." Nekar servern något visas
  samma besked i stället för ett tekniskt fel (`errText` i `teacher-shared.js`).

## Hem (`src/teacher-hem.js`, #807)

Svarar på "vad behöver jag göra, och hur går det?":

- **Kom igång** (bara årskurslärare): fyra steg som bockas av automatiskt, "Gör det nu" per steg, Dölj sparas i `localStorage`.
- **Att göra**: prov att rätta (→ Rätta), öppna prov (→ Öppna), fokusläge på (→ Stäng av), Live som pågår (→ Öppna),
  elever som inte övat på två veckor (→ Visa). Annars "Inget att göra just nu".
- **Snabbval**: Ny läxa · Nytt prov · Starta Live · Ny fråga · Fokusläge (#996).
- **Klasserna**: en rad per klass (elever, fokusläge, "Jobbar med …", "Övat den här veckan") med knappen *Hur går det?*. Raden
  själv öppnar mer om klassen till höger. Admin kan dölja testklasser i ⋯ (sparas per lärare i `localStorage`).

## Klassen (`src/teacher-mina-klasser.js`, #804, ombyggd i #995)

Fem sidor i menyn. Klassen väljs bara i menyn (🔒 på klasser med fokusläge på, 📅 med aktiverat veckoschema). Sidorna står i
`KLASS_SIDOR` (`src/teacher-mina-val.js`), och varje sida är en modul i `src/larare-klassen/` som laddas med `import()`:
`sidan(vy)` lämnar `{ el, visa, stada }`. `stada` stänger lyssnarna när man byter sida eller klass. Adressen är
`#/larare/klassen/<sida>?klass=<id eller namn>[&del=<val>][&oppen=<spel eller del>][&elev=<id>]`, så bakåtknappen stänger det man öppnat.

| Sida | Innehåll | Sektioner (`CLASS_SECTIONS`) | Modul |
| --- | --- | --- | --- |
| **Hur går det?** `klassen/hur` | Bara resultat. Det som sticker ut överst, sedan Ämnen, Per område, Prov eller ett spel i rullgardinen. Avstängda spel ligger sist och kan slås på här. | `statistik` (`STATS_TABS`) | `hur.js` |
| **Elever** `klassen/elever` | Listan över hela bredden. Klick på en elev öppnar panelen till höger: nivåer, Matchdagen, Bråkresan. *Hela klassen* och *Välj alla* ovanför listan. | `inloggning` (årskurs) eller `elever` (admin), `anpassningar` | `elever.js` |
| **Vad eleverna ser** `klassen/ser` | *Områden* (visas först, med *Dölj övningslägen* ihopfällt) och *Spel och delar*: en rad med reglage per spel, inställningarna i panelen till höger, byarna ihopfällda (admin). | `omraden`, `synlighet`, `lagen` | `ser.js` |
| **Schema och fokus** `klassen/schema` | Fokusläget överst med vad som gäller just nu, veckoschemat under. En lektion öppnas i panelen till höger. | `fokus` | `schema.js` |
| **Klasscentret** `klassen/klasscentret` | Bara admin: *Pokaler*, *Insamling och kassa*, *Rummet*. | `klasscenter` | `klasscentret.js` |

Reglage sparas direkt ("Sparat ✓") och hoppar tillbaka om det blir fel. Listor och formulär har Spara, och en rad säger att det finns
ändringar som inte är sparade; då frågar sidan innan man går vidare (`src/larare-ram/vakt.js`). Farliga val bekräftas i sidan, aldrig med
`confirm()`. Utseendet kommer från byggstenarna i `src/larare-ui/`.

### Veckoschema på sidan Schema och fokus (`src/teacher-class-schema.js`, #901)

Ligger under fokusläget (docs/VECKOSCHEMA.md). Överst reglaget **Aktivera veckoschemat** (alltid synlig, ett klick). Utan lektioner syns bara reglaget och
**+ Lägg till lektion**. Med lektioner syns raden om läget ("Nu: NO till 10.00 – eleverna ser NO." / "Ingen lektion just nu …" /
"Schemat är inte aktiverat …"), veckan (fem kolumner Mån–Fre; en lista per dag när sektionen är smal; blekare när schemat
inte är aktiverat) och knappen. Klick på ett lektionskort öppnar lektionen i panelen till höger (Spara / **Ta bort**).
**+ Lägg till lektion** öppnar samma panel: Ämne, Från, Till och Dagar (fem kryssrutor, alla förbockade) – "Matte 8.20–9.00 alla dagar" på en gång. En krock
nekas: "Lektionen krockar med NO 9.00–10.00 på måndag." Allt sparas direkt ("Sparat ✓", fel via `errText`), en skrivning
per ändring (`src/data-class-schema.js`). Vilket ämne modulerna hör till gissas; bara när gissningen misslyckas står det
"Vi vet inte vilket ämne **Läsresan** hör till – välj", annars finns valet i en ihopfälld länk längst ned. Ren logik i
`src/klass-schema-larare.js` (test: `test/klass-schema-larare.test.mjs`); allt laddas med `import()` (bootgrafen oförändrad).

### Elever och menyn ⋯ (`src/teacher-elever-tabell.js`, #805)

En rad per elev: namn, användarnamn, lösenord (**Visa** hämtar just den elevens lösenord), senast inloggad och – bara admin –
mynt (**Visa**). Överst: sökfält, **Skriv ut inloggningskort** och för admin **Lägg till elev** och **Ge hela klassen mynt**.
Allt som ändrar något ligger i menyn ⋯ på raden och bekräftas i en ruta under raden (aldrig `confirm()`):

| Val i ⋯ | Årskurs | Admin |
| --- | --- | --- |
| Byt lösenord (Generera enkelt lösenord, Sätt nytt) | ✓ (användarnamnet låst) | ✓ (+ byt användarnamn) |
| Ge mynt, Ändra namn och avatar, Ta ur klassen, Ta bort konto | – | ✓ |

Valen byggs av `menyFor(admin)` i `src/teacher-elever-val.js`; reglerna spärrar dem ändå (test i
`test/lararsida-elever-admin.test.js` och `test/firestore-rules-roller-klasser-elever.test.js`).

### Anpassningar per elev (`src/matchdagen/larare/md-anpassningar*.js`, #867)

Sektionen `anpassningar` i elevlistan, för båda rollerna. Listan har en kolumn med
**Matchdagen på/av** (ur `classes/{id}.elevModuler`, ingen extra läsning). Klick på en elev öppnar panelen
till höger (en åt gången) som läser elevens `matchdagenInst/{uid}` (EN getDoc) och biblioteket (en gång per sida):

- **Matchdagen** på/av för just den eleven – syns under Öva i elevens meny, aldrig för klasskamraterna.
- **Frågekällor:** Plugga-områden (kryssrutor per ämne bland områdena med quiz eller par; klassens tilldelade och
  redan valda överst, de ämnena utfällda), multiplikationstabellerna 0–10 och Räkna-områden (områden med generator).
- **Svarssätt** (flerval standard / skriv själv), **Klocka på frågorna** (av standard / 30 / 60 s), **Lugnt läge**,
  **Påminnelse om paus** (av / 30 / 45 / 60 min, standard 60) och **Återställ lagnamn** (avstängd tills eleven har
  ett lag, Etapp 1c).
- Reglagen och svarssättet sparas direkt, områden och tabeller har **Spara**. `elevModuler` och `matchdagenInst/{uid}` skrivs i EN batch.

**Hela klassen (#876):** knappen *Hela klassen* ovanför listan öppnar samma panel för klassen: Matchdagen på/av
för alla klassens elever (`enabledModules`, samma som i Vad eleverna ser) och klassens inställningar
(`classes/{id}.matchdagenInst`, ingen läsning – klassdokumentet), som gäller elever utan egna. Elevens panel säger
om eleven följer klassen eller har egna (knappen *Följ klassens inställningar* raderar de egna); Spara utan ändring
skriver bara på/av. **Välj alla:** en kryssruta per elev, *Välj alla*/*Avmarkera alla* och *Slå på/av för valda*
(EN skrivning av `elevModuler`).

Datamodellen: `docs/DATAMODELL.md` (Matchdagen), behörigheterna: `docs/BEHORIGHETER.md` (`matchdagenInst`, `classes`).

## Admin (`src/teacher-admin.js`, #805, #997)

Tre sidor i menyn, bara för admin:

- **Klasser** (`#/larare/admin/klasser`): en rad per klass, med *Döp om* och *Ta bort* i ⋯. Klassens namn leder till Klassen → Elever.
  *Skapa klass* är en egen sida (`?vy=ny`) och landar på klassens Elever med lösenorden kvar att skriva ut.
- **Lärarkonton** (`#/larare/konton`, `src/teacher-accounts.js`): listan med kontot öppet till höger (`?konto=`), *Nytt konto* på en
  egen sida (`?vy=ny`).
- **Säsong** (`#/larare/admin/sasong`, `src/teacher-season.js`): Sommar · Höst · Vinter, och en del per tillägg i registret (Halloween,
  Jul) med På/Av och slutdatum eller "Inget slutdatum". Förhandsvisningen ritar valt läge, och med Jul under Sommar eller Höst visas
  "Tips: Vinter passar ihop med Jul." Sparas efter bekräftelsen "Ja, ändra för alla" (se [SASONGER.md](SASONGER.md)).

Det som är gemensamt för sidorna under Material och Admin ligger i `src/larare-material/`: `sida.js` (skalet och rubriken), `vakt.js`
(frågan om osparade ändringar) och stilmallarna.

## Material (#806, #997)

**Plugga-områden** (`#/larare/material/plugga`, `src/teacher-content.js`): en lista per ämne med *Använd* och *Duplicera* på raden och
resten i ⋯. Ett eget område öppnas till höger (`&omrade=`) med innehållet i hopfällda delar. Guiden är en egen sida (`&vy=ny`,
`&vy=redigera&omrade=`). Årskurslärare ändrar bara sitt eget material.

**Spel och resor** (`#/larare/material/spel`): en lista med spelen i `src/teacher-material-flikar.js`, och varje spel på en egen sida:

| `?flik=` | Innehåll | Admin | Årskurs |
| --- | --- | --- | --- |
| `lasresan` Läsresan | Förklaring, nivåtabell och länkar till nivåerna (Klassen → Elever och Vad eleverna ser → Läsresan) | ✓ | ✓ |
| `ekvationsresan` Ekvationsresan | Testläge: spelvyn på vald nivå, inget sparas | ✓ | ✓ |
| `brakresan` Bråkresan | Testläge med facit, inget sparas | ✓ | ✓ |
| `hitta-ratt` Hitta rätt! | Kartområden och bilder (`?prov=` är kvar som helskärmsvy) | ✓ | dold |
| `schack` Schack | Prova mot datorn, inga mynt eller serveranrop | ✓ | ✓ |

## Prov och Live

- **Prov** (`#/larare/prov`, [`PROV.md`](PROV.md)): *Mina prov* med rutan **Att rätta** överst (visas bara när något väntar) och
  *Provtillfällen* (`#/larare/prov/tillfallen`). Översikt, rättning och utskrift för ett tillfälle har egna adresser
  (`#/larare/prov/tillfalle?t=`, `#/larare/prov/ratta?t=`).
- **Live** (`#/larare/live`): skapa lobby, belöningar, pågående matcher, projektorvy (`?id=`). **Mattematchen**
  (`#/larare/mattematchen`) är bara admin och är en egen rad i menyn under Undervisning.

## Hjälp (`#808`)

- **Hjälptexter**: varje sida under Klassen (`hjalp` / `hjalpAdmin` i `KLASS_SIDOR`, bakom ett **?**) och varje underflik i Material utom Plugga-områden (`hint` i
  `MATERIAL_FLIKAR`; utan `hint` visas ingen text, #814) har en kort hjälptext (1–2 meningar) överst. I Material står den alltid framme (`src/teacher-material.js`, val 52 i inventeringen).
  Under Klassen ritas rutan av `hjalpRuta` i `src/teacher-hjalptext.js`; den kan fällas ihop och valet sparas per ruta i `localStorage` (`pp:larare:hjalp:<ruta>`, i `try/catch` – utan lagring är rutan öppen).
- **Hjälp och guide** (`#/larare/hjalp`, profilmenyn; `src/teacher-hjalp.js`): åtta korta guider med 3–5 steg (Kom igång med en
  ny klass · Välj vad eleverna ser · Fokusläge · Veckoschema · Skapa ett område med AI · Gör ett prov och rätta det · Starta Live · Ändra
  elevernas nivåer i Läsresan och Ekvationsresan). Guiderna är data i `src/teacher-hjalp-guider.js`; varje steg länkar direkt
  till rätt flik (`?flik=`, `&del=`), aldrig via en gammal adress. Varje guide är hopfälld och öppnas för sig (`?guide=<key>`). Steg för admin (`roll: "admin"`) visas bara för admin.
  Sidan gör inga läsningar.

## Gamla adresser

`TEACHER_REDIRECTS` i `src/teacher-shared.js` är EN karta; `router()` i `src/app.js` slår upp den (`location.replace`, så
bakåtknappen inte studsar). Parametrar följer med (`?prov=`, `?klass=` …); gamla `?sektion=` väljer rätt flik.

| Gammal | Ny |
| --- | --- |
| `#/larare`, `#/larare/oversikt` | `#/larare/hem` |
| `#/larare/klasser` | `#/larare/mina-klasser?flik=ser` |
| `#/larare/statistik`, `#/larare/klass` | `#/larare/mina-klasser?flik=hur` |
| `#/larare/elever` | `#/larare/mina-klasser?flik=elever` |
| `#/larare/admin` | `#/larare/admin/klasser`; med `?verktyg=skapa` → `#/larare/admin/klasser?vy=ny` |
| `#/larare/admin/klasser?klass=` | `#/larare/klassen/elever?klass=` (utan `?klass=` är det sidan Klasser) |
| `#/larare/innehall`, `#/larare/prompter` | `#/larare/material?flik=plugga` |
| `#/larare/brakresan` | `#/larare/material?flik=brakresan` |
| `#/larare/hitta-ratt` | `#/larare/material?flik=hitta-ratt` |

Nya länkar i koden ska peka på den nya adressen direkt (`test/lararsida-lankar.test.js`, `test/lararsida-hjalp.test.js`).

## Var ska en ny flik eller sektion placeras?

1. **Ny sida** → en rad i `TEACHER_TABS` (`group` = Hem, Mina klasser, Material, Prov, Live eller Admin; `admin: true` om bara admin).
   Ladda sidan med `import()` – aldrig statiskt i bootgrafen (#271).
2. **Ny sida under Klassen** → `KLASS_SIDOR` (med `hjalp`) och en modul i `src/larare-klassen/`; **ny sektion** → `CLASS_SECTIONS`; **ny statistikflik** → `STATS_TABS`
   (blir ett val i Hur går det?). **Ny Materialflik** → `MATERIAL_FLIKAR` (med `hint`).
3. **Placeringskartan** `PLACERING` i `src/teacher-struktur.js` ska ha en rad för den (roll, var den ligger, vilken del som flyttade
   den) och raden ska stå i [`LARARSIDAN_INVENTERING.md`](LARARSIDAN_INVENTERING.md). **Inventeringstestet**
   (`test/lararsida-inventering.test.js`) blir rött utan raden, om rollen inte stämmer med registryn eller om fliken inte går
   att nå i toppmenyn för sin roll.
4. Har det en egen adress som ersätter en gammal: lägg den gamla i `TEACHER_REDIRECTS`.
5. Behöver läraren en förklaring: skriv hjälptexten och, om det är ett återkommande arbetsflöde, ett steg i en guide. Testet
   `test/lararsida-hjalp.test.js` kräver att varje länk pekar på en riktig route, flik och underflik.
6. En ny Firestore-samling eller ändrad behörighet → uppdatera [`BEHORIGHETER.md`](BEHORIGHETER.md) (kontrolltestet kräver det).

## Synlighet för årskurskonton (§5.2 i spec för Lärarkonton)

- Klasslistor (Hem, Mina klasser, Hur går det?) filtreras på `teacherAccounts/{uid}.classIds` (eget dokument, 20 s cache så att
  admins ändringar slår igenom utan utloggning).
- Elever: bara Byt lösenord (användarnamnet låst) och Skriv ut inloggningskort. Namn, avatar, mynt, Ta ur klassen, Ta bort konto
  och Skapa/Lägg till elever döljs.
- Material: "Skapat av …" under namnet. Andras material kan man använda och duplicera; Ändra, Granska/underrader, Lägg till,
  Ämnestexter och Ta bort bara på eget. Material utan `createdBy` räknas som admins. "Nytt ämne" döljs.
- Läsresans pokalutdelning vid klassbyte körs bara för admin (pokaler = ekonomi).
- **Hitta rätt!** (egna kartområden), Mattematchen, Lärarkonton, Säsong och Klasscentret är bara admin (det strängaste valet där
  specen var otydlig). **Live-formuläret** visar alla klasser (motståndare får vara vilken klass som helst); reglerna kräver att
  minst en egen klass deltar.

## Ägarskap (#680)

`createdBy` / `createdByName` på området läses tåligt (`teacher-role-core.js`). `data.saveArea` stämplar ägaren för alla
skapa-flöden (guiden, AI-prompten, "mer innehåll", importen, ämnestexter): finns dokumentet behålls dess ägare (eller att den
saknas = admins), annars får det kontots uid och visningsnamn. `data.duplicateArea` kopierar allt innehåll till `<id>-kopia`
("… (kopia)"), sist i ordningen, ägd av den som duplicerar. Radering av konto (`deleteTeacher`, #677) tar bort ägarfälten, så
materialet blir admins.

## Tester och skärmdumpar

`test/lararsida-inventering.test.js` (placeringskartan, menyer per roll, omdirigeringar), `lararsida-lankar.test.js`,
`lararsida-mina-klasser*.test.js`, `lararsida-elever-admin.test.js`, `lararsida-material.test.js`, `lararsida-hem.test.js` och
`lararsida-hjalp.test.js`. Skärmdumpar: `docs/lararsidan-679/` (före omgörningen), `docs/skarmdumpar/lararsida-d/` (Material),
`docs/qa-lararsida-807/` (Hem) och `docs/skarmdumpar/lararsida-f/` (hjälptexter och guider, #808).
Preview med roller: `bash admin/qa-larkonton-roller-preview.sh` (qaadmin / qaarskurs4, lösenord lilla123, bara emulator).

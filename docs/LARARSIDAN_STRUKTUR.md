# Lärarsidan – struktur och synlighet efter roll

Så är lärarsidan byggd efter den nya designen i epic #985 (uppdraget: [`UTVECKLINGSUPPDRAG_LARARSIDA_NY_DESIGN.md`](UTVECKLINGSUPPDRAG_LARARSIDA_NY_DESIGN.md)).
Var varje enskild funktion ligger, och valen som gjordes på vägen, står i [`LARARSIDAN_INVENTERING.md`](LARARSIDAN_INVENTERING.md).
Hems läsningar: [`LARARSIDAN_HEM_LASNINGAR.md`](LARARSIDAN_HEM_LASNINGAR.md). Behörigheten avgörs av Firestore-reglerna och Cloud Functions
([`BEHORIGHETER.md`](BEHORIGHETER.md)); gränssnittet döljer bara det kontot inte får använda.

## Var hör en ny funktion hemma?

Ställ frågorna i ordning. Det första ja:et avgör:

1. *Gäller det en viss klass?* → **Klassen**
2. *Är det något jag startar eller delar ut?* → **Undervisning**
3. *Är det något jag bygger en gång och återanvänder?* → **Material**
4. *Gäller det hela skolan?* → **Admin**

Ett spel kan alltså synas på flera ställen, men varje sak om spelet bara på ett. Schack: *slå på* för klassen under Klassen → Vad eleverna ser,
*resultatet* under Klassen → Hur går det?, *prova själv* under Material → Spel och resor.

Under Klassen avgör frågan **vad läraren vill**: se ett resultat (*Hur går det?*), göra något med en elev (*Elever*), bestämma vad klassen har
(*Vad eleverna ser*), styra när (*Schema och fokus*) eller sköta klassens gemensamma rum (*Klasscentret*).

**Högst ett lager flikar** på en sida. Räcker det inte: en rad som öppnar detaljytan till höger, eller en hopfälld del.

### Checklista

1. **En ny sida** → en rad i `TEACHER_TABS` (`src/teacher-shared.js`) med `group` = `klassen`, `undervisning`, `material` eller `admin`, och
   `admin: true` om bara admin får se den. Sidan laddas med `import()`, aldrig statiskt i bootgrafen (#271).
2. **En ny del av en sida:** under Klassen → `KLASS_SIDOR` (`src/teacher-mina-val.js`) och `CLASS_SECTIONS`, med modulen i `src/larare-klassen/`;
   statistik för ett spel → `STATS_TABS` (ett val i Hur går det?); ett spel att prova → `MATERIAL_FLIKAR`.
3. **Placeringskartan** `PLACERING` i `src/teacher-struktur.js` och en rad i [`LARARSIDAN_INVENTERING.md`](LARARSIDAN_INVENTERING.md).
   `test/lararsida-inventering.test.js` är rött tills båda finns, rollen stämmer och delen går att nå i menyn.
4. **Sökningen** "Vad vill du göra?": en rad i `src/larare-ram/sok-funktioner.js`, med orden läraren skulle skriva.
   `test/larare-sok-inventering.test.js` söker upp inventeringens rader med deras egna ord.
5. **Utseendet** ur byggstenarna i `src/larare-ui/` (nedan). Prova sidan i mörkt och ljust.
6. **Minns modulen något** (senaste fliken, ett kvitto, ett filter)? Nollställ det i `onAuthChange` (nedan).
7. Ersätter adressen en gammal: lägg den gamla i `TEACHER_REDIRECTS`. Länkar i koden går alltid till den nya.
8. Behöver läraren en förklaring: en hjälptext på 1–2 meningar, och för ett återkommande arbetsflöde ett steg i en guide.
9. Ny samling eller ändrad behörighet → [`BEHORIGHETER.md`](BEHORIGHETER.md) (kontrolltestet kräver det).

## Menyn (`src/larare-ram/`)

En vänstermeny där alla sidor syns. Grupperna är `TEACHER_GROUPS` och sidorna `TEACHER_TABS` i `src/teacher-shared.js`. Adresserna börjar med `#/larare/`.

| Grupp | Sida | Adress | Admin | Årskurs |
| --- | --- | --- | --- | --- |
| – | **Hem** | `hem` | ✓ | ✓ |
| Klassen | **Hur går det?** | `klassen/hur` | ✓ alla klasser | ✓ egna klasser |
| Klassen | **Elever** | `klassen/elever` | ✓ | ✓ (byt lösenord, skriv ut, anpassningar) |
| Klassen | **Vad eleverna ser** | `klassen/ser` | ✓ | ✓ |
| Klassen | **Schema och fokus** | `klassen/schema` | ✓ | ✓ |
| Klassen | **Klasscentret** | `klassen/klasscentret` | ✓ | dold |
| Undervisning | **Läxor** | `laxor` | ✓ | ✓ |
| Undervisning | **Prov** (Mina prov · Provtillfällen) | `prov`, `prov/tillfallen` | ✓ ändrar alla | ✓ ändrar egna, kopierar andras |
| Undervisning | **Live** | `live` | ✓ | ✓ |
| Undervisning | **Fråga klassen** | `fraga` | ✓ | ✓ |
| Undervisning | **Mattematchen** | `mattematchen` | ✓ | dold |
| Material | **Plugga-områden** | `material/plugga` | ✓ | ✓ ändrar egna |
| Material | **Spel och resor** | `material/spel?flik=` | ✓ | ✓ utom Hitta rätt! |
| Admin | **Klasser** · **Lärarkonton** · **Säsong** | `admin/klasser`, `konton`, `admin/sasong` | ✓ | gruppen finns inte |

- **Klassen väljs bara i menyn** och gäller överallt: under Klassen, i Läxor, och som förval i en ny läxa, ett prov, en match eller en fråga.
  Den sparas per konto i webbläsaren. 🔒 står på klasser med fokusläge på och 📅 på dem med aktiverat veckoschema.
- **Grupperna öppnas och stängs var för sig,** flera åt gången, och valet finns kvar efter omladdning (`grupper.js`). Samma sak gäller
  hopfällda delar inne på sidorna: att öppna en stänger inte en annan. Detaljytan till höger visar en sak i taget.
- **Sökningen** "Vad vill du göra?" (Ctrl+K) hittar sidor, funktioner, klasser och elever.
- **Profilmenyn** längst ned: "Inloggad som …", **Mörkt** eller **Ljust**, **Hjälp och guide** och **Logga ut**.
- **Märket på Prov** ("18 att rätta") är inlämnade prov i lärarens klasser. Räknaren står på provtillfället (`rattStatus`, `attRatta`).
- Under 1 100 px är menyn en smal rad med ikoner, under 800 px en låda bakom ☰. Projektorvyerna har ingen meny.
- Inloggning landar på Hem, eller på den lärarsida man försökte öppna. En adminsida som öppnas av ett årskurskonto visar "Det här kan bara
  admin göra.", och nekar servern något visas samma besked (`errText`).

## Utseendet (`src/larare-ui/`)

- **Alla färger står i `tokens.css`** (`--lu-*`), i mörkt och ljust. Ingen annan av lärarsidans CSS-filer får ha en färgkod, och det finns inga undantag
  (`test/larare-fargkoder.test.js`). Behöver ett innehåll egna färger, som provets gränser, får de ett eget namn i samma fil.
- **Mörkt är standard.** Valet görs i profilmenyn och sparas i webbläsaren (`tema.js`, `pp:larare:tema`). Ljust är `data-tema="ljus"` på elementet med
  klassen `.larare-ui`. En ny ruta som läggs direkt i `body` behöver själv `larare-ui` och `data-tema` (`lasTema()`).
- **Äldre delar** använder `.teacher-dark` och `--t-*`. De är bara andra namn på samma färger, så `.teacher-dark` måste ligga på eller i `.larare-ui`.
- **Utanför läget:** elevsidan, projektorvyerna och Förhandsvisa som elev är alltid sig lika. Projektorn för läxor och ramen runt förhandsvisningen
  har klassen `larare-projektor` med fasta färger. Inloggningen är alltid mörk, eftersom säsongens bakgrund är ritad för det.
- **Byggstenarna** (`index.js`): sidhuvud, rader, tabell, detaljyta, flikar, hopfällda delar, reglage, menyn ⋯, bekräftelse och hjälpen bakom **?**.
  Se dem i `preview/larare-ui.html`.
- **Kontroll i webbläsaren:** `preview/larare-farger.js` går igenom alla sidor i båda lägena och listar text med för låg kontrast och det gamla gröna.

## Att spara, lämna sidan och byta lärare

- Reglage sparas direkt ("Sparat ✓") och hoppar tillbaka om det blir fel. Listor och formulär har Spara. Finns osparade ändringar säger sidan det och
  stannar kvar när man försöker gå vidare.
- Farliga val bekräftas i sidan med **Avbryt** förvalt, även efter ett fel. Aldrig `confirm()`. (Undantag: lämna Läxor mitt i en uppladdning.)
- Esc stänger detaljytan, och fokus går tillbaka till raden. Försvinner knappen man tryckte på flyttas fokus till det som kom i stället.
- **Klassens sparningar går i kö** (`src/larare-klassen/tur.js`). Utloggningen väntar på dem i högst tre sekunder, och webbläsaren varnar om fliken
  stängs för tidigt. Skriv till klassen genom `iTur()`, och linda annat som sparas i `folj()`.
- Gick det inte att spara och läraren har gått vidare säger `missat.js` vad som inte sparades. Den visas aldrig för någon annan än den som gjorde valet.
- **Efter en lärares utloggning laddas sidan om** (`src/larare-ram/omstart.js`). Firestore-klienten behåller annars det som inte hann skickas
  i minnet, och skickar det när samma konto loggar in igen, då kanske över någon annans nyare ändring. Utan nät laddas sidan om när nätet är
  tillbaka, och lärarinloggningen släpper ingen förbi före det. Ta inte bort omladdningen. Elevernas utloggning laddar inte om.
- Hann allt inte sparas får läraren veta det vid nästa inloggning i samma webbläsare (`pp:larare:<uid>:osparat`, bara en tid).
- **Två lärare i samma flik:** menyn byggs om när kontot byts, och varje modul som minns något nollställer det i `onAuthChange` (`src/auth.js`).
  Skriv `onAuthChange(() => (flash = null));` bredvid variabeln. Det som sparas i webbläsaren och hör till läraren har kontots uid i nyckeln.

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
| **Vad eleverna ser** `klassen/ser` | *Områden* (visas först, med *Dölj övningslägen* ihopfällt) och *Spel och delar*: en rad med reglage per spel, inställningarna i panelen till höger, sedan *Rumstid* (klockan i elevernas 3D-rum, `rumstid.js`) och byarna ihopfällda (admin). | `omraden`, `synlighet`, `lagen` | `ser.js` |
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

## Hjälp

- **Hjälptexter** på 1–2 meningar. Under Klassen (`hjalp` och `hjalpAdmin` i `KLASS_SIDOR`) och Admin ligger de bakom ett **?** vid rubriken
  (`src/larare-ui/hjalp.js`). På spelens sidor under Material står de alltid framme (`hint` i `MATERIAL_FLIKAR`, val 52 i inventeringen).
- **Hjälp och guide** (`#/larare/hjalp`, profilmenyn; `src/teacher-hjalp.js`): åtta guider med 3–5 steg. De är data i `src/teacher-hjalp-guider.js`.
  Varje steg länkar direkt till rätt sida och del, aldrig via en gammal adress. Varje guide är hopfälld och öppnas för sig (`?guide=<key>`).
  Steg med `roll: "admin"` visas bara för admin. Sidan gör inga läsningar.
- `test/lararsida-hjalp.test.js` kräver att varje länk går till en riktig sida och del. Byter en knapp namn: sök efter det gamla namnet i guiderna.

## Gamla adresser

`TEACHER_REDIRECTS` i `src/teacher-shared.js` är EN karta; `router()` i `src/app.js` slår upp den (`location.replace`, så att bakåtknappen inte
studsar). Andra parametrar följer med (`?prov=`, `?klass=` …). Hela listan med gamla och nya adresser: inventeringen §8.

| Gammal | Ny |
| --- | --- |
| `#/larare`, `#/larare/oversikt` | `#/larare/hem` |
| `#/larare/mina-klasser?flik=hur`, `ser`, `fokus`, `elever` | `#/larare/klassen/hur`, `ser`, `schema`, `elever` |
| `#/larare/klasser` | `#/larare/klassen/ser` |
| `#/larare/statistik`, `#/larare/klass` | `#/larare/klassen/hur` |
| `#/larare/elever`, `#/larare/admin/klasser?klass=` | `#/larare/klassen/elever` |
| `#/larare/admin` | `#/larare/admin/klasser`; med `?verktyg=skapa` → `?vy=ny` |
| `#/larare/innehall`, `#/larare/prompter`, `#/larare/material` | `#/larare/material/plugga` |
| `#/larare/material?flik=<spel>`, `#/larare/brakresan`, `#/larare/hitta-ratt` | `#/larare/material/spel?flik=<spel>` |

## Synlighet för årskurskonton (§5.2 i spec för Lärarkonton)

- Klasserna i menyn, på Hem och i formulären filtreras på `teacherAccounts/{uid}.classIds` (eget dokument, 20 s cache så att
  admins ändringar slår igenom utan utloggning).
- Elever: bara Byt lösenord (användarnamnet låst) och Skriv ut inloggningskort. Namn, avatar, mynt, Ta ur klassen, Ta bort konto
  och Skapa/Lägg till elever döljs.
- Material: "Skapat av …" under namnet. Andras material kan man använda och duplicera; Ändra, Granska/underrader, Lägg till,
  Ämnestexter och Ta bort bara på eget. Material utan `createdBy` räknas som admins. "Nytt ämne" döljs.
- Läsresans pokalutdelning när en klass öppnas körs bara för admin (pokaler = ekonomi).
- **Hitta rätt!** (egna kartområden), Mattematchen, Lärarkonton, Säsong och Klasscentret är bara admin (det strängaste valet där
  specen var otydlig). **Live-formuläret** visar alla klasser (motståndare får vara vilken klass som helst); reglerna kräver att
  minst en egen klass deltar.

## Ägarskap (#680)

`createdBy` / `createdByName` på området läses tåligt (`teacher-role-core.js`). `data.saveArea` stämplar ägaren för alla
skapa-flöden (guiden, AI-prompten, "mer innehåll", importen, ämnestexter): finns dokumentet behålls dess ägare (eller att den
saknas = admins), annars får det kontots uid och visningsnamn. `data.duplicateArea` kopierar allt innehåll till `<id>-kopia`
("… (kopia)"), sist i ordningen, ägd av den som duplicerar. Radering av konto (`deleteTeacher`, #677) tar bort ägarfälten, så
materialet blir admins.

## Tester och förhandsvisning

- Strukturen: `test/lararsida-inventering.test.js` (placeringskartan och menyn per roll), `larare-adresser.test.js` (omdirigeringar),
  `lararsida-lankar.test.js`, `lararsida-hjalp.test.js`, `larare-sok-inventering.test.js`.
- Utseendet: `larare-fargkoder.test.js`, `larare-ui-*.test.js` (kontrast i båda lägena, byggstenarna), `larare-tema.test.js`.
- Sparning och kontobyte: `larare-klassen-tur.test.js`, `larare-klassen-missat.test.js`, `larare-kontobyte.test.js`, `larare-sok-konto.test.js`.
- **Hela lärarsidan utan server:** `preview/preview-hem.html` (`?roll=admin` eller `arskurs`). Logga ut och in som `qaadmin`, `qaarskurs4` eller
  `qaarskurs5` (valfritt lösenord) för att prova två lärare i samma flik. `__ppStub.fordrojning = 700` i konsolen ger långsamma svar, och
  `__ppStub.vagra = /classes/` gör att skrivningar dit misslyckas.
- Mot emulatorn: [`LARARSIDAN_EMULATORPROV.md`](LARARSIDAN_EMULATORPROV.md), alltid med `--project demo-<namn>`.
- Bilder från före ombygget: `docs/lararsida-fore/`.

# Havshoppet

Eleven står på ett flak i havet, ser en fråga och hoppar till blocket med rätt svar. Spelet finns i läxans gångertabell
och som läget `havshoppet` i Plugga. Det här är för den som ska ändra spelet.

- Uppdraget med Elias tillägg: [`UTVECKLINGSUPPDRAG_HAVSHOPPET.md`](UTVECKLINGSUPPDRAG_HAVSHOPPET.md). Tillägget gäller före uppdraget.
- Vad som är provat, kända fel och alla val: [`QA-RAPPORT-havshoppet.md`](QA-RAPPORT-havshoppet.md).
- Detaljerna står i filhuvudena. Skiljer de sig från det här dokumentet gäller koden.

## Så hänger det ihop

```
lxe-tabell-spel.js (läxan) ─┐
games-havshoppet.js (Plugga)─┴─> startaHavshoppet()  hopp-spel.js: slingan och lägena
                                   ├─ hopp-kallor.js      frågorna (skickas in som `kalla`)
                                   ├─ hopp-logik.js       reglerna
                                   ├─ hopp-panel.js       all text och alla knappar (HTML)
                                   └─ hopp-ladda.js       väljer scen
                                        ├─ hopp-scen-tre.js  3D ─┐
                                        └─ hopp-scen-2d.js   2D ─┴─ ritar samma hopp-bana.js
```

**Banan är nyckeln.** `hopp-bana.js` räknar ut var allt är i varje bildruta, utan DOM och utan three. Båda scenerna ritar samma bana med samma
kamera. Därför kan spelet byta från 3D till 2D mitt i en fråga eller ett hopp: den nya scenen får banan som den är.

`startaHavshoppet({ mount, kalla, uid, avatarId, avatarItems, paSvar, paSluta })` vet inget om mynt, läxor eller Plugga. Den som startar
spelet sköter sparningen i `paSvar` och `paSluta`.

## Filerna

| Fil i `src/hopp/` | Vad |
| --- | --- |
| `hopp-spel.js` | Slingan och lägena: `in → val → hopp → ratt/fel → …`. Det går bara att svara i `val` |
| `hopp-logik.js` | Biom, varv, räknare, sträcka, plask och rekord. Ren logik |
| `hopp-kallor.js` | `tabellFragor`, `quizFragor` och felsvaren för division |
| `hopp-tider.js` | Alla tider i sekunder. Spelet och scenerna läser samma tal |
| `hopp-inmatning.js` | Tangenterna |
| `hopp-panel.js` | Frågan, svaren, räknaren och beskedet, som HTML ovanpå scenen |
| `hopp-bana.js` | Blocken, ön, figuren, plasket och kameran i varje bildruta |
| `hopp-rorelse.js` | Hur blocken gungar och glider |
| `hopp-vy.js`, `hopp-kamera.js` | Var blocken ligger på skärmen och var kameran står |
| `hopp-dekor.js` | Isbergen, palmöarna och vassen: var de ligger och när havet glider |
| `hopp-ladda.js` | 3D eller 2D, med tidsgränser |
| `hopp-scen-tre.js`, `hopp-varld.js` | 3D-scenen och det den består av |
| `hopp-scen-2d.js` | 2D-reserven, med SVG och CSS |
| `biom/` | En fil per värld, registret `index.js` och de gemensamma formerna `former.js` |

| Utanför `src/hopp/` | Vad |
| --- | --- |
| `src/games-havshoppet.js` | Plugga: startskärm, tabellval och resultat |
| `src/laxor/elev/lxe-tabell-spel.js`, `lxe-tabell-spara.js` | Läxan: spelet och den gemensamma sparningen. Se [`LAXOR.md`](LAXOR.md) |
| `src/tre/` | Delat med Gruvan, delvis med Kurragömma: figuren, nivåerna, vakten och skärpan |
| `src/spelyta.js`, `src/helskarmsram.js` | Hela ytan bredvid menyn, och helskärm |
| `src/gamemode-visibility.js` | Lägets rad och flaggan `havshoppet` i `areaContentFlags` |
| `src/klasscenter/kc-exp-regler.js` | Klass-EXP för Plugga |
| `src/styles/63-havshoppet.css`, `64-spelyta.css` | Utseendet. Bygg om `src/styles.css` med `npm run build:css` |

## Regler som måste hålla

**Spelet**
- Plask vid 0–4 rätt ger 0 av 10. Plask vid 5–9 ger 5. Eleven stannar i samma biom.
- Sträckan är 10 per klarat biom plus räknaren. Den kan sjunka. Rekordet sjunker aldrig, och svar som görs om höjer det inte
  förrän sträckan passerar det.
- Ingen tidspress. Ett hopp landar alltid på det valda blocket, som stannar när det väljs.
- Från landning till nästa val: högst 1,5 s (`EFTER_RATT + FLYT_IN`).
- Inget block är markerat från början. En hållen tangent ger högst ett svar.

**Frågorna**
- Dra nästa fråga med `next()` **innan** `missad(fraga)` anropas. Annars kommer talet tillbaka i fel ordning.
- Exakt ett rätt svar, inga dubbletter, 2–4 alternativ. Frågor med lästext tas inte med.
- `arHoppbar` i `gamemode-visibility.js` är en kopia av reglerna i `hopp-kallor.js`. Ändra båda.
  `test/havshoppet-plugga-971.test.js` jämför dem.

**Mynt och sparning**
- **Läxan:** ett mynt per rätt svar genom läxans egen kassa. Spelet ökar `ratt` och `forsok` (en per spelstart med minst ett svar), skickar
  aldrig `basta` och ger aldrig målbonusen.
- **Plugga:** allt delas ut en gång per omgång, när eleven trycker på Sluta, genom `showResult`. Det gäller också klass-EXP. Aldrig per plask.
  Stjärnor efter längsta sträckan: 30 = tre, 20 = två, annars en.
- Samma svar får aldrig ge mynt på båda ställena.

**Texten**
- All text är HTML, aldrig ritad i 3D. Svaren är riktiga knappar som följer blocken.
- Är ett svar längre än 12 tecken, eller skulle svaren täcka varandra, visas A–D och rutor med hela svaret. Korta aldrig av ett svar.
- Rätt och fel visas med ✓ och ✗, inte bara med färg.

**Rörelsen**
- Blocken krockar aldrig, byter aldrig plats och lämnar aldrig bilden. Varven höjer farten (15 % per varv, högst 1,6), inte utslaget.
- Kameran gungar aldrig med vattnet.
- Sakerna i havet ligger still på vattnet, och vågorna med dem. En sak byter plats bara utanför bilden, långt bort i diset.
- Rakt fram är det alltid fritt för blocken. När en synlig sak är i vägen glider **hela** havet i sidled under hoppet, åt samma håll som hoppet och
  aldrig längre än det.
- Med `prefers-reduced-motion` ligger blocken still, hoppet är en tredjedel så högt, plasket saknar droppar
  och biomet byts med en toning, utan ö.

**Prestanda och laddning**
- Högst 25 ritanrop i Havshoppet. Inget nytt byggs under spelet, och `stada()` släpper allt.
- `src/hopp/` laddas bara med `import()` och får inte hamna i bootgrafen (#271). Filerna är under 400 rader och importerar inget från
  `src/adventure/`.
- Spelet startar inom ungefär 5 s även om en fil aldrig svarar. Då blir det 2D.

## Skärpa, nivåer och 2D

- **Start:** nivå Mellan, med högst så många bildpunkter som en yta på 840 × 600 (`ytfaktor` i `src/tre/niva.js`).
- **Skarpare:** `src/tre/skarpa.js` höjer 1,4 gånger i taget när spelet håller minst 90 % av skärmens takt, aldrig under
  28 bilder/s, upp till skärmens egen täthet. Efter en sänkning
  provas ett steg till efter 5 s, sedan 20 s, 80 s och så vidare, om datorn håller 54 bilder/s.
- **Direkt (#980), bara på kända, starka grafikkort:** GeForce, Quadro, RTX, GTX och Radeon RX, enligt namnet i WebGL (`starktNamn` i
  `src/tre/kostnad.js`). Håller spelet 54 bilder/s i 0,6 s mäts vad en bild kostar. Tar den i full skärpa högst 40 % av tiden till nästa
  bild går det direkt dit, också i en låst flik. Annars gäller stegen, och nästa mätning väntar allt längre.
- **Alla andra kort** (Intel, "AMD Radeon Graphics", okända och dolda namn) mäts aldrig. De går i vanliga steg.
- **Aldrig tätare än skärmen:** det provades i #980 och togs bort, för bytet gav ett kort hack också på ett starkt grafikkort
  ([siffrorna](qa-skarpa/README.md#provat-och-borttaget-finare-än-skärmen)).
- **Målet på 2 sekunder** nås bara på de starka korten. På andra tar full skärpa ungefär 14 s, om datorn orkar.
- **Krasch eller omladdning:** en omladdning mitt i ett försök räknas inte (`pagehide`). Försvinner fliken utan det, eller tappas WebGL,
  höjs inget mer i fliken.
- **Lägre nivå:** under 24 bilder/s i 3 s sänks nivån. På Låg försvinner bakgrunden i 3D.
- **2D:** under 15 bilder/s på Låg i 3 s, eller tappad WebGL. 2D används också från start med `?2d=1`, utan WebGL eller när 3D inte
  laddas på 4,5 s.

| Nyckel i webbläsaren | Lager | Vad |
| --- | --- | --- |
| `pp:havshoppet:<uid>:rekord` | localStorage | Rekordet, gemensamt för läxan och alla områden |
| `pp:havshoppet:<uid>:tabeller` | localStorage | Tabellvalet i Plugga |
| `pp:havshoppet:niva`, `:skarpa`, `:langsam` | sessionStorage | Nivån, skärpan och att datorn var för långsam. Gäller fliken |
| `pp:havshoppet:val` | localStorage | Läses, men inget i spelet skriver den i dag |

Till `showResult` skickas omgångens längsta sträcka (`langst`) som `bestScore`, inte rekordet. `saveProgress` behåller det högsta
värdet per område, så lärarens klassvy visar elevens bästa i just det området (#984). Läxan sparar inget där.

## Lägg till ett biom

1. Skapa `src/hopp/biom/<id>.js`, utan å, ä och ö i filnamnet. Fälten står i `biom/index.js`.
2. Lägg till det i listan `BIOM` i `biom/index.js`. Ordningen där är ordningen i spelet.
3. Rita både 3D-delarna och `platt` för 2D, i samma mått. Håll nere trianglarna i `sak(T)`: upp till fjorton ritas samtidigt.
4. Hur mycket blocken glider följer av platsen i listan (`GLID` i `hopp-rorelse.js`). Ett fjärde biom glider som det tredje tills du lägger till ett värde.
5. Kör `test/hopp-biom.test.js`. Ingen spellogik ska behöva ändras.

## Prova och mäta

`PORT=4168 node server.mjs`. Felet `EADDRINUSE` betyder att porten är upptagen, oftast av en förhandsvisning som redan är igång. Sedan:

- `/preview/preview-havshoppet.html`: bara spelet. `?tabell=3`, `?division=1`, `?quiz=kort|lang|tva|manga`, `?niva=0|1|2`, `?klarade=27`
  (varv 10) och `?2d=1`. Sidans första kommentar beskriver allt, också hur man byter till 2D mitt i.
- `/preview/preview-havshoppet-plugga.html`: appen med en databas i minnet. `?omrade=djur|vikingar|lastext`, `?dolt=omrade|klass`.
- **Läxan mot emulatorerna:** kräver Java, kommandot `firebase` och paketen i `package.json`. Kör i projektets mapp:

  ```
  npm install
  JAVA_BIN=<mappen med java> PORT=8939 bash admin/qa-laxor-939-preview.sh
  ```

  Byt ut `<mappen med java>` mot mappen där programmet `java` ligger. Hittas inte Java väntar skriptet i upp till 5 minuter innan det säger ifrån.
  Skriptet är provat med `JAVA_BIN` satt och paketen på plats. Själva `npm install` är inte provat här.

  Öppna `http://127.0.0.1:8939/` och logga in som elev `4a01` / `lilla123`. Läxan heter "2:ans och 5:ans tabell". Vill du ha en annan tabell gör
  du en ny läxa som lärare, `qaadmin` / `lilla123`. Ctrl-C i terminalen stänger emulatorerna.

Raden längst ner till vänster visar bilder/s, faktor, duk, täthet, nivå och om skärpan är låst. Hur den läses står i
[QA-rapporten](QA-RAPPORT-havshoppet.md#7-skärpan-så-läser-du-av-raden).

**Tester:** `test/hopp-*.test.js`, `test/havshoppet-plugga-971.test.js`, `test/laxor-hopp-969*.test.js`, `test/tre-*.test.js` och
`test/*spelyta*.test.js`. Kör med minnesgräns:

```
systemd-run --user --scope -q -p MemoryMax=3G -p MemorySwapMax=0 timeout 600 node --test --test-concurrency=2 test/hopp-*.test.js
```

Jämför aldrig hela three.js- eller DOM-objekt med `deepEqual`: det kan ta slut på minnet.

**Serverns kopia:** ändras `gamemode-visibility.js`, `gamemode-moduler.js` eller `exercise-types.js` ska `node admin/sync-matchdagen-functions.mjs`
köras. Ingen functions-deploy utan Elias.

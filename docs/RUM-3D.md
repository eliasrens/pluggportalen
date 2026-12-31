# Mitt rum i 3D

> **Före merge till main:** lägg ut reglerna. Annars nekas läraren när hen slår på Rumstid (#1023).
>
> ```
> firebase deploy --only firestore:rules --project pluggportalen-so-2026
> ```

Rumsnivån i husvärlden (`#/elev/rum`) är ett rum i 3D som eleven möblerar själv. Uppdraget står i
[UTVECKLINGSUPPDRAG_RUM_3D.md](UTVECKLINGSUPPDRAG_RUM_3D.md), valen vi gjort i [rum-3d/VAL.md](rum-3d/VAL.md), datan i
[DATAMODELL.md](DATAMODELL.md) (sök på "Rummet i 3D") och vad 2D-rummet kunde i [rum-3d/INVENTERING.md](rum-3d/INVENTERING.md).

## Prova utan server

```
PORT=8000 node server.mjs
```

Öppna <http://localhost:8000/preview/preview-rum-3d-app.html>. Det är den riktiga appen, med en databas i webbläsarens minne.

| I adressen | Vad som händer |
| --- | --- |
| `?reset` | Börjar om med tomma 3D-rum. Ta bort det ur adressen innan du laddar om, annars börjar allt om igen |
| `?som=elev1` | Alva: tre rum, möbler av alla slag, tio djur, två maträtter, kläder och två pokaler. Ett ägg kläcks en minut efter `?reset` |
| `?som=elev2` | Bilal: ett rum och få saker |
| `?som=elev3` | Cleo: sju rum och tre av nästan varje sak, för en full låda |
| `?som=elev4` | Dana: en klasskamrat att besöka, med tre rum som redan är möblerade i 3D (det tredje är tomt) |
| `?som=elev5` | Emil: en klasskamrat med låst hus |
| `?som=elev6` | Frida: går i 4B, där Rumstid är på. Hon har tjänat 6 mynt i dag (en minut) och har en hungrig häst |
| `&tid=30` | Rumstiden börjar på 30 sekunder i stället för 5 minuter |
| `&snabb=30` | Högst 30 sekunder går att räkna ihop, i stället för 5 minuter |
| `&tak=60` | Högst 60 sekunder per dag, i stället för 20 minuter |

Rutan **Servern** stänger av databasen: "nekar" (varje skrivning misslyckas) "svarar inte" (som utan nät)
eller "visar inte dagens mynt" (kvittot går inte att läsa). Utloggning och inloggning fungerar med användarnamnen `elev1` till `elev6` och vilket lösenord som helst.

En runda att prova: dra ut fem saker, vrid en, ångra, byt rum, ladda om. Allt ska stå kvar. Tryck sedan på **Gå in i rummet**:
sätt dig i soffan, släck en lampa, gå genom dörren till höger och tillbaka.

En runda för besöket (#1020), som `elev1`: gå ut till klassbyn, klicka på Danas hus, gå genom dörren, tillbaka till byn och hem.
Bilal och Cleo har inte möblerat i 3D, och Emils hus är låst.

En runda för Rumstid (#1022): öppna `?reset&som=elev6&tid=1&snabb=30`. Klockan börjar på ungefär en minut, blir röd vid 30 sekunder och
sedan kommer rutan. Räkna två tal, gå tillbaka in och vänta tills tiden är slut igen. Knappen **Byt Rumstid i 4B** är lärarens reglage:
klockan och rutan ska försvinna och komma tillbaka utan omladdning. De korta tiderna finns bara i provappen (`preview/rum-3d-app/rum-tal.js`).

Bara scenen, utan app: `preview/preview-rum-3d.html`. Varje möbel för sig: `preview/rum-3d-mobler.html`.

## Så hänger det ihop

Allt ligger i `src/rum3d/` och laddas med `import()` från `pages-varld.js`, aldrig i bootgrafen.

| Fil | Gör |
| --- | --- |
| `rum-sida.js` | Öppnar och stänger rummet, kopplar ihop resten |
| `rum-mobler.js` | Möbleringen: vad som är valt, vad eleven håller i, ångra (40 steg). Ingen DOM |
| `rum-ledigt.js` | Får saken plats, var finns en ledig plats, går det att gå från dörren |
| `rum-styr.js` | Mus, finger och tangenter |
| `rum-lada-vy.js`, `rum-hud.js`, `rum-markor.js` | Lådan, knapparna och raderna, den gröna och röda plattan, konturen runt den valda saken |
| `rum-djurbild.js` | Bilder och namn på elevens egna djur |
| `djur-sida.js` | Kopplar ihop djuren med rummet. Den enda djurfilen som `rum-sida.js` anropar |
| `djur-data.js`, `djur-agg.js` | Storlek, skylt och bild för varje djur, och äggens former. Ren logik |
| `djur-gang.js` | Promenaderna: runt möblerna, till maten, vila. Ingen DOM |
| `djur-liv.js`, `djur-skylt.js`, `djur-lek.js`, `djur-matbitar.js` | Det som syns i scenen: djuren, namnen, klappandet och maten på golvet |
| `djur-vard.js`, `djur-kort.js`, `djur-panel.js` | "Sköt om": det eleven gör, det som står i panelen, och panelen |
| `djur-mat.js`, `djur-gard.js`, `djur-klack.js` | Registret över mat, gårdsdjuren, och äggen som kläcks |
| `rum-spara.js`, `rum-ko.js`, `rum-kvar.js` | Sparningen, se nedan |
| `rum-andra.js`, `rum-data.js`, `rum-lada.js`, `rum-agda.js` | Reglerna för datan (#1009) |
| `rum-ga.js` | Går in i rummet och ut igen, hämtar elevens figur och byter den när kläderna byts |
| `rum-inne.js` | Figuren, kameran, dörrarna och tipset "Tryck E" medan eleven går |
| `rum-figur.js` | Väljer om figuren visas i 3D eller platt, och laddar den. `rum-figur-3d.js` och `rum-figur-platt.js` är de två sorterna (#1029) |
| `rum-vila.js`, `rum-tacke.js` | Var figuren hamnar när den sitter och sover, och täcket och z:na (#1029) |
| `rum-nara.js` | Allt i rummet som eleven kan stå vid |
| `rum-ga-styr.js`, `rum-ga-hud.js` | Tangenter och finger, och knapparna på skärmen |
| `rum-golv.js`, `rum-dorrar.js`, `rum-skymt.js` | Var man får gå, var dörrarna sitter, vad som är i vägen för kameran. Ingen DOM |
| `rum-anvand.js` | Registret över vad som händer med E, se nedan |
| `rum-mat.js` | Äta maten med E, "Nom!" och ljudet (#1019) |
| `rum-pokaler.js` | Hämtar elevens pokaler, och beskedet om en ny (#1019) |
| `rum-fonster.js`, `rum-moln.js` | Utsikten i fönstret, julens lampor (#1016) och molnen som driver (#1019) |
| `rum-tips.js` | Raderna när rummet eller lådan är tom (#1019) |
| `rum-sparlage.js` | Raderna om att något inte är sparat |
| `rumstid-lage.js` | Rumstid (#1022): gäller läget? Går klockan eller står den still? Den enda Rumstid-filen som `rum-sida.js` anropar |
| `rumstid.js`, `rumstid-ruta.js`, `rumstid-djur.js` | Klockan, rutan med räkningen, och djuren när tiden är slut. Laddas bara när läget är på |
| `rumstid-rakna.js`, `rumstid-spara.js` | Vad som ger tid och hur mycket. Kvittot och sparningen |
| `rum-ljusval.js` | Dag eller kväll och släckta lampor, i den här fliken |
| `besok-sida.js`, `besok-djur.js` | Besöket hos en klasskamrat (#1020), se nedan |
| `rum-scen.js` med `rum-kamera.js`, `rum-saker.js`, `recept/` med flera | Scenen (#1010) |

**Maten:** tuggsteget (0 till 3) kommer från `matSteg(sd, id)`. Scenen frågar `stegFor(id)` varje gång sakerna ritas och byter form
när steget är ett annat. En form hör till id och steg (`formNyckel` i `rum-bygg.js`), och den gamla släpps direkt.

Rutnätet är 0,5 meter. Saker utan recept visas som platta bilder.

## Besöket hos en klasskamrat

`src/pages-klasskamrat.js` läser kamraten och öppnar `besok-sida.js`, som får allt den ska visa i `hem` och inte läser något själv. Den återanvänder scenen, golvet, dörrarna och
gåendet, men laddar ingen fil som sparar: i stället för `rum-spara.js` får rummet ett `spar` där varje ändring svarar nej.
Därför kan en ny rad i `rum-anvand.js` inte skriva något under ett besök, så länge den går genom `v.spar`. En rad som skriver på
annat sätt ska registreras i en fil som bara det egna rummet laddar, och tas bort när rummet stängs.
Valen: [rum-3d/val/besok.md](rum-3d/val/besok.md).

## Rumstid

Läraren slår på läget med reglaget under Mina klasser → Vad eleverna ser → Mitt rum. Det skriver `classes/{id}.rumstid`, en bool.
Minuter och sekunder står i `RUMSTID` i `rum-tal.js`. Ändras de, ändra också `MINUTER` i `src/rumstid-reglage.js` (ett test jämför).
Tid per mynt kommer ur dagskvittot `myntDag`, källorna står i `TID_KALLOR` i `rumstid-rakna.js`. En ny källa i kvittot måste få ett val
där, annars blir ett test rött. Valen: [rum-3d/val/rumstid.md](rum-3d/val/rumstid.md).

| Fil | Gör |
| --- | --- |
| `src/rumstid-reglage.js` | Ritar reglaget: `rumstidReglage(klass)` ger ett element |
| `src/data-class-rumstid.js` | Sparar: `sparaRumstid(classId, pa)` |
| `src/styles/66-rumstid-reglage.css` | Utseendet. Lärarsidans färger (`--t-…`) används om de finns |
| `validRumstid` i `firestore.rules` | Bara en bool. Admin och årskurskontot med klassen får skriva |

**Flytta reglaget till den nya lärarsidan (#985).** Reglaget vet inget om sidan det ligger på. Importera det och lägg in det med en rad:

```js
import { rumstidReglage } from "./rumstid-reglage.js";

box.append(rumstidReglage(klass)); // klass = { id, rumstid? }, klassdokumentet
```

Ta sedan bort importen och raden i `src/teacher-mina-ser.js`, och raden `.mk-ser > .rumstid-reglage` i CSS-filen. Sidan ska laddas med
`import()`, som lärarsidan gör i dag. Reglaget ändrar `klass.rumstid` när det är sparat.

**Prova lärare och elev i emulatorn** (Java 25 eller nyare, och `npm install` i roten):

```
JAVA_BIN=<jre25>/bin APP_PORT=4823 FS_PORT=8723 AUTH_PORT=9723 bash admin/qa-mina-klasser-preview.sh
```

Logga in som `qaarskurs4` på `/#/larare` i ett fönster, och som `4a01` på `/#/elev` i ett annat (egen profil eller privat fönster).
Lösenordet är `lilla123`. Eleven står på `#/elev/rum` när läraren ändrar reglaget för 4A.

## Lägg till något som går att använda

Djur, mat och nya saker lägger till en rad i registret. Inget annat behöver ändras:

```js
import { registrera } from "./rum-anvand.js";

registrera({
  id: "klappa",
  passar: (sak) => sak.nyckel.startsWith("djur:"),
  text: () => "klappa",                       // visas som "Tryck E: klappa". null = går inte just nu
  gor: (sak, v) => { v.sag("Mjau!"); },
});
```

Den som registreras sist frågas först, och samma `id` ersätter. Vad `sak` och `v` innehåller står överst i `rum-anvand.js`.
Ska något sparas går det genom `v.spar` (`rum-spara.js`), och sedan `v.visa()`. En möbel man kan sitta på, sova i eller tända behöver
bara `sitt`, `sov` eller `lyser` i sitt recept (`recept/delar.js`).

## Elevens figur

Figuren är den i 3D ([FIGURER-3D.md](FIGURER-3D.md)). Saknas figuren eller ett enda plagg i `src/figur3d/register.js`, eller går
laddningen fel, visas hela figuren som platt bild. En ny figur eller ett nytt plagg i registret syns i rummet utan ändringar här.
Valen: [rum-3d/val/figur.md](rum-3d/val/figur.md). Titta på en figur i en möbel: `preview/rum-3d-figur.html?figur=fox&mobel=sang&lage=sova`.

## Lägg till en mat till djuren

All mat som går att ge ett djur står i ett register. En ny mat är en rad, och blir en knapp i djurets panel:

```js
import { registreraMat } from "./djur-mat.js";

registreraMat({
  id: "ho",
  passar: (djur) => djur.sort === "gard",
  mat: (sd) => [{ id: "ho", namn: "Hö", bild: "🌾", antal: 3 }],   // det eleven har. [] = ingen knapp
  tom: () => "Höet är slut.",                                       // raden som visas då
  ge: async ({ djur, mat, namn, meId }) => ({ ok: true, hjarta: true, text: `${namn} mumsar!` }),
});
```

`ge` anropar appens egen datafunktion. Raderna och valen: [rum-3d/val/djur.md](rum-3d/val/djur.md).

Gården är gömd med `GARDEN_SYNS` i `src/gard-syns.js` (#1027). Då äter hästen, kon och grisen hö: [rum-3d/val/garden.md](rum-3d/val/garden.md).

## Sparningen

`rum-spara.js` är den enda filen i `src/rum3d/` som skriver rummet. Mat, namn, gåvor och kläckning skrivs av appens egna funktioner, från
`djur-vard.js`, `djur-mat.js` och `djur-gard.js`. 2D-fälten (`placements`, `window`, `pos`, `stowed` …) skrivs aldrig.

- **När:** 0,8 sekunder efter den sista ändringen. Direkt vid rumsbyte, när eleven går till en annan sida, när fliken döljs och
  före utloggning (samma krok som läxorna, `src/laxor/elev/lxe-lamna.js`).
- **Rätt elev:** allt sparas på eleven som var inloggad när rummet öppnades. Loggar någon annan in på samma dator kan den inte
  ändra i rummet, och det som väntar skrivs inte medan den andra är inloggad.
- **I ordning:** varje elev har en kö (`rum-ko.js`) som skickar en skrivning i taget. Den hör till fliken, inte till rummet, så
  stängs rummet och öppnas igen medan servern dröjer fortsätter samma kö. Målas huset om under tiden går färgen sist i kön.
- **När det inte går:** ändringen ligger kvar i en kö och provas igen efter 2, 5, 15, 30 och sedan 60 sekunder, när nätet kommer
  tillbaka och vid nästa ändring. Eleven ser "Rummet gick inte att spara just nu. Inget försvinner. Vi försöker igen."
- **Om sidan stängs under tiden:** det osparade ligger i webbläsaren under `pp:rum3d:kvar:<uid>` och görs om nästa gång samma elev
  öppnar rummet där. Det tas bort först när servern har svarat: läser man rummet innan dess visar Firestore redan den egna
  ändringen, så det räcker inte att värdet ser rätt ut. En ändring görs bara om när servern har kvar värdet från före ändringen,
  så nyare möblering från en annan dator skrivs aldrig över.
- **Undantag, tuggor:** en tugga görs aldrig om. Nekar servern den går rätten tillbaka och eleven får veta det. Laddas sidan om
  innan servern har svarat kan tuggan vara borta, och rätten har kvar sitt förra steg. Eleven förlorar ingen mat, och äter en gång
  till. Det är med flit: reglerna släpper bara igenom ett steg i taget, så en gammal tugga kan vara fel när den skickas igen.

## Svaga datorer, och när 3D inte går

Rummet börjar på nivån Mellan. Orkar datorn inte sänker vakten (`src/tre/vakt.js`) nivån ett steg i taget, ner till Låg, och fliken minns
den. Orkar datorn inte ens Låg stängs rummet, efter flera långsamma mätningar i rad.

Går 3D inte alls står en ruta i stället för rummet: `reservRuta` i `src/ui-grund.js`. Den säger vad som hänt och har knapparna
**Försök igen**, **Till shoppen** och **Till byn**. Visas gården finns också **Till gården**.

| När | Vad eleven läser |
| --- | --- |
| Datorn saknar WebGL | Rummet i 3D går inte att visa på den här datorn. Dina saker är kvar. |
| Datorn är för långsam, eller tappar grafiken två gånger på en minut | Datorn orkar inte visa rummet i 3D just nu. Dina saker är kvar. |
| three, scenen eller elevens rum gick inte att ladda | Rummet gick inte att öppna. Dina saker är kvar. |
| Rummets egen kod gick inte att ladda | Samma text. "Försök igen" laddar om sidan |

Hos en klasskamrat visas samma ruta. Vad eleven inte kan göra utan 3D: [rum-3d/val/bytet.md](rum-3d/val/bytet.md).

## Vägen tillbaka

2D-rummets kod finns inte i appen, men i git: taggen `rum-2d-sista` sitter på sista committen på main före bytet (#1021). Vägen tillbaka
är att göra bytet ogjort med `git revert`. Allt annat som har kommit till main efteråt är kvar.

**Databasen ska inte ändras.** 3D-rummet har aldrig skrivit i 2D-rummets fält. Elevernas 3D-rum och deras rumstid får ligga kvar.
**Regler och functions ska inte heller ändras.** En regel som 3D eller Rumstid (#1022) har lagt till stör inte 2D-rummet. Därför
behåller stegen nedan reglerna som de är i main, och bara webben deployas.

### Det som försvinner

Allt i epicen: 3D-rummet, 3D-besöken, Rumstid med lärarens reglage, och att gården är gömd. Gården syns alltså igen. Vill ni ha den gömd
måste det byggas i 2D-koden, för då fanns inte `GARDEN_SYNS`.

Figurerna i 3D (#1031) kan följa med ut. Steg 1 visar hur man ser efter, och hur man behåller dem.

### 1. Gör bytet ogjort

```
git fetch origin --tags
git switch --no-track -c rum-2d-tillbaka origin/main
BYTET=$(git rev-list --first-parent --reverse rum-2d-sista..HEAD | head -1)
git show --no-patch --format='%h %s' $BYTET
```

Sista raden ska visa mergen av "Mitt rum i 3D". Gör den inte det: leta upp rätt commit med
`git log --first-parent --oneline rum-2d-sista..HEAD` och sätt `BYTET` till den, till exempel `BYTET=1a2b3c4`.
Gör allt i samma terminal, för `BYTET` försvinner när den stängs.

Se efter om figurerna kom med bytet:

```
git diff --name-only $BYTET^1 $BYTET -- src/figur3d | wc -l
```

Talet är antalet figurfiler. Är det större än 0 tar revert bort dem. Behåll dem om #1031 ska fortsätta: annars räknar git dem som redan mergade,
och nästa merge därifrån kommer utan dem. 2D-rummet påverkas inte. Kommandot står lite längre ned.

Gör bytet ogjort:

```
git revert --no-commit -m 1 $BYTET
git checkout HEAD -- firestore.rules storage.rules functions docs/RUM-3D.md
```

Den andra raden behåller reglerna, och den här guiden som annars försvinner mitt i arbetet. Den ska köras efter revert, också om revert krockar.

Raderna är desamma om PR:en slogs ihop till en commit (provat med git 2.53). Säger en äldre git att committen inte är en merge har inget hänt än:
kör `git revert --no-commit $BYTET`, och sedan den andra raden en gång till. Utan den blir reglerna också de gamla.

Ska figurerna vara kvar:

```
git checkout HEAD -- src/figur3d docs/FIGURER-3D.md docs/FIGURER-3D-PROV.md docs/figurer-3d preview/figurer-3d preview/preview-figurer-3d.html $(git ls-tree -r --name-only HEAD test | grep figur3d-)
```

Säger git "error: could not revert" har någon ändrat samma filer efter bytet: gör nästa avsnitt först. Annars:

```
git commit -m "Tillbaka till 2D-rummet"
```

### Om revert krockar

Git har redan lagt tillbaka allt som inte krockar. Lös resten i den här ordningen.

**a) Filer som bara finns för 3D: bort.** Det gäller också nya filer som har kommit till 3D-rummet efter bytet.

```
git rm -rq --ignore-unmatch -- src/rum3d 'test/rum3d-*' 'test/helpers/rum3d-*' 'preview/rum-3d*' 'preview/preview-rum-3d*'
for f in $(git diff --name-only --diff-filter=U); do git cat-file -e "rum-2d-sista:$f" 2>/dev/null || git rm -q -- "$f"; done
```

**b) Filer som bara 2D-rummet använder: hämta från taggen.** Kommandot tar bara dem som krockar.

```
for f in $(git diff --name-only --diff-filter=U -- 'src/varld-rum*.js' 'src/pages-rum-pet*.js' src/brakresan/rum-drake.js src/hitta-ratt/hr-pokal.css src/styles/16-husdjur-sida.css src/styles/54-dekormat.css src/styles/55-sma-rum.css); do git checkout rum-2d-sista -- "$f"; done
```

**c) Resten: för hand.** Se vilka som är kvar med `git diff --name-only --diff-filter=U`. Mellan `<<<<<<<` och `=======` står main, mellan
`=======` och `>>>>>>>` står 2D-koden. Behåll 2D-koden för det som rör rummet och ändringen från main för allt annat. Kör `git add <fil>` på varje fil.
De här låter som rummets egna men används också av andra delar av appen, till exempel gården, trädgården och Klasscentret. Lös dem för hand:
`src/art-room.js`, `src/rum-promenad.js`, `src/rum-promenad-golv.js`, `src/hitta-ratt/hr-pokal-rum.js`, `src/styles/10-rum.css` och `src/styles/21-husdjur-rum.css`.

`src/styles.css` löses inte för hand. Ta den sist, när de andra är klara:

```
git checkout rum-2d-sista -- src/styles.css
npm run build:css
git add src/styles.css
```

Är det bråttom går det att ta en hel fil från taggen: `git checkout rum-2d-sista -- <fil>`. Då försvinner ändringen från main i den filen. Se först vad
det är: `git diff $BYTET HEAD -- <fil>`.

**Hämta aldrig de här från taggen:** `firestore.rules`, `storage.rules`, `functions/` och hela `src`. Då försvinner ändringar som inte har med rummet att göra.

När `git diff --name-only --diff-filter=U` inte skriver något: `git commit -m "Tillbaka till 2D-rummet"`.

Säger testerna i steg 2 att startgrafen har fel antal filer: rätt tal är `node admin/qa-bootgraf-bfs.mjs | wc -l`, efter committen och utan någon
rad med "saknas". Vid bytet var det 109 med 2D-rummet och 100 med 3D-rummet.

### 2. Kontrollera

```
git diff --stat rum-2d-sista -- src/varld-rum.js src/pages-varld.js src/pages-klasskamrat.js src/data-room.js src/styles
npm run build:css
git status --short
node admin/qa-bootgraf-bfs.mjs | wc -l
systemd-run --user --scope -q -p MemoryMax=3G -p MemorySwapMax=0 timeout 600 node --test --test-concurrency=2 test/hopp-bootgraf.test.js test/sma-rum.test.js test/dekormat.test.js test/kok-mobler.test.js test/rum-promenad-golv.test.js test/rum-inredning.test.js
```

De två `git`-raderna ska inte skriva något, om ingen annan har ändrat filerna efter bytet. Testerna ska vara gröna.

**Leta trasiga importer.** Kod som har kommit till main efter bytet kan använda en fil som revert tog bort. Det säger git inget om, och alla test kan
vara gröna ändå. Kör därför båda:

```
git grep -nE 'gard-syns|GARDEN_SYNS|rum3d/|varld-gard-djurplats|reservRuta' -- src ':!src/figur3d'
node -e 'const fs=require("fs"),p=require("path");for(const f of require("child_process").execSync("git ls-files src test :!test/fraga-karna-sync.test.js :!test/klass-schema.test.mjs :!test/live-guldrush-delat.test.js :!test/matchdagen-fragor.test.js").toString().split("\n"))if(/\.m?js$/.test(f))for(const m of fs.readFileSync(f,"utf8").replace(/^\s*(\/\/|\*).*$/gm,"").matchAll(/(?:from|import)\s*\(?\s*["\x27](\.[^"\x27?]+\.m?js)/g))if(!fs.existsSync(p.join(p.dirname(f),m[1])))console.log("saknas",m[1],"i",f)'
```

Ingen av dem ska skriva något. Den första letar efter det som bara fanns med 3D-rummet, den andra efter varje import av en fil som inte finns, i appen
och i testerna. De fyra testfiler den hoppar över har importer som bara är text. Skriver någon av dem en rad: ta bort importen och det som använder den,
eller hela testet om det bara provar 3D-rummet. Kör `git commit -a --amend --no-edit` och sök igen. Då ligger allt i en commit, och det behövs för
"Till 3D igen". Skriver `qa-bootgraf-bfs.mjs` "saknas …" är det samma fel, och då är talet ett för högt för varje sådan fil.

Sökningen ser bara importer. Vill ni veta att alla andra test också håller: kör hela sviten, i delar, en del i taget.

Titta på rummet: `PORT=8000 node server.mjs` och öppna <http://localhost:8000/preview/preview-sma-rum-926-app.html>.

### 3. Ut till eleverna

```
git push -u origin rum-2d-tillbaka
```

Gör en PR av grenen och merga den till main. GitHub Pages deployar av sig själv. Kör sedan
`firebase deploy --only hosting --project pluggportalen-so-2026` från main. Deploya inga regler och inga functions.
Eleverna får 2D-rummet när de laddar om sidan, inom ungefär tio minuter.

### Det eleven ser i 2D-rummet efteråt

| Vad | Hur det blir |
| --- | --- |
| Rummet | Möbler och fönster står som eleven lämnade dem i 2D |
| Djuren | Är i samma rum som i 2D och börjar på sin sparade plats. Sedan promenerar de, som de alltid gjort i 2D-rummet |
| Saker köpta under tiden | Ligger i 2D-rummets låda |
| Djur och ägg köpta under tiden | Står på golvet i rum 1 |
| Rum köpta under tiden | Finns, och är tomma |
| Väggfärg, kläder, djurens namn, mat och trivsel | Det senaste gäller. De är gemensamma |
| En rätt som äts i 3D | Står kvar på sin plats i 2D, med lika många tuggor. Är den uppäten är den hel igen |
| En pokal eleven har förlorat | 2D-rummet tar bort den när rummet öppnas |
| Möbleringen i 3D | Syns inte, men ligger kvar i `tre` |
| Gården | Syns igen, som före bytet |

Den som aldrig har öppnat 3D-rummet ser sitt rum precis som det var.

### Till 3D igen

```
git fetch origin --tags
git switch --no-track -c rum-3d-igen origin/main
TILLBAKA=$(git log --format=%h --diff-filter=A rum-2d-sista..HEAD -- src/varld-rum.js | head -1)
git show --no-patch --format='%h %s' $TILLBAKA
```

Det är committen som senast lade tillbaka `src/varld-rum.js`. Den heter "Tillbaka till 2D-rummet". Slogs PR:en ihop till en commit har den ett nytt id
och oftast PR:ens rubrik, men det är ändå den som ska användas. Stämmer det, fortsätt:

```
git revert --no-edit $TILLBAKA
git push -u origin rum-3d-igen
```

Gör en PR och deploya som i steg 3.

Det går lika bra om revert krockade första gången: committen innehåller också det som löstes för hand. Att merga 3D-grenen en gång till
räcker inte, för git räknar den som redan mergad. Elevernas 3D-rum står som de lämnade dem.

## Visa gården igen

1. Sätt `GARDEN_SYNS` till `true` i `src/gard-syns.js`. Inget annat behöver ändras i koden.
2. Kör `test/gard-*.test.js`, `test/jul-djur.test.js`, `test/varld-*.test.js` och `test/rum3d-djur-*.test.js`. Filerna som slutar på `-pa` provar gården påslagen vad konstanten än säger.
3. Merga till main. Inga regler och inga functions behöver deployas.

Skylten vid huset, laggården, odlingen och flikarna i shoppen kommer tillbaka, och allt eleven hade där är kvar. Hästen, kon och grisen äter
morötter och klöver igen i stället för hö. Vad som är annorlunda när gården är gömd: [rum-3d/val/garden.md](rum-3d/val/garden.md).

## Tester

Vad 2D-rummet kunde och hur det provas i 3D, rad för rad: [rum-3d/AVPRICKNING.md](rum-3d/AVPRICKNING.md).

```
systemd-run --user --scope -q -p MemoryMax=3G -p MemorySwapMax=0 timeout 600 node --test --test-concurrency=2 test/rum3d-*.test.js
```

`rum3d-mobler.test.js` gör 500 slumpade drag, vridningar och ångra och kontrollerar efter varje steg att inget krockar och att
varje sak finns precis en gång. `rum3d-spara-fel.test.js` prövar nekade svar och delad dator,
`rum3d-spara-ko.test.js` att rummet stängs och öppnas igen medan servern inte svarar.

`rum3d-inne.test.js` går runt i 200 slumpat möblerade bostäder och kontrollerar vid varje steg att figuren inte är i en möbel eller
utanför väggen, och att Möblera alltid fungerar. Den prövar också dörrarna, 20 rumsbyten utan minnesläcka och att ingen tangent
fastnar. `rum3d-anvand.test.js` prövar E, lampor och registret, `rum3d-ga.test.js` att gå in och ut.

`rum3d-figur.test.js` prövar 3D och platt, klädbyten och att allt släpps. `rum3d-vila.test.js` går igenom alla sängar och sittplatser i
katalogen, och `rum3d-vila-sida.test.js` räknar läsningar, skrivningar och ritanrop i den riktiga sidan.

`rum3d-djur-*.test.js` kör djuren i den riktiga sidan (`test/helpers/rum3d-sida.js`) och jämför det som sparas med samma anrop utan 3D.

`rum3d-besok.test.js` går runt hos en klasskamrat i den riktiga sidan och räknar varje läsning och skrivning.
`firestore-rules-rum3d-besok.test.js` prövar samma besök mot de riktiga reglerna (`npm run test:rules`).

`rum3d-matning.test.js` bevakar ritanropen med 40 och 60 saker, och att ett kort hack aldrig tar bort rummet. `rum3d-matare.test.js`
och `rum3d-matare-sida.test.js` prövar själva mätkommandot utan webbläsare.

## Mät på Intel-kortet

```
node admin/qa-rum3d-matning.mjs
```

Tar 15 till 20 minuter. Resultatet, hur man läser det och vad en ny möbel får kosta står i [rum-3d/MATNING.md](rum-3d/MATNING.md).

# Figuren i 3D i rummet (#1029): valen

Koden: `rum-figur.js` (3D eller platt), `rum-figur-3d.js`, `rum-figur-platt.js`, `rum-vila.js` (platserna), `rum-tacke.js` (täcket och
z:na) och `rum-inne.js` (kameran). Figurerna själva står i [FIGURER-3D.md](../../FIGURER-3D.md).

## Bilder

| Bild | Visar |
| --- | --- |
| [o-figur-ga-sitta-sova.webp](../o-figur-ga-sitta-sova.webp) | Räv, pingvin och elefant går, sitter (framifrån och från sidan) och sover |
| [o-figur-sangar.webp](../o-figur-sangar.webp) | Våningssängen, hängmattan, golvmadrassen och enkelsängen, också svansar i närbild |
| [o-figur-bakifran-och-platser.webp](../o-figur-bakifran-och-platser.webp) | Bakifrån, barnstol, fåtölj, barstol, kväll, den platta figuren i sängen, och sovande figurer bakifrån |
| [o-figur-sasong.webp](../o-figur-sasong.webp) | Spöket, snögubben, fladdermusen, vampyren och renen, sittande och sovande |
| [o-figur-hattar.webp](../o-figur-hattar.webp) | Höga hattar i sängarna, sedda bakifrån: tomtenissen med riddarhjälm och grodan med partyhatt |
| [o-app-sover.webp](../o-app-sover.webp), [o-app-sitter.webp](../o-app-sitter.webp) | Ur appen, med djurens namnskyltar |

**Ta om dem:** starta `PORT=4129 node server.mjs` och öppna `http://localhost:4129/preview/rum-3d-figur.html`. Skriv en av raderna i
konsolen och ta en skärmbild av hela sidan. Högst tolv bilder åt gången, annars tar det för lång tid utan grafikkort.

```js
const K = ["keps", "parlhalsband"], TRE = ["fox", "penguin", "elephant"], M = { kolumner: 4, bredd: 440, hojd: 330 };
// o-figur-ga-sitta-sova
await karta(TRE.flatMap((figur) => [
  { figur, klader: K, lage: "ga", vrid: 25, text: figur + " går" },
  { figur, klader: K, mobel: "soffa", lage: "sitta", vrid: 25, text: figur + " sitter" },
  { figur, klader: K, mobel: "soffa", lage: "sitta", vrid: 75, upp: 1.4, text: figur + " sitter, från sidan" },
  { figur, klader: K, mobel: "sang", lage: "sova", text: figur + " sover, elevens kamera" }]), M);
// o-figur-sangar
await karta([["fox", "raccoon"], ["penguin", "dragon"], ["elephant", "lion"]].flatMap(([a, b]) => [
  { figur: a, klader: K, mobel: "vaningsang", lage: "sova", text: a + " våningssäng" },
  { figur: b, mobel: "hangmatta", lage: "sova", text: b + " hängmatta" },
  { figur: a, klader: K, mobel: "golvmadrass", lage: "sova", text: a + " golvmadrass" },
  { figur: b, mobel: "enkelsang", lage: "sova", kvall: a === "penguin", vrid: 60, upp: 2.6, langt: 1.8, text: b + " enkelsäng, närbild" }]), M);
// o-figur-bakifran-och-platser
await karta([...TRE.map((figur) => ({ figur, klader: K, lage: "ga", vrid: 205, text: figur + " går, bakifrån" })),
  { figur: "lion", mobel: "barnstol", lage: "sitta", vrid: 20, langt: 2.4, text: "barnstol" },
  { figur: "fox", mobel: "fatolj", lage: "sitta", vrid: 25, text: "fåtölj" },
  { figur: "fox", mobel: "barstol", lage: "sitta", vrid: 25, text: "barstol" },
  { figur: "raccoon", mobel: "soffa", lage: "sitta", kvall: true, text: "kväll, elevens kamera" },
  { figur: "fox", mobel: "sang", lage: "sova", platt: true, text: "platt figur i sängen" },
  { figur: "fox", klader: K, mobel: "sang", lage: "sova", vrid: 200, text: "fox sover, bakifrån" },
  { figur: "cat", klader: K, mobel: "sang", lage: "sova", vrid: 45, upp: 1.6, langt: 1.3, text: "kepsen i sängen, närbild" },
  { figur: "robot", klader: K, mobel: "sang", lage: "sova", vrid: 150, text: "robot sover, bakifrån" },
  { figur: "turtle", klader: K, lage: "ga", vrid: 205, text: "turtle går, bakifrån" }], M);
```

De tre första bilderna är tagna efter #1034 (armarna vid sidan). De två ur appen är äldre och visar armarna som de satt förut.
Ugglan, fåret, igelkotten, sköldpaddan, biet och roboten är sedda i sängen, roboten också i våningssängen. Alla ryms.

Utan `vrid` är det elevens egen kamera. Bilderna ur appen är tagna i `preview/preview-rum-3d-app.html?som=elev1`.

## 3D eller platt

- Alla 42 figurer och alla 70 plagg i katalogen finns i 3D. Reserven nedan är för ett nytt plagg utan recept, eller en laddning som går fel.
- Saknas figuren eller ett enda plagg i 3D, eller går laddningen fel, visas **hela** figuren platt. En 3D-figur utan plagget hade
  sett ut som om plagget var borta.
- Byter eleven rum från sängen, soffan eller under gång står figuren och kameran direkt på plats i det nya rummet.
- Vid klädbyte byggs en ny figur, och den gamla släpps. Figuren sitter eller ligger kvar under tiden.

## Sova

- **Täcket** är ett mjukt tyg som läggs över kroppen, mätt på varje figur när den lägger sig. Det har sängens egen färg och når över
  hela sängens eget täcke. Vikningen ligger platt mot bröstet.
- **Höjden:** täcket kan inte bli lägre än kroppen. Därför ligger kroppen 10 cm ner i madrassen, och täcket sluttar mot fötterna.
- **Svans och vingar:** räcker täcket inte till får figuren flytta sig lite åt sidan, och täcket bli högst 20 cm bredare än sängens.
  Tvättbjörnens, lejonets och rävens svanstippar syns inte som lösa prickar i någon av våra sängar.
- **Huvudet** är aldrig under täcket. Elefantens snabel ligger ovanpå.
- **Kepsen** och andra plagg är kvar på när figuren sover.
- **Höga hattar:** figuren ligger längre ner i sängen när hatten är hög. Alla 42 figurer är räknade med de åtta högsta hattarna.
  Ingen hatt går igenom gaveln i dubbelsängen, våningssängen eller golvmadrassen. I enkelsängen når tomtenissens hatt en
  centimeter in i gaveln, och det syns inte. Hängmattans stolpar flyttades ut i #1043, så att hatten ryms innanför dem.
- **Kameran** glider upp snett från sidan, så att ansiktet, täcket och z:na syns samtidigt. Den väljer den sida där rummet är störst.
- **z:na** är vända mot kameran och stiger uppåt i bilden, så att de syns en och en.
- **Andetagen mot ritandet:** den som sover ritas 12 gånger i sekunden, inte 60. Andetagen är så långsamma att det räcker, och datorn
  vilar nästan som när figuren står still. Den som sitter ritas två gånger i sekunden, som ett rum där inget händer.
- **Minskad rörelse:** inga andetag, stilla z:n, och figuren och kameran är på plats direkt.
- **Våningssängen:** eleven sover i den övre sängen. I den undre hade huvudet gått igenom den övre.
- **Den platta figuren** ligger på rygg i sängen med täcket över sig. Det såg bättre ut än att sitta på kanten. Ögonen är öppna,
  för bilden har inga stängda.

## Sitta

- **Fötterna** är framme vid sitsens kant eller utanför. De pekar rakt fram, som på ett gosedjur, för figuren har korta ben utan knän.
- Den som har mantel, vingar eller säck sitter längre bak på köksstolen, barnstolen och matbänken. Det är `sitt`s tredje tal (#1043).
- `sitt` flyttades fram på stolarna, fåtöljen, soffan, gungstolen, sittpuffen och toaletten. I barnstolen döljs skålen av figuren.

## Armarna

Täcket mäts på hela kroppen, med armarna, och följer med om de flyttas. Bär figuren något ligger saken och armen som håller den
ovanpå täcket, och figuren flyttar sig åt vänster om saken annars når utanför sängen (#1043).
Provat i en kopia där armarna var bakåt och utåt sidorna: alla figurer låg under täcket i alla sängar, och satt rätt på alla platser.

## Vad det kostar

- Som mest 99 ritanrop, med skuggor, 40 saker, fem hundar, julbelysning och figuren med alla plagg. Gränsen är 112.
- Att sova eller sitta sparas aldrig. Det läser och skriver ingenting.

## Känt

- Spöket och snögubben har inga ben. De sitter direkt på sitsen.
- Kepsens insida syntes förut som svarta fläckar när figuren låg ner. Det är rättat: inga fläckar på räven, katten och pingvinen i dubbelsängen (#1045).
- Plaggen på ryggen och i handen är prövade i #1043. Valen står i [FIGURER-3D.md](../../FIGURER-3D.md#plaggen-i-3d-rummet-1043).
- Ett djur som står gömt bakom figuren visar sin namnskylt ovanpå figuren. Så är det sedan #1018.

## Ej testat

- Knapparna på en riktig pekskärm. Pekläget är bara påslaget för hand i en dator: där stod det "Res dig".
- Farten på elevernas datorer.

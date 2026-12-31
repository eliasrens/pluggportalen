# Figurerna i 3D

Elevens figur med kläder i 3D: `src/figur3d/` (#1032, epic #1031). Modulen är inte inkopplad i appen än. Provet som ledde hit finns i [FIGURER-3D-PROV.md](FIGURER-3D-PROV.md).

Titta själv: `preview/preview-figurer-3d.html`.

## Gränssnittet

Två filer används utifrån. Ladda båda med `import()`, aldrig i appens startväg (#271).

| Fil | Vad den ger | three |
|---|---|---|
| `src/figur3d/register.js` | `saknasI3d(avatarId, avatarItems)` | nej |
| `src/figur3d/figur3d.js` | `skapaFigur(T, val)`, `RORELSER`, `GANGFART` | tas emot som argument |

### Finns allt i 3D?

```js
const saknas = saknasI3d(avatarId, avatarItems); // ["owl", "halsduk"], eller [] när allt finns
```

Svaret kommer direkt. Varken three eller något recept laddas. **Är listan inte tom visar anroparen hela figuren som platt bild** (`avatarMarkup`), med alla kläder. Ett plagg får aldrig tyst försvinna. Ett id som ingen katalog känner till räknas också som saknat.

### Skapa, stega, ta bort

```js
const T = await laddaThree(); // src/tre/tre-ladda.js
const figur = skapaFigur(T, { avatarId, avatarItems, lugnt });
scen.add(figur.grupp); // tom tills receptet är laddat
const { visas, saknas } = await figur.klar;
// i ritslingan:
if (figur.stega(dt)) rita();
// när figuren ska bort, också mitt i laddningen:
figur.slapp();
```

**`skapaFigur(T, val)`** svarar direkt. `val`:

| Namn | Standard | |
|---|---|---|
| `avatarId` | `"fox"` när det är tomt | samma id som i dag |
| `avatarItems` | `[]` | samma lista som `avatarMarkup` tar emot |
| `rorelse` | `"sta"` | rörelsen från början |
| `lugnt` | `false` | prefers-reduced-motion, se nedan |
| `andas` | `true` | `false` = helt stilla när figuren står, sitter eller sover, men den går och hoppar som vanligt. Går att ändra med `satAndas` |
| `enkel` | `false` | den enklare formen, för figurer på håll |

**Figuren:**

| | |
|---|---|
| `grupp` | en `THREE.Group`. Anroparen flyttar och vrider den fritt |
| `klar` | löfte `{ visas, saknas }` för det senaste klädvalet |
| `kla(avatarItems)` | byter alla kläder. Samma löfte. De gamla syns tills de nya är klara |
| `satRorelse(namn, { hojd, tid, tempo })` | se Rörelserna |
| `rorelse` | rörelsen just nu |
| `satAndas(pa)` | andningen av och på medan figuren lever |
| `stega(dt)` | sekunder sedan förra bilden. Svarar `true` när bilden behöver ritas om |
| `huvud()` | `{ x, y, z }` för huvudets mitt i gruppens meter, i den ställning rörelsen leder till. `null` tills figuren är laddad |
| `visaSkugga(pa)` | gömmer och visar den mjuka fläcken under fötterna |
| `satEgenljus(farg)` | färgen på det figuren lyser själv, se Ljuset |
| `satEnkel(pa)` | byter mellan den hela och den enklare formen |
| `trianglar()` | antal trianglar just nu |
| `slapp()` | tar bort figuren ur scenen och släpper allt. Får anropas flera gånger och mitt i laddningen |

`visas: false` betyder att något inte finns eller inte gick att ladda (`saknas` säger vad), eller att figuren är borttagen (`saknas` är tom). Saknas något göms hela 3D-figuren, så att den aldrig syns utan sitt plagg. Löftet avvisas inte. Efter ett klädbyte som gått bra behöver bilden ritas om en gång.

Byter eleven figur skapas en ny med `skapaFigur`.

### Mått och håll

- 1 enhet = 1 meter. Fötterna står på y = 0, mitt i gruppen.
- Skalan är dagens: bilden på 120 mått är 1,5 meter (`HOJD` i `src/tre/figur.js`). Bilden har luft över öronen och under fötterna, så räven är 1,41 meter från golv till öronspets och pingvinen 1,27.
- **Framåt är +z.** Med spelens riktning, där 0 är längs +x och π/2 längs +z: `figur.grupp.rotation.y = Math.PI / 2 - riktning`.
- Står figuren på en matta sätter anroparen `grupp.position.y` till mattans höjd. Annars ligger skuggan under mattan.

### Rörelserna

`sta`, `ga`, `hoppa`, `sitta`, `sova`, `vinka`. Figuren glider över i den nya på 0,3 sekunder. Samma rörelse med samma värden igen ändrar inget, så det går att anropa varje bild.

- **`satRorelse("ga", { tempo })`**: hur fort benen går, 1 när inget anges. Går att ändra varje bild: steget fortsätter där det är. Tempo 1 passar när figuren flyttas **0,79 meter per sekund** (`GANGFART`). Sätt `tempo: fart / GANGFART`, så glider inte fötterna. Rummets 2,5 m/s ger tempo 3,2. Negativt tempo går baklänges. Hur stegen ändras med tempot står under [Valen](#valen).
- **`satRorelse("sitta", { hojd })`**: sitsens höjd i meter över gruppens y = 0. Låt gruppen stå kvar på golvets höjd. Figuren sjunker 3 cm ner i dynan. Standard 0,45.
- **`satRorelse("sova", { hojd })`**: liggytans höjd i meter. Figuren ligger på rygg och blundar. Huvudet pekar bakåt (−z) och kroppens mitt ligger ungefär över gruppens mitt: räven når från z = −0,88 till z = 0,55. Fråga `figur.huvud()` direkt efter anropet och flytta gruppen så att huvudet hamnar på kudden. Standard 0,55.
- **`satRorelse("hoppa", { hojd, tid })`**: ett hopp på plats. `hojd` i meter (0,275) och `tid` för hela hoppet med sats och landning (1,3 s). Sedan fortsätter rörelsen före, eller den som valts under hoppet. Hoppar figuren när den sitter eller sover står den efteråt. `figur.rorelse` byter när hoppet är klart.

**`lugnt`**: varje rörelse blir en stilla ställning, direkt på plats. Ingen andning, ingen blinkning, ingen övergång. När figuren går ser den ut som när den står, som dagens figur. Hoppet är en tredjedel så högt.

**`stega(dt)`** svarar `false` när inget har ändrats, och då kan rummet sluta rita. Medan figuren andas händer det aldrig. Stäng av andningen när figuren står still och sätt på den när den sover:

```js
figur.satAndas(figur.rorelse === "sova"); // går att anropa varje bild
```

Figuren glider till den stilla ställningen på 0,3 sekunder, och sedan svarar `stega` `false`. När figuren går, hoppar eller vinkar spelar `satAndas` ingen roll. Med `lugnt` andas den aldrig.

### Skuggan

En mjuk fläck på golvet, som i provet. Den göms av sig själv när figuren sitter eller sover. `visaSkugga(false)` gömmer den i alla lägen och `visaSkugga(true)` tar tillbaka den. Figuren kastar ingen skugga i rummets skuggkarta.

### Ljuset

Materialet är som möblernas i `rum3d/rum-bygg.js`: matt, färg per hörn, och konturen i samma geometri med samma färg i allt ljus. Figuren lyser dessutom hälften själv, så att färgerna håller sig nära bildens. På kvällen tonas det med samma färg som rummets platta bilder: `figur.satEgenljus(0xa9a4d2)`, och `0xffffff` på dagen.

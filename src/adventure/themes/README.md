# Äventyrsteman – motor↔tema-kontraktet

Den gemensamma äventyrsmotorn (`src/adventure/engine.js`, `startAdventure`) är
**temaoberoende**. Ett tema är **ren data + en handfull HTML/inline-SVG-strängar**
– ingen spellogik. Motorn läser bara fälten nedan; allt spelbeteende (rörelse,
kollision, frågor, progress, belöning, avatar, loop, städning) ägs av motorn.

> **Ett nytt tema = EN ny `themes/<x>.js`-fil** som exporterar ett config-objekt.
> Rör aldrig motorn för att lägga till en bana. Registrera temat i `THEMES`-tabellen
> (produktionsregistret `themes/index.js`) så det syns som kort och en route kan
> välja det med `#/elev/aventyr?...&tema=<id>`.

## Fält motorn läser

| Fält | Typ | Beskrivning |
|------|-----|-------------|
| `id` | `string` | Unikt tema-id. Blir belöningsläget `"aventyr:<id>"` som går genom `awardExercise`/`showResult` – grind-trappan gäller (omspel ger mindre), och banan ger **1–3 stjärnor** (ur antal felförsök). |
| `namn` | `string` | Visningsnamn (intro-rubrik + speltitel). |
| `stamning` | `{ himmel, mark }` | Bakgrundsfärger på scenen (CSS-variabler `--adv-himmel` / `--adv-mark`). |
| `map` | `string[]` | ASCII-karta. Standardtecken: `#` hinder, `.` golv, `S` start, `?` frågestation, `M` mål. Blanksteg + utanför kartan = hinder. **Håll alla golvrutor sammanhängande.** |
| `legend` | `{ [char]: type }` | *Valfri.* Egen teckenuppsättning (skriver över `DEFAULT_LEGEND` i `grid.js`). Typer: `wall`, `floor`, `start`, `station`, `goal`, `void`. |
| `goal` | `number` | *Valfritt.* Antal rätt som krävs för att slutmålet ska dyka upp. Default = antal `?`-stationer på kartan. |
| `progressIcon` | `string` | Ikon i framstegsräknaren (`x / mål`). Används även som default-stationsmarkör. |
| `stationArt` | `() => htmlString` | *Valfri.* Grafik för en station (default = `progressIcon`). Kan vara emoji eller inline-SVG. |
| `goalArt` | `() => htmlString` | *Valfri.* Slutmålets grafik (default = `🏆`). |
| `handTool` | `string \| () => svg \| { svg, namn? }` | *Valfrit.* Ett **verktyg i handen** (t.ex. pickhacka/yxa) som ritas som EXTRA lager i elevens avatar-hand ovanpå `avatarMarkup` – klädsel/spegling/gå-studs rörs inte. Motorn svingar dessutom verktyget i en kort **hack/hugg-rörelse** när en station "bryts". Bär eleven en sak i handen syns den i stället, utom vid en station eller målet och i svingen (`tre/handregel.js`). Inline-SVG (viewBox `0 0 100 100`, greppet nere till vänster ~30,86 där handen är) enligt stilguiden. Se `themes/gruvan.js` (pickhacka) + `adventure/hand-tool.js`. |
| `tileArt` | `{ [type]: (tile) => htmlString }` | *Valfri.* Grafik per tiletyp (`floor`/`wall`/`void`/…). Utelämnas → motorn ritar enkla färgrutor via CSS. Följ stilguiden `art-style.js` (kontur `#3B3350`, palett) för SVG. |
| `avatarScale` | `number` | *Valfritt.* Avatarens `font-size` i `cqw` (procent av scenbredden). Default ≈ en rutstorlek. |
| `texter` | se nedan | Text-UI (alla valfria, motorn har fallbacks). |
| `questionKinds` | `string[]` | Frågekällor stationerna drar från: `"quiz"`, `"lasforstaelse"`, `"para"`. Adaptern (`question-adapter.js`) mappar dem mot områdets innehåll. |

### `texter`

| Nyckel | När den visas |
|--------|---------------|
| `intro` | På startskärmen innan banan börjar. |
| `intro3d` | *Valfri.* I stället för `intro` när "Starta!" öppnar 3D (fältet `tre`). |
| `stationPrompt` | Remsan när avataren står bredvid en station. |
| `stationTitle` | Rubrik i frågemodalen. |
| `goalPrompt` | Remsan när avataren står vid det framme-spawnade slutmålet. |
| `klart` | Inleder resultatraden på firande-skärmen. |

## Opt-in: scrollande kamera + bild-karta (issue #220)

Ett tema kan välja ett **scroll-läge** i stället för det lilla ASCII-gridet genom
att ange `mapImage`. Då byter motorn koordinatsystem till **världspixlar** och
kör en scrollande kamera (avataren nära mitten, världen scrollar under den, ~1/6
av kartan syns). Grid-teman (Spökjakten/Gruvan) är helt oberörda – `mapImage`
saknas → allt funkar som förr. Rörelse, kollision, frågor, progress, completion
och belöning är **oförändrade** – bara koordinatsystemet generaliseras.

| Fält | Typ | Beskrivning |
|------|-----|-------------|
| `mapImage` | `string` | **Slår på läget.** Bakgrundsbildens URL/data-URI (den stora rasterbilden som blir världen). |
| `worldSize` | `{w,h}` | Världens pixelmått (default `1600×1200`). Kamera-clampen ser till att man aldrig ser utanför bildkanten. |
| `viewFraction` | `number` | *Valfritt.* ~andel av kartbredden som syns åt gången (default `1/6`, tune:bar). Gäller ytor upp till 840 px. En bredare yta visar mer av kartan i samma skala. |
| `startAt` | `{x,y}` | Spelarens start, **normaliserat 0..1** av världen (default mitten). |
| `stationsAt` | `[{x,y}]` | Stationernas positioner (normaliserat). Antalet styr default-`goal`. |
| `goalAt` | `{x,y}` | Slutmålets position (normaliserat, default = `startAt`). |
| `collision` | `{grid?, rects?, blockedAt?, blockChars?}` | *Valfritt.* Grovt kollisionslager i världskoordinater: `grid` = lågupplöst ASCII-rutnät som sträcks över hela världen (`#`/`1`/`x` blockerar), `rects` = normaliserade `{x,y,w,h}` (0..1), `blockedAt(x,y)` = egen predikatfunktion i pixlar. Utanför bilden = alltid blockerat. |
| `avatarFrac` | `number` | *Valfritt.* Avatarens storlek som andel av kortaste världsmåttet (default `0.07`). |
| `speedFrac` | `number` | *Valfritt.* Gångfart som andel av kortaste världsmåttet/sekund (default `0.14`). |
| `interactFrac` | `number` | *Valfritt.* Interaktionsradie som andel av kortaste världsmåttet (default `0.06`). Räckvidden är **isotrop** (samma åt alla håll) → objekt aktiveras från vilken sida som helst, men bara på nära håll (fix för #218). |
| `tre` | `() => import(…)` | *Valfritt.* Samma bana i 3D: modulen exporterar `laddaScen({ avatarId, avatarItems })` → `createScene` till `startAdventure`. Saknas fältet finns ingen 3D. `start.js` väljer 3D eller 2D (elevens val, WebGL, `?2d=1`). Se `tre/scen-tre.js` (Gruvan). |

`stationArt`/`goalArt`/`progressIcon`/`texter`/`questionKinds` fungerar likadant
som i grid-läget. Se `themes/scroll-demo.js` för ett komplett exempel och
`preview/aventyr-scroll-demo.html` för en Firebase-fri preview-harness.

## Gemensamt (motorn) vs unikt (temat)

**Motorn** äger: rörelse, kollision, grid-tolkning, frågeadapter + frågemodal,
station-interaktion, progress, completion/belöning (1–3 stjärnor, grind-trappa),
avatar-rendering & gå-studs, rAF-loop med självstädning och `prefers-reduced-motion`.

**Temat** äger: kartan, tile-/objektgrafiken, slutmålet, stämning/färger,
namn/ikon och intro-/klart-texter.

## Minsta möjliga nya tema

```js
// src/adventure/themes/spokjakten.js
export const spokjaktenTheme = {
  id: "spokjakten",
  namn: "Spökjakten",
  stamning: { himmel: "#2A2440", mark: "#4A4466" },
  map: ["#######", "#S..?.#", "#.###.#", "#.?..M#", "#######"],
  progressIcon: "👻",
  goalArt: () => "🔮",
  texter: {
    intro: "Fånga kunskapen i det mörka slottet!",
    stationPrompt: "Ett spöke med en fråga! Tryck E för att svara.",
    stationTitle: "Spökfråga",
    goalPrompt: "Kristallkulan! Tryck E för att avsluta.",
    klart: "Du klarade Spökjakten!",
  },
  questionKinds: ["quiz", "para"],
};
```

Registrera det i produktionsregistret `themes/index.js` (`test-tema.js` speglar
det för testbanans route) och starta med
`#/elev/aventyr?subj=<ämne>&area=<område>&tema=spokjakten`. Inget annat behövs –
motorn är oförändrad.

# Fokusläget (klass-lås) och modulregistret

Läraren kan låsa en klass till **ett mål** fram till ett klockslag (lärarsidan →
Klassen → Schema och fokus). Målet är antingen ett Plugga-område eller en låsbar modul
(Läsresan, Mattematchen, Hitta rätt!, Ekvationsresan, Bråkresan) – eller ett **provtillfälle**
(#740), som bara sätts från provets "Kör i klass"/"Öppna". Datamodellen står i
`docs/DATAMODELL.md` (ClassLock), logiken i `src/class-lock.js`.

## Under låset

| | Grundlås | + "Dölj allt annat" |
|---|---|---|
| Målet | öppet (även om modulen annars är dold) | öppet |
| Andra inlärningsmoduler (`learning: true`) | spärrade – meny **och** direktlänk | spärrade |
| Hus/värld, Shoppen, profil, Live | öppna | dolda |
| Avatarvalet (första inloggningen) | öppet | öppet |
| Läxor (`#/elev/laxor`, #939) | öppet – utom under ett provlås | öppet – utom under ett provlås |

Lägen *inom* ett Plugga-område (Quiz, Tidsjakten, Ämnesläsning, äventyr …) följer
områdeslåset: målområdets lägen är öppna, alla andra områden spärrade. Live styrs
som förut av sin egen synlighet och av "Dölj allt annat". Läxor är öppet även under
veckoschemat (undantaget står först i `sparrMal`, [LAXOR.md](LAXOR.md)).

## Veckoschemat (#900, #902)

Klassens **veckoschema** (`classes/{id}.schema`, [VECKOSCHEMA.md](VECKOSCHEMA.md)) är ett
slags fokusläge som filtrerar på **ämne** i stället för att låsa till ett mål: under en
lektion ser eleverna bara lektionens ämnesområden och modulerna som hör till ämnet.
Grinden (`gateForSchema` i `src/klass-schema.js`) har samma form som `gateFor`, så routern
och menyn frågar samma grind. **Fokuslåset går alltid före schemat** (`kombineradGrind`):
har klassen ett aktivt lås gäller låset och schemat ignoreras; när låset upphör mitt i en
lektion tar schemat över direkt. Registrets `amnesTips` säger vilket ämne en modul hör till.

Hos eleven (#902) räknar samma bevakare (`src/class-lock-watch.js`) fram båda: den lyssnar
redan på klassdokumenten, och `ui.getLockGate()` svarar med den kombinerade grinden
(`aktuellGrind()`). Schemat har en egen timer till **nästa ändring** (lektionens start eller
slut, `nastaSchemaAndring`) med samma skyddsnät som låset (15 s-intervall och
flik-återkomst). En schemagrind känns igen på `gate.schema` (och `gate.lock === null`):
menyn visar då ingen 🎯-ruta, och toasterna är schemats egna (se VECKOSCHEMA.md §Elevsidan).

## Modulregistret

`STUDENT_MODULES` i `src/gamemode-visibility.js` är källan för elevens
top-nivå-moduler. **Ny modul = en rad där**, så följer:

- **sidomenyn** (`ui.js` NAV_LANKAR härleds ur registret, grupp `"ova"`),
- **modul av/på per klass** (`TOGGLABLE_MODULES` = registret utan `toggle: false`;
  `optIn: true` = av tills läraren slår på den),
- **routerns grind** (dold modul nås inte via direktlänk, `moduleForRoute`),
- **fokusläget**: `learning: true` gör att låset spärrar modulen när den inte är
  målet; `lockable: true` gör den valbar som mål (låstypen = modulens id).
- **veckoschemat** (#900): `amnesTips` (ord som liknar ämnets namn, t.ex.
  `["matte", "matematik", "ma"]`) kopplar modulen till ett ämne; `null` = hör aldrig till
  något ämne (spärrad under en lektion). Nyckeln ska också stå i `firestore.rules` →
  `validSchemaKoppling` (`test/klass-schema.test.mjs` jämför).

Fälten beskrivs i kommentaren ovanför registret.

En modul som klassen har **dolt** (`hiddenModules`) eller inte slagit på (opt-in) är
gråad i målväljaren (#735) – utom om den redan är målet, så läraren kan flytta sluttiden.

**Schack** (#776, `docs/SCHACK.md`) är opt-in och `learning: true` men `lockable: false`:
fokusläget stänger schacket som alla andra moduler, men klassen kan inte låsas *till*
schack (det är bara för skojs skull och ger inga mynt).

## Så registreras en ny modul (Bråkresan, #735, är gjord så här)

1. Routen i `src/app.js` (`"/elev/brakresan": pageElevBrakresan`, dynamisk import – #271).
2. En rad i `STUDENT_MODULES`, t.ex.

   ```js
   { id: "brakresan", label: "Bråkresan", ikon: "🐉", grupp: "ova", learning: true, lockable: true,
     routes: ["/elev/brakresan"] },
   ```

3. Låsmål (`lockable: true`): lägg `'brakresan'` i `l.mal.typ in [...]` i
   `firestore.rules` → `validLockShape`. `test/class-lock.test.js` jämför
   reglernas lista med registret och fallerar om typen saknas.
   ⚠️ Kräver `firebase deploy --only firestore:rules` **innan** lärare kan låsa
   till modulen (annars nekas skrivningen). Uppdatera även listan i
   `docs/DATAMODELL.md` (ClassLock).
4. Opt-in-moduler: inget mer behövs – målväljaren gråar ut modulen tills klassen
   slagit på den. En modul som bara finns ibland (som Mattematchen) får
   `villkor:` + en rad i `ui.js` NAV_VILLKOR (menyn) och i
   `src/teacher-class-lock.js` MAL_VILLKOR (är målet valbart just nu?).
5. Uppdatera förväntningarna i `test/class-lock.test.js` och
   `test/module-visibility.test.js` (listorna är uttryckliga med flit).

Ett lås till en typ som klienten inte känner igen (t.ex. en gammal cachad klient)
räknas som **inget lås** – eleven låses aldrig ute.

## Prov: låset till ett tillfälle (#740)

Modulen `prov` har `lockId: "t"` och `lockRoute: "/elev/prov/skriv"` i registret.
Det betyder:

- `mal.id` **krävs** (provtillfällets id, 3–200 tecken) – i `normalizeLock` och i
  `validLockShape` (`l.mal.typ in ['omrade', 'prov']` ⇒ id). Utan id = inget lås.
- `lockHomeHash` = `#/elev/prov/skriv?t=<id>`: eleven hamnar **direkt i provet**.
- `lockLabel` = provets namn (`mal.namn`) i Fokus-rutan.
- Målet sätts inte i lärarens målväljare (Klassen → Schema och fokus) utan från
  "Kör i klass" (§5.2): standardtid = tidsgränsen + 10 min, annars 60 min,
  "Dölj allt annat" ikryssat. Målväljaren visar ett aktivt provlås och kan flytta
  sluttiden. **Stäng provet** och **Radera** tar bort låset om det är just det
  tillfällets (`arProvetsLas`).
- ⚠️ Kräver `firebase deploy --only firestore:rules` innan "Lås klassen till provet"
  fungerar (annars nekas låset – provet öppnas ändå, läraren ser ett fel).

## Prov: efter inlämning (#788)

I provets låsruta ("Kör i klass" och "Öppna") väljer läraren **"Efter inlämning får
eleven:"** – valet sparas på låset (`lock.efter`) och som förval på tillfället
(`fokus.efter`):

| Val | `efter.lage` | Eleven som lämnat in når |
| --- | --- | --- |
| Stanna på provsidan | `prov` (sparas inte på låset) | bara provet, som före #788 |
| Bara övning | `ovning` | provet + registrets `ovning`-moduler |
| **Klassens vanliga läge** (förval) | `klass` | allt klassen har påslaget, som om inget prov pågick |
| Välj själv | `egna` + `moduler` | provet + de ikryssade modulerna (förifyllt med övningsmodulerna) |

**Övningsmoduler** (`ovning: true` i `STUDENT_MODULES`): Plugga (alla områden och
deras lägen, äventyr och Ämnesläsning), Läsresan, Hitta rätt!, Ekvationsresan och
Bråkresan. **Inte** övning: Shoppen, Mattematchen, Schack – och allt utanför
registret (hus, gård, by, profil, Live). En ny övningsmodul = `ovning: true` på
sin rad; `test/prov-efter-inlamning.test.js` listar dem uttryckligen.

- **Gäller bara den som lämnat in** (`svar.inlamnad == true` – själv, när tiden tog
  slut, eller när läraren stängde). Elevens klient bevakar sitt eget svar
  (`class-lock-watch.js`, en onSnapshot bara när låset har ett efter-val) och
  `lockEfterInlamning` ger det effektiva låset: `fri` = läget, `moduler` = de
  öppna. `"klass"` ⇒ ingen grind alls. Den som skriver (eller inte startat) är låst
  som förr. Inlämnat är slutgiltigt för eleven (reglerna).
- `"ovning"`/`"egna"`: hus, värld, profil och Live är stängda; klassens egna
  `hiddenModules`/`enabledModules` gäller fortfarande. Hem för grinden är provets
  kvittens, som visar vägen vidare (`src/prov/prov-vidare.js`): "Fortsätt öva" med
  de öppna modulerna, "Till startsidan" (klassens vanliga läge) eller "Stanna kvar
  här" – utan ljud och belöningar.
- **Läraren stänger** provet eller **klockslaget passerar** ⇒ låset försvinner och
  klassens vanliga läge gäller för alla (som förr).
- **Servern:** Bråkresans callables (`assertModuleOpen` i `functions/brakresan-core.js`)
  läser elevens svar och släpper bara den som lämnat in, när valet öppnar Bråkresan
  (`MODUL_OVNING` speglar registrets flagga – testet jämför). Övriga moduler har
  ingen serverkontroll av fokusläget (grinden är klientens, som förut).
- ⚠️ Kräver `firebase deploy --only firestore:rules` (`validLockShape` tillåter
  `efter`) **och** `--only functions` (Bråkresan) – rules före webben, annars nekas
  provlåset med efter-val. En gammal cachad klient ignorerar `efter` = låst som förr.

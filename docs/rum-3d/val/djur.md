# Djuren lever i 3D (#1018): raderna och valen

Varje djurrad i [INVENTERING.md](../INVENTERING.md) står här, med var den finns i 3D och hur den är provad.
**gång, sida, vård, kläck** är testfilerna `test/rum3d-djur-gang.test.js`, `-sida`, `-vard` och `-klack`. Texten efter är början på testets namn.
**App** betyder provat i förhandsvisningen med riktig 3D (31 december 2026).

## 1.1 och 1.2: djuren i rummet

| Rad | I 3D | Provat |
| --- | --- | --- |
| Bråkdraken laddas efter rummet, ritas under djuren | Draken är ett djur i lådan som de andra. Bilden hämtas när den behövs | sida: "0, 5, 6 och 30 djur". App |
| Husdjuren i rummet ritas, inte de undanstuvade | De djur som eleven har ställt ut. Resten väntar i lådan, fliken Djur | sida: "0, 5, 6 och 30 djur". App |
| Vanliga djur och gårdsdjur ritas i fast storlek | Samma storlekar sinsemellan som i 2D. En hund är 0,75 meter | sida: "djuret får sin storlek". App |
| Ägg står med "ruvar…" | Ägget har sin form från #1016 och skylten "ruvar…" | kläck: "ägget har sin egen form", sida: "namnskylten följer". App |
| Djuren går omkring, pausar, undviker möbler och varandra | `djur-gang.js` | gång: "fem djur i tio minuter", "en möbel som ställs på djuret". App |
| Klappa husdjur: på rygg och sprattlar, 💖 | "Sköt om", "Klappa" i panelen, eller E i rummet | vård: "klappa". App |
| Klappa vanligt djur: skutt med 💖 | Samma knappar | vård: "klappa". App |
| Nyfiken min när musen är över. Humör efter mat och lek | **Annorlunda.** Djuret stannar när eleven är nära och får hjärtan efter mat och lek. Minen byts inte | gång: "eleven står bredvid", vård: "klappa" |
| Namnskylten (✏️ tills djuret har ett namn) öppnar panelen | Skylten är över djuret. Klick på djuret väljer det, och "Sköt om" öppnar panelen | sida: "namnskylten följer". App |
| Äggpanelen: nedräkning, värmelampan, vem som bor i valda ägg | Djurets panel | kläck: "ett ägg ser likadant ut" |
| Djurpanelen: steg 1–3, mätaren 🍎 n / 10, tips om Mysterymat | Djurets panel | vård: "Mysterymat". App |
| Döpa och byta namn på husdjur, högst 16 tecken, konfetti | Djurets panel | vård: "döpa och byta namn". App |
| Döpa vanligt djur eller gårdsdjur | Djurets panel | vård: "döpa och byta namn", kläck: "dagens gåva". App (häst) |
| Ge ett magiskt bär | Djurets panel | vård: "ett magiskt bär". App |
| Bjuda ett vanligt djur på gröda: hjärtan, inget dras, 8 s mellan | Djurets panel | vård: "ett vanligt djur bjuds" |
| Mata gårdsdjur: trivsel, favoritmat, dagens gåva | Djurets panel | kläck: "hästen i hagen", "dagens gåva". App (häst i hagen, ko i ladan) |
| Stuva undan och ta fram ett djur | "Lägg i lådan" och fliken Djur. `stowed` skrivs aldrig | vård: "lägg i lådan från panelen", sida: "0, 5, 6 och 30 djur". App |
| Dra ett djur på golvet | Som en möbel, men i vilken riktning som helst | sida: "drag" |
| Dra ett djur till en dörr: det flyttar till nästa rum | **Annorlunda.** Lägg djuret i lådan och ta fram det i det andra rummet | sida: "två rum" |
| Ägg kläcks när rummet öppnas och var 15:e sekund, också i lådan | `djur-klack.js` | kläck: "ett ägg som är klart", "ett ägg kläcks medan". App |
| Mina djur: undanstuvade djur tas fram med ett klick | Fliken Djur | sida: "0, 5, 6 och 30 djur". App |
| Mina djur: välja rum för varje djur | Djuret ställs ut i det rum eleven är i | sida: "två rum" |
| Mina djur: gårdsdjur i rum, hagen eller ladan | Hagen och ladan väljs i laggården, som förut. 3D ändrar aldrig valet | sida: "en häst i hagen". App |

## 1.3: Mysterymat

| Rad | I 3D | Provat |
| --- | --- | --- |
| Knappen 🍎 Mysterymat (n), grå när ingen finns | I hungriga mysterydjurs panel. Utan mat står det att den finns i shoppen | vård: "Mysterymat". App |
| Placera-läget och Escape | **Finns inte.** Biten läggs på golvet bredvid djuret | vård: "Mysterymat". App |
| Lägga ut | `placeApple` | vård: "Mysterymat". App |
| Plocka upp | E vid maten, eller "Plocka upp maten (n)" i panelen | vård: "maten ligger i sitt rum", "inne i rummet: E klappar" |
| Maten i rummet ritas utan att djuren stannar | `djur-matbitar.js`, också mat som lades ut i 2D | vård: "maten ligger i sitt rum" |
| Ett hungrigt mysterydjur går dit och äter, växer vid 10 och 20 | `eatApple` | vård: "Mysterymat", "två hungriga djur". App |

## Resten

| Rad | I 3D | Provat |
| --- | --- | --- |
| 1.5 `petWalkZone`: var ett djur får gå | Golvet utan möbler (`rum-golv.js`) | gång: "fem djur i tio minuter" |
| 1.6 Djurens gång. Minskad rörelse: djuren står still | `djur-gang.js` | gång: "minskad rörelse", sida: "utan djur och med minskad rörelse". App |
| 1.7 Draken står still, storlek efter nivå 1–15 | Ja, men den blinkar och andas inte | sida: "djuret får sin storlek", gång: "ägg och draken står still" |
| 1.7 "… har vuxit och får inte plats" | **Behövs inte.** Draken får alltid plats | sida: "djuret får sin storlek" |
| 1.7 Klick öppnar drakpanelen | "Sköt om" eller E, samma panel som i Bråkresan | kläck: "draken". App |
| 1.7 Dra, byta rum, stuva undan draken | Som de andra djuren. `pos`, `room` och `stowed` skrivs aldrig | kläck: "draken". App |
| 1.8 Kläckning när sidan laddas | När rummet öppnas | kläck: "ett ägg som är klart". App |
| 1.10 Datafunktionerna för djur | Anropas som de är. Testen jämför med samma anrop utan 3D | vård och kläck |
| 1.12 Bilderna av jul- och Halloweendjuren | Samma bilder som i 2D | App (pumpadjuret) |

## Val

**Sådant eleven märker**

| Val | Varför |
| --- | --- |
| Ett djur står aldrig i vägen för en möbel. Det går undan | Annars går det inte att möblera när djuren går omkring |
| Djuret börjar där eleven ställde det nästa gång rummet öppnas | Promenaderna sparas inte. Det spar skrivningar |
| Klick på ett djur när man möblerar väljer det. "Sköt om" klappar det och öppnar panelen | Samma klick som för möbler, så att djuret går att dra |
| Mysterymaten är till djuret som eleven matade. Ett annat hungrigt djur tar den bara om det första inte kan komma | Annars äter fel djur, fast det står "Snart kommer Blixtra och äter!" |
| Namnskylten är ungefär lika stor på skärmen hur nära man än är | Den ska gå att läsa på en liten skärm men inte täcka djuren i rummet |
| Gårdsdjurens humör och 🎁 syns på skylten | Eleven ser vem som har en gåva utan att öppna panelen |
| Gårdsdjur ligger alltid i lådan, också de som bor i hagen eller ladan | De går att ställa ut i 3D utan att gårdens val ändras. Det ersätter valet från B2 |
| Panelen stängs när eleven går bort från djuret | Då är det klart vilket djur den gäller |
| Med minskad rörelse äter djuret utan att gå, och ett enda hjärta syns stilla | Ingen ska bli utan mat |
| Draken växer med nivån, men långsammare än i 2D | Då får den plats i ett litet rum också på nivå 15 |
| När ett djur köps står det "Du hittar den i Mitt rum." Förut stod det att det promenerar omkring | I 3D väntar djuret i lådan, vare sig 0 eller 5 är ute. I 2D går det på golvet. Den nya texten stämmer i båda |
| När ett gårdsdjur köps står det också att hagen eller ladan väljs i laggården. Förut stod det "under 🐾 Mina djur" | Mina djur finns inte i 3D-rummet. Laggårdens Verktyg fungerar för båda |

**Sådant som rör datan och koden**

| Val | Varför |
| --- | --- |
| Djuren går i omgångar och vilar emellan. På Låg går ett i taget, och rummet ritas högst 20 gånger i sekunden | En svag dator ska få vila |
| Draken blinkar inte | Annars måste rummet ritas hela tiden |
| All mat finns i ett register i `djur-mat.js`. En ny mat är en rad | Del N ska kunna lägga till mat utan odling |
| Ägg och djur tar lika stor plats på golvet | Inget flyttas när ägget kläcks |
| Det går inte att lägga ut mat utan nät. Eleven får veta det | Mysterymat kostar mynt och räknas på servern, som i 2D |

## Hastighet

Räknat i test, inte mätt på en riktig dator:

- 40 saker, fyra djur och ett ägg med skyltar, mat på golvet och hjärtan: 80 ritanrop, 102 med skuggan. Gränsen är 120.
- Fem djur i tio minuter: rummet ritas i 69 % av bilderna på Hög och 11 % på Låg. Utan djur, eller med minskad rörelse, två bilder i sekunden.

Bilder per sekund behöver mätas på Intel-kortet: `node admin/qa-rum3d-matning.mjs` (se [MATNING.md](../MATNING.md)).

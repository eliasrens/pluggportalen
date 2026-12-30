# Mätt på riktiga grafikkort (#980)

**De här mätningarna är gjorda på riktiga kort,** till skillnad från avsnitten om #976 och #978 längre ner: datorns NVIDIA RTX 4050 och dess
inbyggda Intel (ADL GT2). Webbläsaren var en egen Chrome utan fönster. Inget ändrades i systemet: kortet väljs med flaggor och en
miljövariabel för den processen (`kortval` i `skript/chrome.mjs`). `UNMASKED_RENDERER_WEBGL` visade rätt kort, och kantutjämningen (MSAA) var
på med 4 prov på båda.

## Elias bild

En bild som förstoras linjärt får ett mönster i andraderivatan, med frekvensen 1 − skalan (`skript/omsampling.py`).

| Bild | Mönster, i sidled och höjdled | Skala | Jämför |
| --- | --- | --- | --- |
| `image-1.png`, 30 december | 0,435, 23–25 gånger bruset | 0,565 | Starten vid 1656 × 953: 0,5651 |
| `image.png`, tidigare | 0,332, 14–21 gånger bruset | 0,668 | Starten plus ett steg: 0,6687 |
| Samma scen på RTX 4050, faktor 0,5651 | 0,435 | | |
| Samma scen på RTX 4050, faktor 0,6687 | 0,332 | | |
| Samma scen på RTX 4050, faktor 1 | inget | | |

- **Mätt:** skalan. Svarsplattans kant är 3 och hörnet ungefär 12 bildpunkter, som i CSS, så skärmens täthet är 1.
- **Avläst av Elias:** 166 bilder/s, faktor 1.00, duk 1656 × 953. Raden och bilden är alltså från olika tillfällen.
- **Räknat:** figuren står på det säkra flaket, efter fem rätt. Så långt kommer ingen på under ungefär 10 sekunder, och den första höjningen
  brukar komma efter 4. Då väntade skärpan inte, den satt fast.
- **Antaget:** varför. Tre sätt att fastna är återskapade (nedan). Omladdningen mitt i ett försök ger båda bildernas faktorer, men vilket som
  hände går inte att bevisa.

## De sex fallen

`node docs/qa-skarpa/skript/fall.mjs . nvidia` kör alla fall i Havshoppet på 1656 × 953. Byt `nvidia` mot `intel`, och lägg till `alla gruvan` för
Gruvan. `GANGER=3` kör tre varv, `S=20` spelar 20 sekunder per fall och `V=1` skriver hela tidslinjen. Tiden räknas från spelets första bild.
Före ändringen: [`980-sex-fall-fore.txt`](980-sex-fall-fore.txt).

Fliken göms på riktigt. Chrome utan fönster stannar på 60 bilder/s, så i fallen med 165 och 120–165 driver sidan spelet i en påhittad takt.
Ritandet är på riktigt även där.

## Vad en bild kostar

Spelet mäter tiden själv (`src/tre/kostnad.js`): rita, läs en bildpunkt, och ta tiden tills svaret kommer. Ett ritanrop återvänder innan kortet är klart,
men läsningen måste vänta. Att det fungerar syns på att tiden växer med antalet bildpunkter. Havshoppet, 1656 × 953, ms per bild
(`skript/kostnad.mjs`):

| Faktor | Bildpunkter | RTX 4050 | Intel | Processorn ritar |
| --- | --- | --- | --- | --- |
| 0,565 | 0,5 miljoner | 0,4–1,8 | 2,4–3,7 | 18–30 |
| 1 | 1,6 miljoner | 0,3–1,6 | 4,2–5,4 | 54–67 |
| 1,5 | 3,6 miljoner | 0,8–2,9 | 7,5–9,3 | 117–144 |
| 2 | 6,3 miljoner | 0,7–4,2 | 11,7–15 | 211–244 |

RTX-kortet sänker sin egen fart när det har lite att göra, så där är talen ojämna. Gränsen för att gå direkt är 6,7 ms vid 60 bilder/s.
Mätningen tar 30–35 ms på Intel, alltså ungefär två bildrutor, i samma ögonblick som bilden blir skarp. Säger den nej tar den ungefär en bildruta.

## Duken på skärmens bildpunkter

`skript/rutnat.mjs` lägger ränder på en bildpunkt över spelets duk. 1,00 = alla ränder är hela, 0 = de flyter ihop någonstans.

| Yta på skärmen | Täthet | Förut, i sidled och höjdled | Nu |
| --- | --- | --- | --- |
| 1102 × 768, 1656 × 953 | 1 | 1,00 och 1,00 | 1,00 och 1,00 |
| 1590 × 954 | 1,25 | 1,00 och 0,01 | 1,00 och 1,00 |
| 1589 × 953 | 1,25 | 0,02 och 0,01 | 1,00 och 1,00 |
| 1524 × 953 | 1,5 | 1,00 och 0,01 | 1,00 och 1,00 |
| 1523 × 955 | 1,5 | 0,02 och 1,00 | 1,00 och 1,00 |

På en skärm med täthet 1, som Elias, låg duken rätt hela tiden.

## Bilderna

`980-*-fore.webp`: före ändringen, med faktorn som fastnade. Samma utsnitt som Elias bild, 612 × 530 i skärmens egna bildpunkter, tagna på RTX 4050
med `skript/bild.mjs`.

# Skarp 3D-bild (#976), före och efter

**Faktorn är framtvingad i alla bilder i det här avsnittet.** Testwebbläsaren saknar grafikkort, ritar 5–20 bilder/s och höjs därför
aldrig av sig själv. Spelet stoppades mitt i en bild, och samma bild ritades två gånger: *före* med dagens
upplösning, *efter* med faktor 1. Bilderna visar skärpan, inte farten.

| Fönster | Yta bredvid menyn | Före | Efter |
| --- | --- | --- | --- |
| 1366 × 768 | 1102 × 768 | faktor 0,77, duk 850 × 592 | faktor 1, duk 1102 × 768 |
| 1920 × 1080 | 1656 × 1080 | faktor 0,53, duk 879 × 573 | faktor 1, duk 1656 × 1080 |

- `havshoppet-*-fore.webp`, `havshoppet-*-efter.webp`: Havshoppet på nivån Mellan.
- `gruvan-*-fore.webp`, `gruvan-*-efter.webp`: Gruvan i appen på nivån Mellan.
- `*-utsnitt-*.webp`: utsnitt i full storlek, före till vänster och efter till höger. Figuren, ett flak, en
  lykta och vågen närmast kameran.

Vågornas textur är 512 px i stället för 256. *Före*-bilderna av Havshoppet har den gamla storleken. Figurens
textur var oförändrad här (ändrad i #978, se nedan), och golvet i Gruvan också.
Siffrorna i svaren är vanlig HTML och var skarpa redan förut.

# Skarp figur (#978)

**Faktorn är framtvingad till 1 och mätningarna är gjorda utan grafikkort.** Filtreringen räknas då av processorn.
På ett riktigt grafikkort kan kanterna och farten skilja sig lite.

## Varför figuren var mjuk

Figurens bredd i skärmpunkter, faktor 1. Fönstrets höjd avgör, så vanlig yta och helskärm ger samma bredd.
Faktor 2 dubblar talen, men taket på 4 miljoner bildpunkter (#976) stannar vid ungefär 340–375.

| Fönster | Havshoppet | Gruvan | Figurens bild förut |
| --- | --- | --- | --- |
| 1366 × 768 | 151 | 147 | 256 |
| 1920 × 1080 | 225 | 206 | 256 |
| 2560 × 1440 | 310 | 275 | 256 |

Bilden var alltså för liten bara på de största skärmarna. Den andra orsaken är att grafikkortet blandar in nästa mindre
version av bilden (mipmap). Därför hjälper en större bild nästan inte alls ensam. Kantskärpan mot en idealisk bild (1,00),
figuren 225 punkter bred, och texturminnet med mipmaps:

| Bild | Utan ändrad filtrering | Med −0,75 | Havshoppet, 2 bilder | Gruvan, 4 bilder och hackan |
| --- | --- | --- | --- | --- |
| 256 (förut) | 0,69 | 0,86 (mätt med −1) | 1,2 MB | 2,5 MB |
| **512 (vald)** | 0,69 | 0,99 | 4,6 MB | 10,0 MB |
| 768 | 0,71 | 1,03 | 10,4 MB | 22,5 MB |

512 är lika skarp som 768 upp till ungefär 400 punkter. Extra texturminne: 3,5 MB i Havshoppet och 7,5 MB i Gruvan.
Canvasarna i datorns eget minne växer också, med 2,6 och 5,6 MB. Allt släpps när spelet stängs.

## Flimmer på en liten figur

Figuren glider tre punkter i steg om en åttondel. Talet är hur ryckigt punkterna ändras, 1,00 = idealet.

| Figurens bredd | 256, förut | 512 utan ändring | 256 med −0,75 | 512 med −0,75 (vald) | 512 utan mipmaps |
| --- | --- | --- | --- | --- | --- |
| 77 (390 × 844) | 0,99 | 0,99 | 2,84 | 2,79 | 33 |
| 46 (samma, nivå Låg) | 0,69 | 0,71 | 2,05 | 2,10 | 62 |

Skarpare kanter rycker alltså lite mer än mjuka, men är långt från det flimmer som syns utan mipmaps.

## Starttid, processorn strypt 4×, medianer av 17 turvisa starter

| | Före | Efter | Median av skillnaden par för par |
| --- | --- | --- | --- |
| Havshoppet | 1133 ms | 1166 ms | −1 ms |
| Gruvan | 2277 ms | 2370 ms | +77 ms |

Andra körningar på datorn störde (spridningen är stor). Bara figuren i Gruvan, rita och ladda upp: 119 → 192 ms.
Att rita Havshoppets två bilder tog högst 110 ms. Gränsen är 3500 ms.

## Bilderna

`figur-*.webp`: utsnitt i full storlek ur spelen, före till vänster och efter till höger, i samma ögonblick.
`figurer-alla-42.webp`: alla figurer, fram och bak, med ett plagg per plats, i den nya storleken. 2D-bilden är ur 2D-versionen.

## Alla figurer

Kantskärpa före → efter, 225 punkter bred, 1,00 = idealet. Storlek och plats skiljer högst 1 punkt, och inget når bildens kant.
Alla 42 figurer och 70 plagg är ritade som former. Inget är en färdig bild med fast storlek, så inget blir kvar mjukt.

| Figur | Fram | Bak |
| --- | --- | --- |
| fox | 0,66 → 0,96 | 0,66 → 0,97 |
| owl | 0,66 → 0,92 | 0,67 → 0,93 |
| cat | 0,66 → 0,96 | 0,68 → 0,97 |
| dog | 0,66 → 0,93 | 0,67 → 0,93 |
| panda | 0,65 → 0,95 | 0,66 → 0,95 |
| frog | 0,68 → 0,95 | 0,68 → 0,96 |
| unicorn | 0,65 → 0,94 | 0,66 → 0,95 |
| dragon | 0,65 → 0,94 | 0,65 → 0,94 |
| lion | 0,65 → 0,95 | 0,66 → 0,96 |
| penguin | 0,65 → 0,93 | 0,70 → 0,95 |
| koala | 0,65 → 0,95 | 0,66 → 0,96 |
| robot | 0,64 → 0,92 | 0,66 → 0,93 |
| bjorn | 0,65 → 0,96 | 0,66 → 0,97 |
| tiger | 0,64 → 0,93 | 0,65 → 0,93 |
| rabbit | 0,65 → 0,94 | 0,65 → 0,95 |
| pig | 0,66 → 0,93 | 0,67 → 0,94 |
| cow | 0,64 → 0,95 | 0,64 → 0,95 |
| monkey | 0,64 → 0,93 | 0,67 → 0,95 |
| hamster | 0,65 → 0,95 | 0,66 → 0,97 |
| mouse | 0,64 → 0,93 | 0,65 → 0,93 |
| chick | 0,65 → 0,96 | 0,66 → 0,97 |
| sheep | 0,64 → 0,93 | 0,65 → 0,93 |
| hedgehog | 0,64 → 0,95 | 0,65 → 0,96 |
| wolf | 0,64 → 0,93 | 0,69 → 0,95 |
| deer | 0,65 → 0,95 | 0,67 → 0,96 |
| raccoon | 0,65 → 0,94 | 0,65 → 0,95 |
| turtle | 0,68 → 0,96 | 0,68 → 0,97 |
| bee | 0,64 → 0,92 | 0,67 → 0,93 |
| elephant | 0,66 → 0,96 | 0,67 → 0,96 |
| goat | 0,64 → 0,92 | 0,65 → 0,92 |
| hw-av-spoke | 0,64 → 0,94 | 0,65 → 0,95 |
| hw-av-fladdermus | 0,64 → 0,92 | 0,66 → 0,92 |
| hw-av-pumpgubbe | 0,66 → 0,96 | 0,67 → 0,97 |
| hw-av-mumie | 0,64 → 0,93 | 0,65 → 0,93 |
| hw-av-haxkatt | 0,66 → 0,97 | 0,66 → 0,98 |
| hw-av-vampyr | 0,65 → 0,93 | 0,67 → 0,96 |
| jul-av-pepparkaksgubbe | 0,64 → 0,95 | 0,66 → 0,96 |
| jul-av-snogubbe | 0,64 → 0,93 | 0,65 → 0,93 |
| jul-av-ren | 0,66 → 0,97 | 0,68 → 0,99 |
| jul-av-pingvin | 0,67 → 0,93 | 0,70 → 0,94 |
| jul-av-isbjorn | 0,66 → 0,94 | 0,66 → 0,95 |
| jul-av-tomtenisse | 0,66 → 0,94 | 0,67 → 0,94 |

Halsbandet `parlhalsband` och `amulett` har ett fel sedan tidigare (attributet stroke står två gånger). Bär eleven ett av dem
ritas figuren utan några kläder alls. Tabellen och kartan använder halsduk och medalj i stället.

## Kurragömma och Matchdagen (uträknat, inget är ändrat)

| Figurens bredd i ritade punkter | 1366 × 768 | 1920 × 1080 | Bildens bredd |
| --- | --- | --- | --- |
| Kurragömma, Låg och Mellan (Mellan har faktor 1) | 128 | 192 | 256 |
| Kurragömma, Hög på en skärm med faktor 2 | 256 | 384 | 256 |
| Matchdagen, planens högsta höjd, målkameran, faktor 1 | 53 | 53 | 128 |
| Matchdagen, firandet efter finalen, faktor 1,5 (taket) | 97 | 97 | 128 |

Bara Kurragömma på Hög på en stor, tät skärm förstorar bilden, och när kameran dras in nära figuren. Den mjuka filtreringen finns
i båda spelen.

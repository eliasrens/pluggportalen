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

Yta 1656 × 953. Tiden till full skärpa räknas från spelets första bild. Före: en körning per fall. Efter: tre eller fyra, minsta och största värdet.

| Fall | Havshoppet före, RTX | Havshoppet efter, RTX | Havshoppet efter, Intel | Gruvan före, RTX | Gruvan efter, RTX | Gruvan efter, Intel |
| --- | --- | --- | --- | --- | --- | --- |
| 1. Ny flik | 14,2 s | 1,2–1,4 s | 0,9–1,0 s | 14,0 s | 1,3 s | 13,9–14,0 s |
| 2a. Öppnad i bakgrunden | 14,0 s | 0,8–0,9 s | 0,7–1,3 s | 14,0 s | 0,8 s | 14,0 s |
| 2b. Dold 5 s mitt i en höjning | 21,0 s | 1,2–1,3 s | 1,0 s | 20,4 s | 1,3–1,4 s | 20,4–20,5 s |
| 3a. Omladdad | 14,3 s | 0,8 s | 0,8–0,9 s | 14,0 s | 0,8 s | 9,7–14,0 s |
| 3b. Omladdad mitt i en höjning | **aldrig**, 0,56 | 0,8 s | 0,8–0,9 s | **aldrig**, 0,56 | 0,8 s | 2,4–14,0 s |
| 4a. 165 Hz (simulerad skärm) | 14,3 s | 0,6 s | 14,0–14,1 s | 13,9 s | 0,6–0,7 s | 14,0 s |
| 4b. 120–165 Hz (simulerad skärm) | **aldrig**, 0,56 | 0,6 s | 14,0–14,1 s | **aldrig**, 0,56 | 0,6 s | 14,0 s |
| 5a. Ny storlek en gång | 16,0 s | 1,2–1,4 s | 1,0 s | 19,3 s | 1,3–1,4 s | 19,3 s |
| 5b. Ny storlek 8 gånger på 14 s | 21,5 s | 12,0–12,1 s | 1,0 s | 25,9 s | 1,3–1,4 s | 25,8 s |
| 6a. Ett hack i starten | 16,5 s | 1,2–1,4 s | 1,0 s | 16,0 s | 1,3–1,4 s | 11,0–15,3 s |
| 6b. Två hack i samma försök | **aldrig**, 0,56 | 1,3–1,4 s | 1,0 s | **aldrig**, 0,56 | 1,3–1,4 s | 1,2–16,0 s |

- **Slutet:** alla 136 körningar i tabellen slutade på 1,00.
- **Vilken kod:** fall 1–5 är körda på f457003a och fall 6 på 83566389. Emellan rättades ett fel som de här körningarna hittade: efter två hack
  väntade Intel-kortet i Gruvan 80 sekunder på nästa mätning i stället för 5. Där blev 6b aldrig skarp i 2 av 3 körningar på 24 s.
- **5b på RTX, Havshoppet:** fönstret ändrades var 1,8 s i 14 s, och varje byte börjar om mätningen.
- **6b:** tiden är till första gången. De två hacken sänkte sedan bilden till 0,56, och efter ungefär 6 s var den skarp igen. Gruvan på Intel behövde 16 s.
- **Intel** får inte gå direkt i 165 Hz eller i Gruvan: där är marginalen för liten. Då gäller stegen, som förut.
- **Intel i Gruvan ligger på gränsen.** I tidigare körningar samma dag slutade den ibland på 0,94, både före och efter ändringen.
- **Kravet på 2 sekunder** klaras alltså av RTX-kortet, utom medan fönstret ändras hela tiden. Intel klarar det i Havshoppet på 60 Hz. I övrigt gör den
  det inte, för att en dator med liten marginal ska få pröva sig fram.

Fliken göms på riktigt, sidan laddas om på riktigt och hacken är en upptagen processor. Chrome utan fönster stannar på 60 bilder/s, så i fallen med 165
och 120–165 driver sidan spelet i en påhittad takt. Ritandet är på riktigt även där.

Rådata: [`980-sex-fall-fore.txt`](980-sex-fall-fore.txt) och [`980-sex-fall-efter.txt`](980-sex-fall-efter.txt).

## En svag dator

När processorn ritar (`mjuk`, 1656 × 953, 14 s) startar och slutar Havshoppet likadant före och efter: 26 bilder/s, nivå Mellan, faktor 0,56, i sju
varvade körningar av varje version. I en av sju med bara den direkta höjningen (utan FINARE) hann ett vanligt steg till 0,67 börja efter 11 s, enligt
de gamla reglerna. Takten ligger nära gränsen på 24 bilder/s, så vid annan last på datorn blev det ibland Låg, i både den gamla och den nya koden.
För 12, 20, 27, 30 och 45 bilder/s är vägen exakt densamma i de simulerade testerna (`test/tre-direkt-980.test.js`).

## Skärmens täthet

RTX 4050, en ny flik per rad, ytan 1366 × 768 eller 1920 × 1080 på skärmen, alltså mindre i CSS-bildpunkter när tätheten är högre:

| Skärm | Täthet | Havshoppet, full skärpa efter | Gruvan |
| --- | --- | --- | --- |
| 1366 × 768 | 1 | 1,2 s | 1,3 s |
| 1366 × 768 | 1,25 | 1,4 s | 1,5 s |
| 1366 × 768 | 1,5 | 1,3 s | 1,4 s |
| 1920 × 1080 | 1 | 1,4 s | 1,4 s |
| 1920 × 1080 | 1,25 | 1,2 s | 1,3 s |
| 1920 × 1080 | 1,5 | 1,4 s | 1,4 s |

## Kör om mätningarna

Från projektets mapp. `.` är koden som ska mätas. `nvidia` och `intel` är korten i den här datorn, `mjuk` låter processorn rita.

```bash
mkdir -p /tmp/h980 && export TMPDIR=/tmp/h980          # Chrome klarar inte en lång sökväg
S=9 GANGER=3 node docs/qa-skarpa/skript/fall.mjs . nvidia alla hopp | tee fall.txt      # de sex fallen, 7 min
S=24 GANGER=3 node docs/qa-skarpa/skript/fall.mjs . intel alla gruvan | tee -a fall.txt # 17 min
python3 docs/qa-skarpa/skript/tabell.py fall.txt       # en rad per fall
STORLEK=1536x864 DPR=1.25 S=8 V=1 node docs/qa-skarpa/skript/fall.mjs . nvidia 1 hopp   # en täthet, med tidslinje
node docs/qa-skarpa/skript/kostnad.mjs . intel         # ms per bild och faktor
node docs/qa-skarpa/skript/hack.mjs . intel hopp       # hur länge mätningen tar, och om den märks
node docs/qa-skarpa/skript/rutnat.mjs .                # duken på skärmens bildpunkter
node docs/qa-skarpa/skript/sidor.mjs . nvidia          # raden i de tre förhandsvisningarna
```

Samma fall före ändringen: `git worktree add <mapp> 0d042448` och `<mapp>` i stället för `.`. Kör inget annat tungt samtidigt.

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

**Så länge tar mätningen** (`skript/hack.mjs`, 1656 × 953):

| Kort | Mätningen | Längsta bildruta runt den | Annars |
| --- | --- | --- | --- |
| RTX 4050, Havshoppet | 10–12 ms | 17 ms | 17 ms |
| Intel, Havshoppet | 65–78 ms | 50–67 ms, en gång | 17 ms |
| Intel, Gruvan | 72–81 ms, eller 31–39 ms när den säger nej direkt | 67 ms | 33 ms |

På Intel blir det alltså en enda längre bildruta, i samma ögonblick som bilden blir skarp. En dator under 54 bilder/s mäts aldrig.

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

Samma utsnitt som Elias bild, 612 × 530 i skärmens egna bildpunkter, tagna på RTX 4050 med `skript/bild.mjs`. Spelet är stoppat i samma ögonblick.

- `980-*-fore.webp`: före ändringen, med faktorn som fastnade (0,565 på 1920, 0,772 på 1366).
- `980-*-efter.webp`: samma bild i full skärpa, faktor 1,00.

## Finare än skärmen

Vid faktor 1 är bilden skarp, men en tunn linje på ett flak blir streckad och sneda kanter lite trappiga. Därför jämfördes sätten att få jämnare kanter,
på samma stoppade ögonblick (RTX 4050, 1656 × 953):

| Sätt | Vad som syns | Val |
| --- | --- | --- |
| Faktor 1,39 | Nästan ingen vinst, och ljusa hack längs en ytterkant | Nej, minst 1,45 gånger |
| Faktor 1,59 | Jämnare ytterkant, lugnare tunna linjer | Ja, så mycket som ryms i 4 miljoner bildpunkter här |
| Faktor 2 | Bäst, men skillnaden mot 1,59 är liten | Ja, där ytan är mindre |
| 8 prov i stället för 4 (MSAA) | Jämna kanter, men skuggan blev för ljus, och det krävs en extra rityta | Nej |
| Figuren utan förskjutning, eller med −1,5 | Mjukare, eller hackiga kanter | Nej, −0,75 är kvar |
| Figurens bild i 1024 bildpunkter i stället för 512 | Ingen skillnad | Nej |

**Titta på de här, i full storlek:**

- `980-havshoppet-1920-jamfor.webp` och `980-gruvan-1920-jamfor.webp`: före, 1,00 och 1,59 bredvid varandra, i skärmens egna bildpunkter.
- `980-kanter-6x.webp`: flakets kant sex gånger förstorad, i alla faktorer och med 8 prov.
- `980-figuren-3x.webp`: figurens filtrering tre gånger förstorad.

**Skillnaden mellan före och 1,00 är stor. Den mellan 1,00 och 1,59 är liten.**

**Så fungerar det** (FINARE i `src/tre/skarpa.js`): först full skärpa. När den har hållit i två sekunder mäts det igen, och ryms den finare bilden i 40 % av
tiden till nästa bild ritas den. Stegen leder aldrig dit. Går det inte bra blir det full skärpa igen, aldrig starten, och fliken låses inte.

Resultat, 1656 × 953 ([`980-sex-fall-finare.txt`](980-sex-fall-finare.txt), 66 körningar):

- **RTX 4050:** full skärpa lika fort som i tabellen ovan, sedan 1,59 efter 3–4 s. Med två hack i början: 1,59 efter ungefär 12 s.
- **Intel:** stannar på 1,00 i alla fall i båda spelen, och den finare bilden ritas inte ens på prov.
- **Andra skärmar på RTX 4050:** 2,00 vid 1366 × 768 och 1,50 vid 1920 × 1080. Vid täthet 1,25 blir det 2,00 och 1,91, alltså 1,6 och 1,5 gånger skärmen.
  Vid täthet 1,5 stannar den på skärmens egen, för vinsten blir för liten.
- **Simulerat:** en dator som är snabb i mätningen men långsam i spelet, eller som blir varm, går tillbaka till 1,00 inom några sekunder.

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

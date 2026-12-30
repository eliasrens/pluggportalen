# Skarp 3D-bild (#976), före och efter

**Faktorn är framtvingad i alla bilder.** Testwebbläsaren saknar grafikkort, ritar 5–20 bilder/s och höjs därför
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

# Saker som kan stå i ett rum

Hör till [INVENTERING.md](INVENTERING.md). 106 varor ur katalogen (`src/shop-items.js` och de som `loadCollectionArt()` lägger till),
plus pokaler, fönstret och djuren längst ner. Id, namn, grupp och matta kommer ur koden.

**Måtten är i meter**, en enhet = en meter (bredd × djup, sedan höjd). För de 22 sakerna som skissen har kommer bredd och djup därifrån.
För resten är de **förslag** i rutnätets steg om 0,5 m, valda så att de passar bredvid skissens möbler. Receptet får ändra dem.

**Slag:** *golv* · *matta* (platt, inget stöter i den) · *vägg* · *tak* (hänger i 2D var som helst; skissen har inget tak,
så B2 kan behandla den som en väggsak högt upp) · *liten* (får stå på ett bord) · *bord 0,8* (har en yta på den höjden).
Bara slaget *vägg* för `kok-hylla`, `kok-overskap` och `kok-flakt` finns i katalogen (`vagg`). För övriga är slaget ett förslag:
2D låter all dekor hänga fritt.

## 🍽️ Matplats

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `stol` | Pall | 0,5 × 0,5 | 0,5 | golv |  | ja | ja |
| `matbord` | Matbord | 2 × 1,5 | 0,8 | bord 0,8 |  |  | ja |
| `bordslopare` | Bordslöpare med ljus | 1 × 0,5 | 0,3 | liten | ja |  |  |
| `barstol` | Barstol | 0,5 × 0,5 | 0,8 | golv |  | ja |  |
| `koksstol` | Köksstol | 0,5 × 0,5 | 0,9 | golv |  | ja |  |
| `barnstol` | Barnstol | 0,5 × 0,5 | 1 | golv |  | ja |  |
| `matbank` | Bänk med ryggstöd | 1,5 × 0,5 | 0,9 | golv |  | ja |  |
| `cafebord` | Bord för två | 1 × 1 | 0,8 | bord 0,8 |  |  |  |
| `rundbord` | Runt matbord | 1,5 × 1,5 | 0,8 | bord 0,8 |  |  |  |
| `langbord` | Långbord | 2,5 × 1 | 0,8 | bord 0,8 |  |  |  |

## 🛏️ Sovrum

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `sang` | Säng | 1,5 × 2,5 | 1,1 | golv |  | ja | ja |
| `enkelsang` | Enkelsäng | 1 × 2 | 1 | golv |  | ja |  |
| `vaningsang` | Våningssäng | 1,5 × 2,5 | 2,2 | golv |  | ja |  |
| `hangmatta` | Hängmatta | 2 × 1 | 1,4 | golv |  | ja |  |
| `golvmadrass` | Golvmadrass | 1 × 2 | 0,25 | golv |  | ja |  |
| `nattduksbord` | Nattduksbord | 0,5 × 0,5 | 0,6 | bord 0,6 |  |  | ja |

## 🛋️ Vardagsrum

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `lampa` | Golvlampa | 0,5 × 0,5 | 1,8 | golv | ja |  | ja |
| `tv` | TV | 1,5 × 0,5 | 1,4 | golv |  |  | ja |
| `matta` | Mysmatta | 2,5 × 2 | 0,03 | matta |  |  | ja |
| `sittpuff` | Sittpuff | 1 × 1 | 0,6 | golv |  | ja | ja |
| `fatolj` | Fåtölj | 1 × 1 | 1,2 | golv |  | ja | ja |
| `soffa` | Soffa | 2,5 × 1 | 1,1 | golv |  | ja | ja |
| `gungstol` | Gungstol | 1 × 1 | 1,2 | golv |  | ja |  |

## 📦 Förvaring & övrigt

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `bokhylla` | Bokhylla | 1,5 × 0,5 | 1,86 | bord 1,86 |  |  | ja |
| `dator` | Dator | 1 × 0,5 | 0,6 | liten |  |  | ja |
| `byra` | Byrå | 1 × 0,5 | 0,92 | bord 0,92 |  |  | ja |
| `skrivbord` | Skrivbord | 1,5 × 1 | 0,79 | bord 0,79 |  |  | ja |
| `garderob` | Garderob | 1 × 0,5 | 2 | golv |  |  |  |

## 🍳 Kök

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `kylskap` | Kylskåp | 1 × 1 | 1,95 | golv |  |  | ja |
| `kok-hylla` | Kökshylla med burkar | 1 × vägg | 0,5 | vägg |  |  |  |
| `kok-mikro` | Mikrovågsugn | 0,5 × 0,5 | 0,35 | liten |  |  |  |
| `kok-bank` | Köksbänk | 1 × 1 | 0,9 | bord 0,9 |  |  |  |
| `kok-overskap` | Väggskåp | 1 × vägg | 0,75 | vägg |  |  |  |
| `kok-hornbank` | Hörnbänk | 1,5 × 1,5 | 0,9 | bord 0,9 |  |  |  |
| `kok-flakt` | Köksfläkt | 1 × vägg | 1 | vägg |  |  |  |
| `kok-diskho` | Diskbänk med kran | 1 × 1 | 0,9 | golv |  |  |  |
| `kok-diskmaskin` | Diskmaskin | 1 × 1 | 0,9 | bord 0,9 |  |  |  |
| `kok-spis` | Spis med ugn | 1 × 1 | 0,9 | golv |  |  |  |
| `kok-ugn` | Ugnsskåp | 1 × 1 | 2 | golv |  |  |  |
| `kok-o` | Köksö | 2 × 1 | 0,9 | bord 0,9 |  |  |  |
| `kok-kylfrys` | Kyl och frys | 1 × 1 | 2 | golv |  |  |  |

## 🛁 Badrum

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `badrumsmatta` | Badrumsmatta | 1,5 × 1 | 0,03 | matta |  |  |  |
| `tvattkorg` | Tvättkorg | 0,5 × 0,5 | 0,7 | golv |  |  |  |
| `handdukstork` | Handdukstork | 1 × 0,5 | 1,2 | golv |  |  |  |
| `toalett` | Toalett | 0,5 × 1 | 0,9 | golv |  | ja |  |
| `handfat` | Handfat med spegel | 1 × 0,5 | 1,8 | golv |  |  |  |
| `dusch` | Duschhörna | 1 × 1 | 2,2 | golv |  |  |  |
| `badkar` | Badkar | 2 × 1 | 0,7 | golv |  |  |  |
| `tvattmaskin` | Tvättmaskin | 1 × 1 | 0,9 | bord 0,9 |  |  |  |

## Djur

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `varmelampa` | Värmelampa | 0,5 × 0,5 | 0,8 | liten | ja |  |  |

## Dekor

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `krukvaxt` | Krukväxt | 0,5 × 0,5 | 1,1 | golv |  |  | ja |
| `poster-varld` | Världskarta | 1,5 × vägg | 1 | vägg |  |  | ja |
| `tavla` | Tavla | 1 × vägg | 1 | vägg |  |  | ja |
| `stjarnor` | Stjärnljus | 1,5 × vägg | 1 | vägg | ja |  |  |
| `regnbage` | Regnbåge | 1,5 × vägg | 1 | vägg |  |  |  |
| `akvarium` | Akvarium | 1 × 0,5 | 0,5 | liten |  |  | ja |
| `girlang` | Vimpelgirlang | 2 × vägg | 0,5 | vägg |  |  |  |
| `ballonger` | Ballongbukett | 0,5 × 0,5 | 1,6 | golv |  |  |  |
| `kaktus` | Kaktus | 0,5 × 0,5 | 0,6 | liten |  |  |  |
| `vaggklocka` | Väggklocka | 0,5 × vägg | 0,5 | vägg |  |  | ja |
| `nallebjorn` | Nallebjörn | 0,5 × 0,5 | 0,6 | liten |  |  | ja |
| `lavalampa` | Lavalampa | 0,5 × 0,5 | 0,5 | liten | ja |  | ja |
| `discokula` | Discokula | 0,5 × 0,5 | 0,5 | tak | ja |  |  |
| `spegel` | Golvspegel | 1 × 0,5 | 1,8 | golv |  |  |  |
| `pokal` | Guldpokal | 0,5 × 0,5 | 0,5 | liten |  |  |  |
| `teleskop` | Teleskop | 1 × 1 | 1,5 | golv |  |  |  |

## Halloween

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `hw-pumpalykta` | Pumpalykta | 0,5 × 0,5 | 0,5 | liten | ja |  |  |
| `hw-spindelnat` | Spindelnät | 1 × vägg | 1 | vägg |  |  |  |
| `hw-fladdermusgirlang` | Fladdermusgirlang | 2 × vägg | 0,5 | vägg |  |  |  |
| `hw-godisskal` | Skål med godis | 0,5 × 0,5 | 0,3 | liten |  |  |  |
| `hw-haxkvast` | Häxkvast | 0,5 × 0,5 | 1,5 | golv |  |  |  |
| `hw-ljusstake` | Ljusstake | 0,5 × 0,5 | 0,6 | liten | ja |  |  |
| `hw-spokgardin` | Spökgardin | 2 × vägg | 2 | vägg |  |  |  |
| `hw-skelettfigur` | Skelettfigur | 0,5 × 0,5 | 1,4 | golv |  |  |  |
| `hw-kristallkula` | Kristallkula | 0,5 × 0,5 | 0,4 | liten | ja |  |  |
| `hw-halloweenmatta` | Halloweenmatta | 2,5 × 2 | 0,03 | matta |  |  |  |
| `hw-spoklampa` | Spöklampa | 0,5 × 0,5 | 1,8 | golv | ja |  |  |
| `hw-haxkittel` | Häxkittel | 1 × 1 | 0,9 | golv |  |  |  |

## Mysterylådan

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `myst-lyktglob` | Lyktglob | 0,5 × 0,5 | 0,6 | liten | ja |  |  |
| `myst-svamplykta` | Svamplykta | 0,5 × 0,5 | 0,8 | golv | ja |  |  |
| `myst-kristallklunga` | Kristallklunga | 1 × 0,5 | 0,7 | golv | ja |  |  |
| `myst-lyktstolpe` | Sagolykta | 0,5 × 0,5 | 2 | golv | ja |  |  |
| `myst-regnbagsfontan` | Regnbågsfontän | 1 × 1 | 1,2 | golv |  |  |  |
| `myst-trollportal` | Trollportal | 1,5 × 0,5 | 2 | golv | ja |  |  |

## 🍰 Mat

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `mat-kakor` | Fat med kakor | 0,5 × 0,5 | 0,25 | liten |  |  |  |
| `mat-bullar` | Fat med bullar | 0,5 × 0,5 | 0,25 | liten |  |  |  |
| `mat-glass` | Skål med glass | 0,5 × 0,5 | 0,25 | liten |  |  |  |
| `mat-frukt` | Fruktskål | 0,5 × 0,5 | 0,25 | liten |  |  |  |
| `mat-mackor` | Fat med mackor | 0,5 × 0,5 | 0,25 | liten |  |  |  |
| `mat-pannkakor` | Pannkakor med sylt | 0,5 × 0,5 | 0,25 | liten |  |  |  |
| `mat-soppa` | Soppgryta | 0,5 × 0,5 | 0,25 | liten |  |  |  |
| `mat-tacos` | Tacotallrik | 0,5 × 0,5 | 0,25 | liten |  |  |  |
| `mat-pizza` | Pizza | 0,5 × 0,5 | 0,25 | liten |  |  |  |
| `mat-tarta` | Tårta | 0,5 × 0,5 | 0,25 | liten |  |  |  |

## Jul

| Id | Namn | Yta | Höjd | Slag | Lyser | Sitta | I skissen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `jul-adventsljusstake` | Adventsljusstake | 1 × 0,5 | 0,5 | liten | ja |  |  |
| `jul-julstjarna` | Julstjärna i fönstret | 0,5 × vägg | 0,75 | vägg | ja |  |  |
| `jul-pepparkaksfat` | Pepparkaksfat | 0,5 × 0,5 | 0,2 | liten |  |  |  |
| `jul-julbock` | Liten julbock | 0,5 × 0,5 | 0,5 | liten |  |  |  |
| `jul-tomtefigur` | Tomtefigur | 0,5 × 0,5 | 0,6 | liten |  |  |  |
| `jul-julstrumpa` | Julstrumpa | 0,5 × vägg | 0,75 | vägg |  |  |  |
| `jul-snoglob` | Snöglob | 0,5 × 0,5 | 0,4 | liten |  |  |  |
| `jul-ljusslinga` | Ljusslinga | 2 × vägg | 0,5 | vägg | ja |  |  |
| `jul-mistel` | Mistel | 0,5 × 0,5 | 0,5 | tak |  |  |  |
| `jul-julmatta` | Julmatta | 2,5 × 2 | 0,03 | matta |  |  |  |
| `jul-oppen-spis` | Öppen spis med strumpor | 1,5 × 0,5 | 1,3 | bord 1,3 | ja |  |  |
| `jul-julgran` | Julgran med pynt | 1 × 1 | 2,2 | golv | ja |  |  |

## Det som inte är varor

| Vad | Nyckel | Yta | Höjd | Anmärkning |
| --- | --- | --- | --- | --- |
| Hitta rätt-pokal | `hrpokal-<kartpaket>` | 0,5 × 0,5 | 0,6 | Liten. En per karta som eleven leder. Skylt med kartans namn |
| Schackpokal | `hrpokal-schack-<pokal>` | 0,5 × 0,5 | 0,6 | Liten. Ur `schack.pokaler` |
| Fönstret | `tre.fonster` | 1,5 × vägg | 1,5 | I skissen. Ett per rum, köps inte |
| Dörren | – | 1 × vägg | 2 | I skissen. Fast, går inte att flytta |
| Mysterymat | `floorApples[]` | 0,5 × 0,5 | 0,2 | Läggs på golvet, äts av djuren. Finns inte i lådan |
| Husdjur, vanliga djur, gårdsdjur, ägg, Bråkdraken | `tre.djur` | – | – | Högst 5 per rum. Skissen har exempel på djur, resten byggs i djurdelen |

Finns i `ownedItems` men hör inte hemma i rummet: kläder, figurer, husskal, rumsköp, trädgårdssaker, frön, gårdens
uppgraderingar och ägget som vara (`mystery-egg`). Lådan visar dem inte.

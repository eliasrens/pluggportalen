# QA-rapport: Mitt rum i 3D (epic #1008, slutkontroll #1024)

**3D-rummet fungerar, och inget som eleverna har i dag ändras.** @@SLUTSATS@@ Det är inte infört i `main` och inte utlagt.
**Ingen elevdator är provad.**

## Innan det läggs ut

Den som sköter utläggningen gör det här, i den här ordningen, **efter ditt ja**:

1. **Reglerna läggs ut före mergen.** Annars kan läraren inte slå på Rumstid. Kommandot står överst i [RUM-3D.md](RUM-3D.md).
2. **Taggen `rum-2d-sista`** sätts på den sista committen på `main` före mergen, och pushas. Utan den fungerar inte
   [vägen tillbaka till 2D](RUM-3D.md#vägen-tillbaka).
3. Sedan mergas epicen. Inga functions behöver läggas ut.

## Sammanfattning till Elias

### Klart

- **Rummet:** första gången är 3D-rummet tomt. Allt eleven äger ligger i lådan, och högst fem djur får plats i varje rum.
- **Det gamla rummet är orört.** I en hel runda jämfördes 572 uppgifter i databasen före och efter. Alla var lika. Det enda nya var 3D-rummet och listan som klassbyn alltid sparar.
- **Inne i rummet:** eleven går, sitter, sover, tänder lampor, äter, sköter djuren, byter kläder och går genom dörren till nästa rum.
- **Rumstid** är av från början. Läraren slår på den för en klass, och då börjar klockan utan att eleven laddar om.
- **Besök** hos klasskamrater fungerar, och inget sparas under besöket.
- **Farten:** som sämst 58 bilder i sekunden i medel på en bärbar dator med inbyggd Intel-grafik ([§3](#3-farten)).
- **Gården** är gömd, men allt på den ligger kvar. Den går att slå på igen ([§6](#6-gården)).

### Kvar

@@KVAR@@
- **Prova på en av elevernas HP-datorer** innan klasserna får det. Vi vet inte hur rummet går där.
- Prova också med fingret på en riktig telefon eller surfplatta. Här är pekskärmen bara efterliknad.
- Minnet ökade med 1,4 MB när rummet öppnades elva gånger i rad. Varför är inte undersökt.

### Så provspelar du

Starta i en terminal:

```
cd /home/elias/.barista/worktrees/pluggportalen/epics/1008-mitt-rum-i-3d-m-blera-g-in-och-flera-rum-230d4f/pluggportalen
PORT=4175 node server.mjs
```

Får du felet `EADDRINUSE` är förhandsvisningen redan igång. Öppna då bara adresserna. Allt är låtsaselever, och inget når den riktiga databasen.

| Vad | Adress |
| --- | --- |
| Alva: tre rum och tio djur | <http://localhost:4175/preview/preview-rum-3d-app.html?reset&som=elev1> |
| Cleo: sju rum och en full låda | <http://localhost:4175/preview/preview-rum-3d-app.html?reset&som=elev3> |
| Frida: Rumstid på, kort tid | <http://localhost:4175/preview/preview-rum-3d-app.html?reset&som=elev6&tid=1&snabb=30> |

1. Som Alva: dra ut en soffa, en säng, ett bord och ett djur. Tryck på **Gå in i rummet**. Gå med pilarna och tryck E vid soffan.
2. Tryck på **Gå ut** och gå till klassbyn. Klicka på Danas hus.
3. Som Frida: tryck på **Gå in i rummet** och vänta ungefär en minut. Räkna två tal och gå in igen. Knappen **Byt Rumstid i 4B** är lärarens reglage.

`?reset` börjar om från början. Ta bort det ur adressen om du vill ladda om och se att allt står kvar.

### Känn efter

1. **Kameran:** snurrar, lutar och zoomar rummet lagom?
2. **Gången:** är farten bra, och följer kameran med som du vill?
3. **Rumstiden:** är 5 minuter från start, 10 sekunder per mynt och högst 20 minuter per dag rätt?

### Val vi gjorde åt dig

Säg till om du vill ändra något. De här märks mest:

- **Rummet**
  - Ägg räknas som djur och tar en av de fem platserna.
  - Ett rum rymmer 60 saker.
  - Saker går att vrida men inte att spegelvända. Dörrarna sitter fast.
  - Ett djur byter rum genom lådan, inte genom dörren.
  - De tre första lamporna lyser upp rummet på kvällen. Resten har bara en ljus skärm. Fler ljus gör en svag dator långsam.
  - Kväll och släckta lampor gäller bara i fliken och sparas inte.
- **Djuren och maten**
  - Bråkdraken står helt stilla, och den växer långsammare än i 2D så att den alltid får plats.
  - Hästen, kon och grisen får hö, som är gratis. Skörden ligger kvar tills gården visas igen.
  - En rätt som äts upp ligger hel i lådan igen, som förut.
- **Figuren**
  - Saknas figuren eller ett plagg i 3D visas hela figuren som platt bild, så att inget plagg försvinner.
- **Besök**
  - En kamrat som inte har möblerat i 3D har ett tomt rum, med en rad som säger det. De gamla möblerna visas inte.
  - Besökaren får sitta, sova och tända lampor. Maten går inte att äta.
- **Rumstid**
  - Högst 20 minuter per dag gäller all tid, också den eleven räknar ihop.
  - Mynt från Prov, Live och Mattematchen ger ingen tid. Gårdsdjurens gåva gör det inte heller.
  - Besök hos en kamrat kostar ingen tid.
  - Går eleven i flera klasser måste alla ha Rumstid på för att klockan ska gå.
  - När tiden är slut kan eleven ändå mata hästen, kon och grisen och hämta gåvan.
- **Svaga datorer**
  - Går 3D inte att visa kommer en ruta med "Försök igen", inte 2D-rummet.
  - Utan 3D går det inte att möblera, sköta djuren eller äta. Shoppen, byn, huset och kläderna fungerar.

Alla val, med skäl: [VAL.md](rum-3d/VAL.md) (data, möblering, gåendet, mätningen) och [kameran](rum-3d/val/kamera.md),
[bytet från 2D](rum-3d/val/bytet.md), [djuren](rum-3d/val/djur.md), [figuren](rum-3d/val/figur.md), [maten och pokalerna](rum-3d/val/mat.md),
[besöken](rum-3d/val/besok.md), [Rumstid](rum-3d/val/rumstid.md), [gården](rum-3d/val/garden.md), [resorna](rum-3d/val/resor.md) och möblerna:
[vardagsrum och sovrum](rum-3d/val/f1.md), [kök](rum-3d/val/f2.md), [badrum och mat](rum-3d/val/g1.md), [säsong, pokaler och ägg](rum-3d/val/g2.md).

---

# Detaljer

@@DETALJER@@

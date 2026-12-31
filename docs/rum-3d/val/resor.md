# Snabba resor i husvärlden (#1025): val på vägen

Felet: gick eleven från rummet till gården och tillbaka innan kameran var framme, eller medan gården laddade, åkte kameran ändå till
gården och 3D-rummet stängdes. Adressen stod kvar på rummet. Det gällde också på en snabb dator.

Lösningen: varje ny adress påbörjar en ny resa (`skapaResor` i `src/varld-kamera.js`). Efter varje väntan frågar koden `galler()`, och
en resa som inte längre är den senaste gör ingenting mer. Det är samma lösning för gården, laggården, byn, kompishuset, skolan, grannbyn och
första laddningen av sidan.

## Sådant eleven märker

| Val | Varför |
| --- | --- |
| Hinner eleven tillbaka till rummet innan kameran är framme vid huset stängs rummet aldrig | Rummet slipper laddas om, och inget hinner bli osparat |
| Åker eleven vidare mitt i en resa ut från gården, en kompis eller en grannby hoppar den resan till sitt slut | Två kameror kan inte flytta samma bild samtidigt |
| Från huset direkt till en kompis eller en grannby, till exempel med bakåtknappen, åker kameran via byn eller skolan | Annars står huset kvar under, och vägen tillbaka blir fel |
| Går eleven vidare innan rummets kod har laddat öppnas inget rum. Är hen tillbaka i rummet då öppnas ett, inte två | Två rum samtidigt kan störa varandra, och ett bortglömt rum fortsätter arbeta i bakgrunden |
| Går en laddning fel för en plats som eleven redan har lämnat visas inget felmeddelande | Det gäller inte platsen eleven är på |
| Lämnar eleven husvärlden medan den laddar ritas den inte upp över den nya sidan | Samma fel, fast vid första laddningen |
| Går det inte att hämta en plats står eleven kvar där hen var, med ett meddelande, som förut. Adressen är då den nya | Att byta tillbaka adressen är en annan ändring, och eleven kan försöka igen |

## Sådant som rör koden

| Val | Varför |
| --- | --- |
| `skapaResor` ligger i `varld-kamera.js`, inte i en egen fil | Den filen finns redan i bootgrafen, så den växer inte |
| En rörelse som blivit omkörd säger inte till att kameran är framme | Annars fick eleven fel titel och knappar, till exempel "hus" i skolan |
| Väntan på två bildrutor före den första zoomen låg på fyra ställen och ligger nu i kameran (`resTill`) | Alla fyra behövde samma kontroll |
| Testet kör den riktiga `pages-varld.js` och kamerorna, med påhittad data, klocka och 3D-rum | Felet sitter i hur delarna väntar på varandra |
| Hus → skola → rum gick bra redan före rättningen | Skolan hämtar inget. Testet finns kvar som skydd |

Test: `test/varld-resor.test.js` och `test/varld-resor-rum.test.js` (riggen är `test/helpers/varld-rigg.js`).

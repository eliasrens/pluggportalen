# Lärarsidan – inventering inför den nya designen (epic #985, #992)

Allt lärarsidan kan i dag, med ny plats och antal klick före och efter. **Listan är facit för delarna C–H:** det som inte
står här riskerar att försvinna. Uppdraget: [`UTVECKLINGSUPPDRAG_LARARSIDA_NY_DESIGN.md`](UTVECKLINGSUPPDRAG_LARARSIDA_NY_DESIGN.md).
**Del C är byggd** (#994): vänstermenyn, klassväljaren och adresserna i §2, §3.1 och §8.
**Del D är byggd** (#995): de fem sidorna under Klassen, alltså raderna märkta D i §2, §3.3–3.7 och §7.
**Del E är byggd** (#996): Hem, Läxor, Prov, Live, Fråga klassen och Mattematchen, alltså raderna märkta E i §2, §3.2 och §3.8–3.12.
**Del F är byggd** (#997): Material, Admin och utseendet på Hjälp och guide, alltså raderna märkta F i §2 och §3.13–3.17.
**Del G är byggd** (#998): sökningen "Vad vill du göra?" i menyn. Den är ny och har ingen egen rad i §3. Ett test söker upp raderna
i §3 med deras egna ord (`test/larare-sok-inventering.test.js`), så en ny funktion skrivs in både här och i `src/larare-ram/sok-funktioner.js`.
**Del H är byggd** (#999): ljust läge, hjälptexterna och guiderna, alltså raden om läget i §3.1 och raderna märkta H i §3.18.
Kolumnerna "i dag" visar läget före del C.
Inventeringen inför #802 finns i git (`git show f3676527:docs/LARARSIDAN_INVENTERING.md`).

Gjord mot `main` f3676527, som är inmergad i epicgrenen (8fa91e5f), genom att läsa koden och klicka i förhandsvisningen
`preview/preview-hem.html` med påhittade elever.

**Det viktigaste**

- 662 rader: 133 tar färre klick, 382 lika många, 142 fler första gången och 5 är nya val.
- **Hitta-provet:** sammanlagt 31 klick i dag och 25 efter för admin, 28 och 23 för årskurslärare. Ingen uppgift tar fler
  klick än i dag, och bara Klassen och Undervisning behöver vara öppna från början (§4).
- Det gäller bara om valen som är märkta **villkor** i §1 byggs (1, 3 och 5). Annars tar tre av uppgifterna fler klick än i dag.
- Det mesta som tar fler klick ligger under Material och Admin, och oftast bara tills läraren har öppnat gruppen en gång. Annars
  är det val i ⋯ och det som är hopfällt (§5).

**Så läses listan**

- **Vem:** *alla* är både årskurslärare och admin. *admin* är bara admin, och *årskurs* bara årskurslärare.
- **Klick** räknas från Hem med klassen redan vald, till och med klicket som gör saken. Varje musklick är 1, och ett val i en
  rullgardin är 1. Att skriva text eller siffror räknas inte. Där det finns flera vägar räknas den kortaste.
  Samma regler gäller före och efter.
- **Klick efter** räknas med menyn som den ser ut första gången: Klassen och Undervisning är öppna, Material och Admin är
  stängda. Att öppna en grupp, en hopfälld del eller panelen till höger är 1 klick. **Fet stil** betyder fler klick än i dag.
- **Adresser** skrivs utan `#/larare/` framför. De nya gäller sedan #994. `?klass=<id eller namn>` hör till
  alla sidor under Klassen men skrivs inte ut i varje rad.
- **Del** är den sub-issue som flyttar raden: C, D, E, F eller H. "–" betyder att den ligger kvar.

---

## 1. Val vi gjorde åt dig

Elias har inte fått frågorna. Det som gör det lättast att hitta har valts, efter regeln i uppdragets §2.

1. **Vad eleverna ser öppnas på Områden** (villkor). Skissen öppnas på *Spel och delar*, och då tar det 4 klick att dölja ett
   område i stället för dagens 3.
2. **Klasscentrets flikar ligger i ordningen Pokaler, Insamling och kassa, Rummet**. Formuläret för en ny pokal syns
   direkt. Att dela ut en pokal tar då 2 klick, mot 3 i dag.
3. **Snabbvalen på Hem leder rakt till det öppna formuläret** (villkor), och den valda klassen är redan ifylld. *Starta Live*
   får adressen `live?vy=ny`. Utan båda delarna tar Live 4 klick, mot 3 i dag.
4. **Ett avstängt spel går att slå på även från Hur går det?** Knappen *Slå på schack* finns kvar när man väljer ett avstängt
   spel, och de andra spelen får samma knapp. Annars blir vägen längre för den som kommer från ett klasskort.
5. **Hem visar namnen på dem som inte övat direkt i raden** (villkor). I dag kostar det 0 klick att se dem.
6. **Övningslägen döljs per område, som i dag,** i en hopfälld del under Områden. Skissens reglage för ett läge i hela klassen
   byggs inte. Funktionen saknar knapp i dag, så det skulle bli en ny funktion.
7. **Bråkresans rekommendationer flyttar ut ur Hur går det?,** som bara visar resultat. Till hela klassen eller valfri elev: spelets
   rad i Vad eleverna ser. Formuläret som i dag ligger i elevens detaljer gäller en viss elev och flyttar till Elever → eleven →
   panelen. Förslag, Progression över tid, Omgångar och Utmaningar är resultat och stannar i elevens detaljer, med länken
   *Rekommendera* till panelen. Matrisen blir en hopfälld del under översikten, så att det inte blir flikar i flikar.
8. **Ingen fler menygrupp behöver vara öppen från början.** Alla tio uppgifterna klarar sig med Klassen och Undervisning öppna.
9. **Klassväljaren i menyn ska byta klass med ett val.** I skissen tar det två klick (Byt och sedan klassen). I dag tar det
   ett för årskurslärare och ett för admin. Använd en rullgardin eller knappar som syns direkt.
10. **Rumstid får plats i Vad eleverna ser → Spel och delar,** som egen rad efter spelen och före Byar. Det gäller en viss klass
    och hör till det eleverna når. Adressen är `klassen/ser?del=spel&oppen=rumstid`. Byggt i #1049, under rubriken Mitt rum. Raden är ny och
    räknas inte i §3, som visar det som fanns i dag.
11. **Avslutade provtillfällen, stängda frågor och Lives historik fälls ihop.** Finns inget pågående är delen öppen från början.
12. **Visa för lösenord och mynt blir kvar i elevtabellen.** Läggs de bara i elevens panel kostar det ett klick till per elev.
13. **Matchdagens inställningar för hela klassen nås på två ställen:** knappen *Hela klassen* på Elever och spelets rad i Vad
    eleverna ser. Så är det också i dag.
14. **Adresserna under Undervisning ändras inte.** Bara Klassen, Material och Admin → Klasser får nya.
15. **Läsresans milstolpar delas ut vid samma tillfällen som i dag.** I dag delas pokaler som saknas ut vid tre tillfällen: när admin
    öppnar en klass (högst en gång per klass och fem minuter), alltid när blocket Pokaler ritas, och när en inloggad lärare öppnar
    Klasscentrets rum i elevernas värld (samma spärr). Efter: när admin öppnar någon sida under Klassen, med samma spärr, och
    alltid en gång när sidan Klasscentret öppnas, oavsett flik. Rummet i elevernas värld ändras inte. Att byta flik läser inget nytt. Raden med
    antalet texter visas i Pokaler. Annars skulle pokalerna utebli för den som går rakt till Rummet.

**Val från del C (#994)**

16. **Klassen byts på plats.** Under Klassen, i Live och i Fråga klassen byts klassen utan att sidan laddas om, och det man skrivit i
    ett formulär ligger kvar. I Läxor och Ny läxa byts adressen, så att varningen för osparade ändringar frågar först. Avbryt behåller
    klassen. En sparad läxa och en kopia hör till sin klass och ändras inte av menyn.
17. **Läxors egna klassknappar är borta.** Klassen väljs bara i menyn, och listans rubrik visar vilken klass det gäller.
18. **Varje webbläsarflik minns sin klass** medan den är öppen. Nästa besök börjar med den klass som valdes senast.
19. **En grupp man har stängt förblir stängd vid omladdning,** även om man står på en sida i den. Rubriken visar då att man är där.
    Går man till en ny sida, eller kommer via en länk, öppnas gruppen.
20. **Mina prov och Provtillfällen är två flikar på sidan Prov,** med samma adresser som förut. Menyn har en rad för Prov.
21. **`admin?verktyg=dopom` och `tabort` öppnar verktyget på sidan Klasser** tills det flyttar in i ⋯ i del F.
22. **På 800–1 099 px står sidornas namn under ikonerna,** så att inget är gömt bakom hovring. Klassen väljs där i en
    rullgardin, och har man fler än åtta klasser finns sökfältet kvar ovanför.
23. **Logga ut väntar tills det sista i rättningen har sparats,** men högst tre sekunder, så att det går att logga ut även utan nät.

**Val från del D (#995)** (24–32 och 61)

24. **Knapp, reglage eller Spara.** Reglage, val med ett enda svar och nivåer sparas direkt. Kryssrutor i listor, scheman och
    formulär har Spara. Varje reglage skriver för sig; i övrigt blir det inte fler skrivningar än förut.
25. **Rader som inte är sparade stoppar sidbytet.** Sidan frågar inte i en ruta. Den stannar, och raden vid formuläret säger att det
    finns ändringar som inte är sparade, med Spara och Ångra bredvid.
26. **Spelen under Hur går det? väljs i en vanlig rullgardin.** De avstängda står sist i gruppen *Av för klassen*.
27. **Översikten läser inget extra.** Den byggs av det som redan är hämtat för Ämnen, så den syns när det är läst.
28. **Välj alla gäller raderna som syns.** Har man sökt fram några elever väljs bara de.
29. **Prov och Mattematchen står för sig** under *Syns av sig själva*, eftersom de inte går att stänga av för en klass.
30. **En lektion öppnas direkt i panelen till höger.** Det är ett klick mindre än Ändra i dag. Ta bort lektion frågar inte, som i dag.
31. **Klasscentrets flikar läses när de öppnas** och ligger sedan kvar. Att byta fram och tillbaka läser inget nytt.
32. **Byar, övningslägen och ämneskopplingen har egna adresser,** så bakåtknappen fäller ihop dem.
61. **Allt som är ifyllt men inte sparat stoppar sidbytet** under Klassen, även belopp, rekommendationer, namn, lösenord, nya elevkonton och klassens nivå. Ett orört formulär stoppar inte. Krysset på en liten ruta (mynt, namn) och Stäng i lösenordsrutan kastar det ifyllda, för där väljer läraren det själv.

**Val från del E (#996)** (33–47)

33. **Hem har ingen ifylld knapp.** De fem snabbvalen är lika viktiga. Elias har godkänt sidan. På alla andra sidor är en knapp ifylld.
34. **Välj områden åt en klass och Skapa nytt område finns inte på Hem längre,** bara i menyn. Elias har godkänt de fem snabbvalen.
35. **På Hem visar en klass en rad i stället för ett kort.** Knappen *Hur går det?* på raden är ett klick, som kortet var. Raden själv
    öppnar mer om klassen till höger. Adminens *Dölj den här* ligger i ⋯.
36. **Raderna har de vanligaste knapparna direkt och resten i ⋯.** Kopiera, Arkivera, Radera, och för prov även Förhandsvisa, Skriv ut och
    Omprov, tar därför ett klick till (§5). Är detaljerna öppna göms radens knappar, för då finns de i detaljerna.
37. **Provtillfällen och frågor ordnas efter läge,** inte efter klass. Klassens namn står på raden, och alla lärarens klasser syns.
38. **Live-matcher och Mattematcher öppnas på en egen sida,** inte till höger. Tabellerna är breda, och det blir inga fler klick.
39. **Ny match och Skapa Mattematch är egna sidor** (`live?vy=ny` och `mattematchen?vy=ny`), så att bakåtknappen fungerar. De gamla
    adresserna leder till listorna. Klassen i menyn är förvald och följer med tills läraren har kryssat i något själv.
40. **Pågår inget är den hopfällda delen öppen från början** (val 11), även i Mattematchen: *Tidigare tävlingar*.
41. **Radera, Avsluta och Ta bort bekräftas i sidan,** och de val som har flera fält ligger i en ruta. Webbläsarens egen fråga finns
    kvar på ett ställe: när man lämnar ett formulär med ändringar som inte är sparade.
42. **Ett sparat formulär som ändras säger till** med *Du har ändringar som inte är sparade* och *Ångra* bredvid Spara: läxa, prov, fråga och
    Mattematch.
43. **Rättningens huvudknapp är Lämna tillbaka till alla rättade.** Länken *Översikten* heter *Till provtillfället*, eftersom fliken
    bredvid också heter Översikt. Provtillfällets huvudknapp följer läget: Öppna, Stäng provet, Rätta.
44. **Stäng heter Stäng provet och Stäng frågan,** så att det inte blandas ihop med Stäng för detaljerna.
45. **Lärarens listor har inga emoji för frågetyp, spelläge eller medalj.** Placering står med siffra och fet stil. Lives format har kvar sina
    bilder, och projektorn och eleverna ser samma som förut.
46. **Gult är bara det som kräver något av läraren, rött är bara att ta bort.** I resultat är låga värden gula och resten vanlig text.
47. **Eleverna i en Mattematch öppnas i en ruta över sidan,** som förut, och inte i detaljerna till höger. Rutan delas med Hur går det?.

**Val från del F (#997)** (24–32 hör till del D)

48. **Klasserna i Admin är en lista med ⋯ per klass,** utan detaljyta. Klassens namn leder till dess elever, eftersom det är där lösenord,
    mynt och konton ligger. *Döp om* och *Ta bort* öppnas under raden. De gamla adresserna `admin?verktyg=dopom` och `tabort` visar
    listan med en rad om var valet finns (ersätter val 21).
49. **Skapa klass är en egen sida** (`admin/klasser?vy=ny`). Avbryt i steget med elevkonton leder till den nya klassen.
50. **Ett nytt konto är en egen sida** (`konton?vy=ny`), och ett konto öppnas till höger. Ett nytt lösenord visas där tills man
    öppnar något annat.
51. **Säsong visar slutdatumet bara när tillägget är på,** och har *Ångra* bredvid Spara när något är ändrat.
52. **Spel och resor är en lista,** och varje spel har en egen sida med samma adress som förut (`spel?flik=…`). Hjälptexten syns
    alltid där, eftersom länkarna i den är vägen till klassens inställningar.
53. **Granska och Spela i Bråkresan är två flikar** för samma utmaning och byts utan att sidan laddas om.
54. **Plugga-områden är en lista med detaljer till höger.** *Använd* och *Duplicera* ligger på raden, resten i ⋯ och i detaljerna.
    Tabellens rubriker, som sorterade, är en rullgardin. Ämnenas färgprickar är borta.
55. **Innehållet i ett område är hopfällda delar** i stället för flikar under ämnesflikarna: Frågor, Begrepp och så vidare. Den första är
    öppen, och flera kan vara öppna samtidigt.
56. **Guiden är en egen sida** (`plugga?vy=ny` och `vy=redigera&omrade=…`) i stället för en ruta över sidan, så att bakåtknappen
    fungerar. Efter Spara öppnas området i detaljerna. Innehållstyperna är kryssrutor med namn, utan emoji.
57. **Osparade ändringar stoppar byten med en rad i sidan** som säger vad som väntar. Det gäller också menyn, länkar och bakåtknappen
    inom Pluggporten. Webbläsarens egen fråga kommer bara när fliken stängs eller laddas om.
58. **Hitta rätt! har två flikar,** Mina områden och Färdiga områden. *Skapa nytt område* är sidans huvudknapp i stället för en tredje
    flik. Innehållet i ett färdigt område, och i en kollegas, fälls ut på plats, med Provspela och Duplicera i.
59. **Bildrutan i Hitta rätt! har inga flikar.** Den öppnas på det man klickade, Sök bild online eller Ladda upp egen, med en knapp till
    det andra.
60. **Hjälp och guide visar guiderna hopfällda,** en rad per guide, i stället för en rad med länkar och alla guider under varandra.
    `hjalp?guide=…` öppnar en av dem. Texterna är oförändrade.

**Val från del G (#998)** (från 62)

62. **"Sök klass…" ligger kvar och gör det den alltid har gjort:** den filtrerar rullgardinen under sig och byter klass på sidan man
    står på. Den nya sökningen ligger ovanför, med förstoringsglas, texten "Vad vill du göra?" och Ctrl K, och går till en sida.
    Skriver man en klass där kommer man till klassens Hur går det?.
63. **En elev söks i den valda klassen.** Vill läraren söka i en annan står *Sök elever i en annan klass…* sist i listan. Där väljer
    man en klass i taget, och bara den läses. Har läraren två klasser står den andra där direkt. Enter väljer aldrig en klass av sig
    själv. Klasser som redan är lästa söks med utan att något läses.
64. **En sak som gäller en viss elev, ett visst prov eller en viss match leder till sidan där man väljer den.** *Byt lösenord för en
    elev* öppnar Elever, och lösenordet ligger i ⋯ på elevens rad.
65. **En klass i frågan räknas:** "fokusläge 4B" går till Schema och fokus för 4B, på sidorna under Klassen och i Läxor.
66. **Första träffen är vald från början,** så att Enter räcker. Hittas inget är inget valt. Högst åtta träffar visas, och varje
    adress bara en gång.
67. **"Pokal" och "mynt" leder årskurslärare till Ny match i Live.** De delar inte ut något själva, men matchens pris och pokal hör dit.
68. **Den smala menyn (800–1 099 px) har en knapp, *Sök*,** som fäller ut fältet bredvid. På en liten skärm ligger fältet överst i menyn
    som öppnas med ☰, och raden överst på sidan är oförändrad. Ctrl+K fungerar på alla bredder.
69. **Esc stänger listan först, och menyn på en liten skärm först nästa gång.** Det skrivna ligger kvar tills man går till en träff.
70. **`prov/tillfallen?oppen=avslutade` öppnar nu de avslutade proven.** Adressen stod i listan men sidan läste den inte.
71. **Fälls Avslutade eller Tidigare frågor ut eller ihop följer adressen med,** utan ett nytt steg i historiken. Då öppnar samma
    sökning delen igen, och den är kvar när läraren kommer tillbaka från ett resultat.
72. **Menyn tas bort när kontot loggar ut eller byts,** och byggs på nytt för nästa: klasserna, det sökta och de lästa eleverna följer
    aldrig med till en annan lärare i samma flik.
73. **Mörkt och Ljust är två val i profilmenyn,** med en bock vid det som gäller. Läget byts direkt och menyn står kvar, så att man
    ser skillnaden och kan byta tillbaka. Valet hör till webbläsaren, inte till kontot: det gäller skärmen man sitter vid.
74. **Inloggningen är alltid mörk,** även när läraren har valt ljust. Säsongens bakgrund runt rutan är ritad för det.
75. **Projektorn för läxor och ramen runt Förhandsvisa som elev behåller de gamla färgerna,** även den gröna. De ska se likadana ut
    som förut, och har därför fasta färger som inte följer läget.
76. **Den valda klassen sparas per konto.** Förut var den gemensam för alla som använde datorn. Första gången efter
    uppdateringen väljer läraren klass en gång.
77. **Går ett bekräftat val fel hamnar fokus på Avbryt,** så att Enter en gång till inte försöker igen av misstag.
78. **De nya elevkontona får fokus när de är skapade.** Skapas en tom klass är det rubriken på Elever.
79. **Saknas nätet står det "Servern gick inte att nå. Kontrollera nätet och försök igen."** där `errText` visar felet. Förut stod
    Firebases engelska text.
80. **Bråkresans gruppfärger och bakgrundsnyanser i lärarens statistik är borttagna.** De syntes inte sedan #995.
81. **Sidan laddas om efter en lärares utloggning.** Det som inte hann sparas inom tre sekunder skickas då aldrig senare. Förut låg det
    kvar i minnet och kunde skriva över en annan lärares nyare rättning när den första loggade in igen.
82. **Hann allt inte sparas står det längst ned när samma lärare loggar in nästa gång,** med tiden men utan namn, tills rutan stängs.
    Det visas inte på inloggningssidan, för där kan en annan lärare eller en elev se det.

## 2. Sidorna

Koderna är raderna i [`src/teacher-struktur.js`](../src/teacher-struktur.js). `test/lararsida-inventering.test.js` kräver att varje kod
står i det här dokumentet.

| Sida i dag | Kod | Vem | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hem | `flikar.hem` | alla | Hem | `hem` | `hem` | 1 → 1 | C, E |
| Mina klasser → Hur går det? | `flikar.hur` | alla | Klassen → Hur går det? | `mina-klasser` | `klassen/hur` | 1 → 1 | C, D |
| Mina klasser → Elever | `flikar.elever` | alla | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 2 → 1 | C, D |
| Mina klasser → Vad eleverna ser | `flikar.ser` | alla | Klassen → Vad eleverna ser | `mina-klasser?flik=ser` | `klassen/ser` | 2 → 1 | C, D |
| Mina klasser → Fokusläge | `flikar.schema` | alla | Klassen → Schema och fokus | `mina-klasser?flik=fokus` | `klassen/schema` | 2 → 1 | C, D |
| Mina klasser → Elever → Klasscentret | `flikar.klasscentret` | admin | Klassen → Klasscentret | `mina-klasser?flik=elever` | `klassen/klasscentret` | 2 → 1 | C, D |
| Material → Plugga-områden | `flikar.plugga` | alla | Material → Plugga-områden | `material` | `material/plugga` | 1 → **2** | C, F |
| Material → spelens flikar | `flikar.spel` | alla | Material → Spel och resor | `material?flik=…` | `material/spel?flik=…` | 2 → **3** | C, F |
| Mina prov | `flikar.prov` | alla | Undervisning → Prov → Mina prov | `prov` | `prov` | 1 → 1 | C, E |
| Provtillfällen | `flikar.provtillfallen` | alla | Undervisning → Prov → Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 2 → 2 | C, E |
| Läxor | `flikar.laxor` | alla | Undervisning → Läxor | `laxor` | `laxor` | 1 → 1 | C, E |
| Live | `flikar.live` | alla | Undervisning → Live | `live` | `live` | 1 → 1 | C, E |
| Fråga klassen | `flikar.fraga` | alla | Undervisning → Fråga klassen | `fraga` | `fraga` | 2 → 1 | C, E |
| Mattematchen | `flikar.mattematchen` | admin | Undervisning → Mattematchen | `mattematchen` | `mattematchen` | 2 → 1 | C, E |
| Admin → Översikt | `flikar.klasser` | admin | Admin → Klasser | `admin` | `admin/klasser` | 1 → **2** | C, F |
| Admin → Lärarkonton | `flikar.konton` | admin | Admin → Lärarkonton | `konton` | `konton` | 2 → 2 | C, F |
| Admin → Säsong | `flikar.sasong` | admin | Admin → Säsong | `admin/sasong` | `admin/sasong` | 2 → 2 | C, F |
| Hjälp och guide | `flikar.hjalp` | alla | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 2 → 2 | C, H |

| Klassens delar i dag | Kod | Vem | Ny plats | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- |
| Elever, årskurslärarens tabell | `sektioner.inloggning` | årskurs | Klassen → Elever | 2 → 1 | D |
| Elever, adminens tabell | `sektioner.elever` | admin | Klassen → Elever | 2 → 1 | D |
| Anpassningar per elev | `sektioner.anpassningar` | alla | Elever → elevens panel och knapparna ovanför tabellen | 2 → 1 | D |
| 1. Områden | `sektioner.omraden` | alla | Vad eleverna ser → Områden | 1 → 1 | D |
| 2. Delar i elevernas meny | `sektioner.synlighet` | alla | Vad eleverna ser → Spel och delar | 1 → **2** | D |
| 3. Avancerat | `sektioner.lagen` | alla | Vad eleverna ser → Områden, hopfällt | 2 → 2 | D |
| Fokusläge och Veckoschema | `sektioner.fokus` | alla | Klassen → Schema och fokus | 2 → 1 | D |
| Klasscentret | `sektioner.klasscenter` | admin | Klassen → Klasscentret | 2 → 1 | D |
| Statistiken | `sektioner.statistik` | alla | Klassen → Hur går det? | 1 → 1 | D |

| Underflik i Hur går det? | Kod | Ny plats | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- |
| Ämnen | `statistik.amnen` | Hur går det? → Ämnen | 1 → 1 | D |
| Per område | `statistik.omraden` | Hur går det? → Per område | 2 → 2 | D |
| Prov | `statistik.prov` | Hur går det? → Prov | 2 → 2 | D |
| Läsresan | `statistik.lasresan` | Resultatet i rullgardinen, nivåerna i Elever och Vad eleverna ser | 2 → 2 | D |
| Ekvationsresan | `statistik.ekvationsresan` | Som Läsresan | 2 → 2 | D |
| Bråkresan | `statistik.brakresan` | Resultatet i rullgardinen, rekommendationerna i Vad eleverna ser och i elevens panel | 2 → 2 | D |
| Schack | `statistik.schack` | Resultatet i rullgardinen, inställningar och partier i Vad eleverna ser | 2 → 2 | D |
| Mattematchen | `statistik.mattematchen` | I rullgardinen | 2 → 2 | D |
| Live | `statistik.live` | I rullgardinen | 2 → 2 | D |
| Matchdagen | `statistik.matchdagen` | I rullgardinen, bara när någon elev har Matchdagen | 2 → 2 | D |

| Underflik i Material | Kod | Vem | Ny plats | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- |
| Plugga-områden | `material.plugga` | alla | Material → Plugga-områden | 1 → **2** | F |
| Läsresan | `material.lasresan` | alla | Material → Spel och resor | 2 → **3** | F |
| Ekvationsresan | `material.ekvationsresan` | alla | Material → Spel och resor | 2 → **3** | F |
| Bråkresan | `material.brakresan` | alla | Material → Spel och resor | 2 → **3** | F |
| Hitta rätt! | `material.hitta-ratt` | admin | Material → Spel och resor | 2 → **3** | F |
| Schack | `material.schack` | alla | Material → Spel och resor | 2 → **3** | F |

## 3. Alla funktioner

Så många rader flyttar varje del:

| Del | Rader | Färre klick | Lika många | Fler första gången | Nya val |
| --- | --- | --- | --- | --- | --- |
| C | 14 | 7 | 5 | 0 | 2 |
| D | 220 | 92 | 110 | 16 | 2 |
| E | 269 | 28 | 211 | 29 | 1 |
| F | 125 | 2 | 26 | 97 | 0 |
| H | 10 | 0 | 10 | 0 | 0 |
| – (ligger kvar) | 24 | 4 | 20 | 0 | 0 |
| **Summa** | **662** | **133** | **382** | **142** | **5** |

### 3.1 Ramen: menyn, klassväljaren och profilmenyn

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pluggportens märke överst leder till Hem – nytt; i dag är märket bara en bild | alla | Toppmenyn | Vänstermenyn | alla sidor | alla sidor | – → 1 | C |
| Meny ☰ på smal skärm, med samma val – under 800 px; mellan 800 och 1 100 px smal ikonrad | alla | Toppmenyn | Vänstermenyn | alla sidor | alla sidor | 1 → 1 | C |
| Märket "Prov 18" (prov som väntar på rättning), läses om efter rättning, annars högst var femte minut | alla | Toppmenyn | Vänstermenyn | alla sidor | alla sidor | 0 → 0 | C |
| Byt klass med en knapp per klass (högst åtta klasser) – får inte bli två klick, se val 9 | alla | Klassknapparna överst i Mina klasser | Klassväljaren överst i vänstermenyn, gäller överallt | `mina-klasser?klass=` | `?klass=` på alla sidor under Klassen | 2 → 1 | C |
| Byt klass i rullgardinen (fler än åtta klasser) – får inte bli två klick, se val 9 | alla | Klassknapparna överst i Mina klasser | Klassväljaren överst i vänstermenyn, gäller överallt | `mina-klasser?klass=` | `?klass=` på alla sidor under Klassen | 2 → 1 | C |
| Sök klass (fler än åtta klasser) | alla | Klassknapparna överst i Mina klasser | Klassväljaren överst i vänstermenyn, gäller överallt | `mina-klasser?klass=` | `?klass=` på alla sidor under Klassen | 2 → 1 | C |
| 🔒 på klass med fokusläge på, släcks av sig själv när tiden går ut | alla | Klassknapparna överst i Mina klasser | Klassväljaren överst i vänstermenyn, gäller överallt | `mina-klasser?klass=` | `?klass=` på alla sidor under Klassen | 1 → 0 | C |
| 📅 på klass med aktiverat veckoschema | alla | Klassknapparna överst i Mina klasser | Klassväljaren överst i vänstermenyn, gäller överallt | `mina-klasser?klass=` | `?klass=` på alla sidor under Klassen | 1 → 0 | C |
| Vald klass kommer ihåg till nästa gång – per konto, `pp:larare:<uid>:klass`, se val 76 | alla | Klassknapparna överst i Mina klasser | Klassväljaren överst i vänstermenyn, gäller överallt | `mina-klasser?klass=` | `?klass=` på alla sidor under Klassen | 1 → 0 | C |
| Kontots namn och "Inloggad som …" | alla | Profilmenyn uppe till höger | Profilmenyn längst ned i vänstermenyn | alla sidor | alla sidor | 1 → 1 | C |
| Admin (genväg) | admin | Profilmenyn uppe till höger | Vänstermenyn → Admin, syns alltid för admin | alla sidor | `admin/klasser` | 2 → 1 | C |
| Hjälp och guide | alla | Profilmenyn uppe till höger | Profilmenyn längst ned i vänstermenyn | alla sidor | alla sidor | 2 → 2 | C |
| Logga ut | alla | Profilmenyn uppe till höger | Profilmenyn längst ned i vänstermenyn | alla sidor | alla sidor | 2 → 2 | C |
| Mörkt eller ljust läge – nytt val, kom med i Elias beslut. Sparas i webbläsaren (`pp:larare:tema`), se val 73 | alla | Profilmenyn uppe till höger | Profilmenyn längst ned i vänstermenyn | alla sidor | alla sidor | – → 2 |C, H |
| Användarnamn, Lösenord, Logga in | alla | Lärarinloggningen | Lärarinloggningen, oförändrad | den sida man ville till | den sida man ville till | 1 → 1 | – |
| ← Tillbaka | alla | Lärarinloggningen | Lärarinloggningen, oförändrad | den sida man ville till | den sida man ville till | 1 → 1 | – |
| Rutan "Det här kan bara admin göra." | årskurs | Lärarinloggningen | Lärarinloggningen, oförändrad | den sida man ville till | den sida man ville till | 0 → 0 | – |

### 3.2 Hem

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Uppdateras av sig själv: Live-raden direkt; fokusläget i Att göra och på klasskorten var 15:e sekund – måste finnas kvar | alla | Hem | Hem, samma plats | `hem` | `hem` | 0 → 0 | E |
| Kom igång: Skriv ut inloggningskort till eleverna → Gör det nu | årskurs | Hem | Hem, samma plats | `hem` | `hem` | 1 → 1 | E |
| Kom igång: välj områden → Gör det nu | årskurs | Hem | Hem, samma plats | `hem` | `hem` | 1 → 1 | E |
| Kom igång: skapa ett prov → Gör det nu | årskurs | Hem | Hem, samma plats | `hem` | `hem` | 1 → 1 | E |
| Kom igång: starta Live → Gör det nu | årskurs | Hem | Hem, samma plats | `hem` | `hem` | 1 → 1 | E |
| Kom igång: Dölj | årskurs | Hem | Hem, samma plats | `hem` | `hem` | 1 → 1 | E |
| Att göra: prov att rätta → Rätta | alla | Hem | Hem, samma plats | `hem` | `hem` | 1 → 1 | E |
| Att göra: "Provet är öppet" → Öppna | alla | Hem | Hem, samma plats | `hem` | `hem` | 1 → 1 | E |
| Att göra: "Fokusläge är på" → Stäng av | alla | Hem | Hem, samma plats | `hem` | `hem` | 1 → 1 | E |
| Att göra: Live-match pågår eller väntar i lobbyn → Öppna | alla | Hem | Hem, samma plats | `hem` | `hem` | 1 → 1 | E |
| Att göra: elever som inte övat på två veckor, med namnen i raden – namnen måste stå kvar i raden, se val 5 | alla | Hem | Hem, samma plats | `hem` | `hem` | 0 → 0 | E |
| Att göra: elever som inte övat → Visa | alla | Hem | Hem, samma plats | `hem` | `hem` | 1 → 1 | E |
| Texten när inget finns att göra | alla | Hem | Hem, samma plats | `hem` | `hem` | 0 → 0 | E |
| Snabbval: Lägg upp läxa – heter *Ny läxa* | alla | Hem → Snabbval (sex kort) | Hem → raden med fem knappar överst | `hem` | `hem` | 1 → 1 | E |
| Snabbval: Starta Live – leder till det öppna formuläret, se val 3 | alla | Hem → Snabbval (sex kort) | Hem → raden med fem knappar överst | `hem` | `hem` | 1 → 1 | E |
| Snabbval: Fråga klassen – heter *Ny fråga* | alla | Hem → Snabbval (sex kort) | Hem → raden med fem knappar överst | `hem` | `hem` | 1 → 1 | E |
| Snabbval: Skapa ett prov – heter *Nytt prov* | alla | Hem → Snabbval (sex kort) | Hem → raden med fem knappar överst | `hem` | `hem` | 1 → 1 | E |
| Snabbval: Fokusläge – nytt snabbval, leder till Schema och fokus | alla | Hem → Snabbval (sex kort) | Hem → raden med fem knappar överst | `hem` | `hem` | – → 1 | E |
| Snabbval: Välj områden åt en klass | alla | Hem → Snabbval (sex kort) | Vänstermenyn → Vad eleverna ser | `hem` | `klassen/ser?del=omraden` | 1 → 1 | E |
| Snabbval: Skapa nytt område (leder till Plugga-områden) | alla | Hem → Snabbval (sex kort) | Vänstermenyn → Material → Plugga-områden | `hem` | `material/plugga` | **1 → 2** | E |
| Klasskort: namn, antal elever, fokusläge, "Jobbar med", "Övat den här veckan" | alla | Hem → Mina klasser | Hem → klassernas rader | `hem` | `hem` | 0 → 0 | E |
| Klasskortet → Hur går det? för den klassen – knappen *Hur går det?* på raden | alla | Hem → Mina klasser | Hem → klassernas rader | `hem` | `hem` | 1 → 1 | E |
| Dölj den här – ligger i ⋯ på raden | admin | Hem → Mina klasser | Hem → klassernas rader | `hem` | `hem` | **1 → 2** | E |
| Visa igen (på en dold klass) – ligger i ⋯ på raden | admin | Hem → Mina klasser | Hem → klassernas rader | `hem` | `hem` | **2 → 3** | E |
| Visa alla / Dölj dem igen | admin | Hem → Mina klasser | Hem → klassernas rader | `hem` | `hem` | 1 → 1 | E |

### 3.3 Klassen → Hur går det?

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Översikten med det som sticker ut – ny, byggs av data som redan läses | alla | Mina klasser → Hur går det? | Klassen → Hur går det? | `mina-klasser?flik=hur` | `klassen/hur` | – → 1 | D |
| Hjälprutan med Dölj och visa – blir ett litet **?** | alla | Mina klasser → Hur går det? | Klassen → Hur går det? | `mina-klasser?flik=hur` | `klassen/hur` | 2 → 2 | D |
| Underflikarna (tio) – blir valen Ämnen, Per område, Prov och en rullgardin med spel | alla | Mina klasser → Hur går det? | Klassen → Hur går det? | `mina-klasser?flik=hur` | `klassen/hur` | 2 → 2 | D |
| Senast valda underflik kommer ihåg – `pp:larare:statsflik` | alla | Mina klasser → Hur går det? | Klassen → Hur går det? | `mina-klasser?flik=hur` | `klassen/hur` | 1 → 1 | D |
| Välj ämne | alla | Mina klasser → Hur går det? → Ämnen | Hur går det? → Ämnen (visas först) | `mina-klasser?flik=hur&del=amnen` | `klassen/hur?del=amnen` | 2 → 2 | D |
| Tabellen elever × områden med stjärnor | alla | Mina klasser → Hur går det? → Ämnen | Hur går det? → Ämnen (visas först) | `mina-klasser?flik=hur&del=amnen` | `klassen/hur?del=amnen` | 1 → 1 | D |
| ⭐ Vad betyder stjärnorna? | alla | Mina klasser → Hur går det? → Ämnen | Hur går det? → Ämnen (visas först) | `mina-klasser?flik=hur&del=amnen` | `klassen/hur?del=amnen` | 2 → 2 | D |
| Klick på elev → elevens detaljer: fyra nyckeltal och varje område med spellägen | alla | Mina klasser → Hur går det? → Ämnen | Hur går det? → Ämnen (visas först) | `mina-klasser?flik=hur&del=amnen` | `klassen/hur?del=amnen` | 2 → 2 | D |
| Elevens detaljer: "Behöver hjälp här 🎯" med svaga och ej påbörjade områden | alla | Mina klasser → Hur går det? → Ämnen | Hur går det? → Ämnen (visas först) | `mina-klasser?flik=hur&del=amnen` | `klassen/hur?del=amnen` | 2 → 2 | D |
| Havshoppet, "bästa i området": 🌊 med stjärnor och "bästa X p" i elevens detaljer | alla | Mina klasser → Hur går det? → Ämnen | Hur går det? → Ämnen (visas först) | `mina-klasser?flik=hur&del=amnen` | `klassen/hur?del=amnen` | 2 → 2 | D |
| Äventyren och övriga spellägen: stjärnor och bästa i elevens detaljer | alla | Mina klasser → Hur går det? → Ämnen | Hur går det? → Ämnen (visas först) | `mina-klasser?flik=hur&del=amnen` | `klassen/hur?del=amnen` | 2 → 2 | D |
| Stäng elevens detaljer | alla | Mina klasser → Hur går det? → Ämnen | Hur går det? → Ämnen (visas först) | `mina-klasser?flik=hur&del=amnen` | `klassen/hur?del=amnen` | 3 → 3 | D |
| Välj ämne | alla | Mina klasser → Hur går det? → Per område | Hur går det? → Per område | `mina-klasser?flik=hur&del=omraden` | `klassen/hur?del=omraden` | 3 → 3 | D |
| Välj arbetsområde | alla | Mina klasser → Hur går det? → Per område | Hur går det? → Per område | `mina-klasser?flik=hur&del=omraden` | `klassen/hur?del=omraden` | 3 → 3 | D |
| Sortera: Elev, Genomförda, Rätt %, Stjärnor, Senast aktiv | alla | Mina klasser → Hur går det? → Per område | Hur går det? → Per område | `mina-klasser?flik=hur&del=omraden` | `klassen/hur?del=omraden` | 3 → 3 | D |
| Frågekategorier för klassen | alla | Mina klasser → Hur går det? → Per område | Hur går det? → Per område | `mina-klasser?flik=hur&del=omraden` | `klassen/hur?del=omraden` | 2 → 2 | D |
| Klick på elev → detaljer: Per kategori och Per spelläge | alla | Mina klasser → Hur går det? → Per område | Hur går det? → Per område | `mina-klasser?flik=hur&del=omraden` | `klassen/hur?del=omraden` | 3 → 3 | D |
| Filter: Alla, Läsresan, Ämnesläsning – ett filter, inte ett nytt lager flikar | alla | Mina klasser → Hur går det? → Läsresan | Hur går det? → Läsresan | `mina-klasser?flik=hur&del=lasresan` | `klassen/hur?del=lasresan` | 3 → 3 | D |
| Sortera på någon av nio kolumner | alla | Mina klasser → Hur går det? → Läsresan | Hur går det? → Läsresan | `mina-klasser?flik=hur&del=lasresan` | `klassen/hur?del=lasresan` | 3 → 3 | D |
| Klick på elev → detaljer: nyckeltal, Per frågetyp, Senaste texterna | alla | Mina klasser → Hur går det? → Läsresan | Hur går det? → Läsresan | `mina-klasser?flik=hur&del=lasresan` | `klassen/hur?del=lasresan` | 3 → 3 | D |
| Ämnesläsningens tabell med egen sortering | alla | Mina klasser → Hur går det? → Läsresan | Hur går det? → Läsresan | `mina-klasser?flik=hur&del=lasresan` | `klassen/hur?del=lasresan` | 3 → 3 | D |
| Klassens startnivå → Spara startnivå – sparas direkt | alla | Mina klasser → Hur går det? → Läsresan | Vad eleverna ser → Spel och delar → Läsresan | `mina-klasser?flik=hur&del=lasresan` | `klassen/ser?del=spel&oppen=lasresan` | 4 → 4 | D |
| Hela klassens nivå → Ändra nivå för klassen… → bekräfta | alla | Mina klasser → Hur går det? → Läsresan | Vad eleverna ser → Spel och delar → Läsresan | `mina-klasser?flik=hur&del=lasresan` | `klassen/ser?del=spel&oppen=lasresan` | **5 → 6** | D |
| Välj en annan klass i nivåkortet | alla | Mina klasser → Hur går det? → Läsresan | Klassväljaren i menyn | `mina-klasser?flik=hur&del=lasresan` | `?klass=` | 3 → – | D |
| Elevens nuvarande nivå, med märket när en ändring väntar | alla | Mina klasser → Hur går det? → Läsresan → eleven | Elever → eleven → Nivåer | `mina-klasser?flik=hur&del=lasresan` | `klassen/elever?elev=` | 3 → 2 | D |
| Ny nivå → Spara nivå – sparas direkt | alla | Mina klasser → Hur går det? → Läsresan → eleven | Elever → eleven → Nivåer | `mina-klasser?flik=hur&del=lasresan` | `klassen/elever?elev=` | 5 → 3 | D |
| Sortera tabellen | alla | Mina klasser → Hur går det? → Ekvationsresan | Hur går det? → Ekvationsresan | `mina-klasser?flik=hur&del=ekvationsresan` | `klassen/hur?del=ekvationsresan` | 3 → 3 | D |
| Klick på elev → "Vad eleven kan": Problemlösning och Färdighetsindikatorer | alla | Mina klasser → Hur går det? → Ekvationsresan | Hur går det? → Ekvationsresan | `mina-klasser?flik=hur&del=ekvationsresan` | `klassen/hur?del=ekvationsresan` | 3 → 3 | D |
| Elevens detaljer: Nivå över tid (kurvan) | alla | Mina klasser → Hur går det? → Ekvationsresan | Hur går det? → Ekvationsresan | `mina-klasser?flik=hur&del=ekvationsresan` | `klassen/hur?del=ekvationsresan` | 3 → 3 | D |
| Elevens detaljer: Senaste uppgifterna, med drag, stjärnor och hjälp | alla | Mina klasser → Hur går det? → Ekvationsresan | Hur går det? → Ekvationsresan | `mina-klasser?flik=hur&del=ekvationsresan` | `klassen/hur?del=ekvationsresan` | 3 → 3 | D |
| Elevens detaljer: klick på en uppgift → Elevens räknegång | alla | Mina klasser → Hur går det? → Ekvationsresan | Hur går det? → Ekvationsresan | `mina-klasser?flik=hur&del=ekvationsresan` | `klassen/hur?del=ekvationsresan` | 4 → 4 | D |
| Hela klassens nivå → Ändra nivå för klassen… → bekräfta | alla | Mina klasser → Hur går det? → Ekvationsresan | Vad eleverna ser → Spel och delar → Ekvationsresan | `mina-klasser?flik=hur&del=ekvationsresan` | `klassen/ser?del=spel&oppen=ekvationsresan` | **5 → 6** | D |
| Välj en annan klass i nivåkortet | alla | Mina klasser → Hur går det? → Ekvationsresan | Klassväljaren i menyn | `mina-klasser?flik=hur&del=ekvationsresan` | `?klass=` | 3 → – | D |
| Ny nivå → Spara nivå – sparas direkt | alla | Mina klasser → Hur går det? → Ekvationsresan → eleven | Elever → eleven → Nivåer | `mina-klasser?flik=hur&del=ekvationsresan` | `klassen/elever?elev=` | 5 → 3 | D |
| Klassens provtillfällen med snitt | alla | Mina klasser → Hur går det? → Prov | Hur går det? → Prov | `mina-klasser?flik=hur&del=prov` | `klassen/hur?del=prov` | 2 → 2 | D |
| Tillfälle: Resultat | alla | Mina klasser → Hur går det? → Prov | Hur går det? → Prov | `mina-klasser?flik=hur&del=prov` | `klassen/hur?del=prov` | 3 → 3 | D |
| En elev över tid: välj elev → kurvan och elevens alla prov | alla | Mina klasser → Hur går det? → Prov | Hur går det? → Prov | `mina-klasser?flik=hur&del=prov` | `klassen/hur?del=prov` | 3 → 3 | D |
| Vyn Översikt: nyckeltal för klassen och elevtabellen | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 2 → 2 | D |
| Momentöversikten: elever som tränat, första svar rätt och stöd per moment | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 2 → 2 | D |
| Listorna Behöver mer träning och Går bra | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 2 → 2 | D |
| Visa: period | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 3 → 3 | D |
| Sortera tabellen | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 3 → 3 | D |
| Litet underlag (hopfällt) | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 3 → 3 | D |
| Inte tränat (hopfällt) | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 3 → 3 | D |
| Vyn Matris – hopfälld del under översikten, så att det inte blir flikar i flikar | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 3 → 3 | D |
| Matris: Ämnesgrupp | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 4 → 4 | D |
| Matris: klick på en ruta → elevens detaljer med utmaningen utfälld | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 4 → 4 | D |
| Klick på elev → detaljer med nyckeltal | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 3 → 3 | D |
| Elevens detaljer: Förslag (vad eleven behöver träna på och vad som går bra) | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 3 → 3 | D |
| Elevens detaljer: Progression över tid (stjärnkurvan) | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 3 → 3 | D |
| Elevens detaljer: Omgångar → Period | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 4 → 4 | D |
| Elevens detaljer: Omgångar → klick på en omgång → svaren i omgången, Stäng | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 4 → 4 | D |
| Elevens detaljer: Utmaningar → Visa (kategori) | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 4 → 4 | D |
| Elevens detaljer: Utmaningar → klick på en utmaning → dess omgångar → en omgång | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 5 → 5 | D |
| Elevens detaljer: länken Rekommendera (till elevens panel) – ny, eftersom formuläret flyttar, se val 7 | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | – → 4 | D |
| Testa utmaningarna – länken *Prova själv* | alla | Mina klasser → Hur går det? → Bråkresan | Hur går det? → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/hur?del=brakresan` | 3 → 3 | D |
| Till: hela klassen eller en elev | alla | Mina klasser → Hur går det? → Bråkresan → Rekommendationer | Vad eleverna ser → Spel och delar → Bråkresan → Rekommendationer | `mina-klasser?flik=hur&del=brakresan` | `klassen/ser?del=spel&oppen=brakresan` | 4 → 4 | D |
| Välj utmaningar | alla | Mina klasser → Hur går det? → Bråkresan → Rekommendationer | Vad eleverna ser → Spel och delar → Bråkresan → Rekommendationer | `mina-klasser?flik=hur&del=brakresan` | `klassen/ser?del=spel&oppen=brakresan` | 4 → 4 | D |
| Kommentar (valfri) → Rekommendera | alla | Mina klasser → Hur går det? → Bråkresan → Rekommendationer | Vad eleverna ser → Spel och delar → Bråkresan → Rekommendationer | `mina-klasser?flik=hur&del=brakresan` | `klassen/ser?del=spel&oppen=brakresan` | 5 → 5 | D |
| Aktiva rekommendationer (listan) | alla | Mina klasser → Hur går det? → Bråkresan → Rekommendationer | Vad eleverna ser → Spel och delar → Bråkresan → Rekommendationer | `mina-klasser?flik=hur&del=brakresan` | `klassen/ser?del=spel&oppen=brakresan` | 3 → 3 | D |
| Avsluta (klassens) / Ta bort (elevens rekommendation) → bekräfta | alla | Mina klasser → Hur går det? → Bråkresan → Rekommendationer | Vad eleverna ser → Spel och delar → Bråkresan → Rekommendationer | `mina-klasser?flik=hur&del=brakresan` | `klassen/ser?del=spel&oppen=brakresan` | 5 → 5 | D |
| Elevens aktiva rekommendationer (listan) – hör till en viss elev, se val 7 | alla | Mina klasser → Hur går det? → Bråkresan → eleven → Rekommendera | Elever → eleven → panelen till höger → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/elever?elev=` | 3 → 2 | D |
| Rekommendera till just den eleven: välj utmaningar | alla | Mina klasser → Hur går det? → Bråkresan → eleven → Rekommendera | Elever → eleven → panelen till höger → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/elever?elev=` | 4 → 3 | D |
| Kommentar (valfri) → Rekommendera | alla | Mina klasser → Hur går det? → Bråkresan → eleven → Rekommendera | Elever → eleven → panelen till höger → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/elever?elev=` | 5 → 4 | D |
| Ta bort elevens rekommendation → bekräfta | alla | Mina klasser → Hur går det? → Bråkresan → eleven → Rekommendera | Elever → eleven → panelen till höger → Bråkresan | `mina-klasser?flik=hur&del=brakresan` | `klassen/elever?elev=` | 5 → 4 | D |
| Period – årskurslärarens enda väg till en Mattematchs resultat | alla | Mina klasser → Hur går det? → Mattematchen | Hur går det? → Mattematchen | `mina-klasser?flik=hur&del=mattematchen` | `klassen/hur?del=mattematchen` | 3 → 3 | D |
| Sortera tabellen | alla | Mina klasser → Hur går det? → Mattematchen | Hur går det? → Mattematchen | `mina-klasser?flik=hur&del=mattematchen` | `klassen/hur?del=mattematchen` | 3 → 3 | D |
| Klick på elev → Per multiplikationstabell 0–10 | alla | Mina klasser → Hur går det? → Mattematchen | Hur går det? → Mattematchen | `mina-klasser?flik=hur&del=mattematchen` | `klassen/hur?del=mattematchen` | 3 → 3 | D |
| Elevens detaljer: Totalt i multiplikation (Mattematchen + Live) | alla | Mina klasser → Hur går det? → Mattematchen | Hur går det? → Mattematchen | `mina-klasser?flik=hur&del=mattematchen` | `klassen/hur?del=mattematchen` | 3 → 3 | D |
| Totalt per klass: rätt, fel och felprocent, med Hela skolan – årskurslärarens enda väg till tabellen | alla | Mina klasser → Hur går det? → Mattematchen | Hur går det? → Mattematchen | `mina-klasser?flik=hur&del=mattematchen` | `klassen/hur?del=mattematchen` | 2 → 2 | D |
| Totalt per klass: Uppdatera (när resultatet inte är sparat) | alla | Mina klasser → Hur går det? → Mattematchen | Hur går det? → Mattematchen | `mina-klasser?flik=hur&del=mattematchen` | `klassen/hur?del=mattematchen` | 3 → 3 | D |
| Till Mattematchen | admin | Mina klasser → Hur går det? → Mattematchen | Hur går det? → Mattematchen | `mina-klasser?flik=hur&del=mattematchen` | `klassen/hur?del=mattematchen` | 3 → 3 | D |
| När delen öppnas sparas resultat som saknas för klassens matcher, med samma utdelning som i Lives historik – måste finnas kvar | alla | Mina klasser → Hur går det? → Live | Hur går det? → Live | `mina-klasser?flik=hur&del=live` | `klassen/hur?del=live` | 2 → 2 | D |
| Klassens Live-matcher → öppna en match | alla | Mina klasser → Hur går det? → Live | Hur går det? → Live | `mina-klasser?flik=hur&del=live` | `klassen/hur?del=live` | 3 → 3 | D |
| Klassens svåraste frågor, uppgifter och kategorier per matchformat | alla | Mina klasser → Hur går det? → Live | Hur går det? → Live | `mina-klasser?flik=hur&del=live` | `klassen/hur?del=live` | 2 → 2 | D |
| Elever (alla Live-matcher): matcher, rätt, fel | alla | Mina klasser → Hur går det? → Live | Hur går det? → Live | `mina-klasser?flik=hur&del=live` | `klassen/hur?del=live` | 2 → 2 | D |
| Slå på schack (när det är av) – knappen finns kvar i det tomma läget, se val 4 | alla | Mina klasser → Hur går det? → Schack | Hur går det? → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/hur?del=schack` | 3 → 3 | D |
| Schackstatistiken per elev | alla | Mina klasser → Hur går det? → Schack | Hur går det? → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/hur?del=schack` | 2 → 2 | D |
| Hämta partier mot datorn / Uppdatera partier mot datorn | alla | Mina klasser → Hur går det? → Schack | Hur går det? → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/hur?del=schack` | 3 → 3 | D |
| Uppdateras av sig själv: partier, topplista och partiet man tittar på syns direkt, och så gör Schackstatistiken per elev som hamnar under Hur går det? – lyssnaren måste finnas kvar på båda ställena | alla | Mina klasser → Hur går det? → Schack | Vad eleverna ser → Spel och delar → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/ser?del=spel&oppen=schack` | **2 → 3** | D |
| Stäng av schack (när det är på) – reglaget sitter på raden | alla | Mina klasser → Hur går det? → Schack | Vad eleverna ser → Spel och delar → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/ser?del=spel&oppen=schack` | 3 → 3 | D |
| Pågående partier | alla | Mina klasser → Hur går det? → Schack | Vad eleverna ser → Spel och delar → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/ser?del=spel&oppen=schack` | **2 → 3** | D |
| Parti → Titta | alla | Mina klasser → Hur går det? → Schack | Vad eleverna ser → Spel och delar → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/ser?del=spel&oppen=schack` | **3 → 4** | D |
| Titta → ← Alla partier | alla | Mina klasser → Hur går det? → Schack | Vad eleverna ser → Spel och delar → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/ser?del=spel&oppen=schack` | **4 → 5** | D |
| Parti → Avsluta, Avsluta partiet → bekräfta | alla | Mina klasser → Hur går det? → Schack | Vad eleverna ser → Spel och delar → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/ser?del=spel&oppen=schack` | **4 → 5** | D |
| Topplistan: Dölj för eleverna / Visa för eleverna | alla | Mina klasser → Hur går det? → Schack | Vad eleverna ser → Spel och delar → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/ser?del=spel&oppen=schack` | **3 → 4** | D |
| Topplistan: Nollställ topplistan → bekräfta | alla | Mina klasser → Hur går det? → Schack | Vad eleverna ser → Spel och delar → Schack | `mina-klasser?flik=hur&del=schack` | `klassen/ser?del=spel&oppen=schack` | **4 → 5** | D |
| Tabellen: speltid, matcher, rätt per källa, division, säsong – syns bara när någon elev i klassen har Matchdagen | alla | Mina klasser → Hur går det? → Matchdagen | Hur går det? → Matchdagen | `mina-klasser?flik=hur&del=matchdagen` | `klassen/hur?del=matchdagen` | 2 → 2 | D |
| Klick på elev → matcherna och andel rätt per vecka | alla | Mina klasser → Hur går det? → Matchdagen | Hur går det? → Matchdagen | `mina-klasser?flik=hur&del=matchdagen` | `klassen/hur?del=matchdagen` | 3 → 3 | D |
| Elevens detaljer: lagnamn, rekord, cuper, tidigare klubbar och vänskapsmatcher | alla | Mina klasser → Hur går det? → Matchdagen | Hur går det? → Matchdagen | `mina-klasser?flik=hur&del=matchdagen` | `klassen/hur?del=matchdagen` | 3 → 3 | D |
| Återställ lagnamn | alla | Mina klasser → Hur går det? → Matchdagen | Elever → eleven → Matchdagen | `mina-klasser?flik=hur&del=matchdagen` | `klassen/elever?elev=` | 4 → 4 | D |
| Märket "av" på delar som är avstängda | alla | Mina klasser → Hur går det? → avstängd del | Hur går det? → avstängt spel, sist och nedtonat | `mina-klasser?flik=hur&del=` | `klassen/hur?del=` | 2 → 2 | D |
| Länken till Vad eleverna ser – kompletteras med *Slå på*, se val 4 | alla | Mina klasser → Hur går det? → avstängd del | Hur går det? → avstängt spel, sist och nedtonat | `mina-klasser?flik=hur&del=` | `klassen/hur?del=` | 3 → 3 | D |

### 3.4 Klassen → Vad eleverna ser

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hjälprutan med Dölj och visa – blir ett litet **?** | alla | Mina klasser → Vad eleverna ser → 1. Områden | Klassen → Vad eleverna ser → Områden (visas först) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden` | 2 → 2 | D |
| Kryssruta per område → Spara områden | alla | Mina klasser → Vad eleverna ser → 1. Områden | Klassen → Vad eleverna ser → Områden (visas först) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden` | 3 → 3 | D |
| Rensa (visa allt) → Spara områden | alla | Mina klasser → Vad eleverna ser → 1. Områden | Klassen → Vad eleverna ser → Områden (visas först) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden` | 3 → 3 | D |
| Stegets märke: Sparat, Inte sparat än, Kunde inte spara – ersätts av raden "Du har ändringar som inte är sparade" | alla | Mina klasser → Vad eleverna ser → 1. Områden | Klassen → Vad eleverna ser → Områden (visas först) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden` | 1 → 1 | D |
| Lägg in innehåll (när det inte finns några områden) | alla | Mina klasser → Vad eleverna ser → 1. Områden | Klassen → Vad eleverna ser → Områden (visas först) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden` | 2 → 2 | D |
| Dölj Läsförståelse för ett område → Spara lägen per område | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj Para ihop för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj Quiz för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj Tidsjakten för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj Kunskapsjakt för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj Fånga sanningar för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj Memory för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj Räkna för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj **Havshoppet** för ett område → Spara – lärarens "Dölj" för Havshoppet | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj Ämnesläsning för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj äventyret Skattjakten för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj äventyret Spökjakten för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Dölj äventyret **Gruvan** för ett område → Spara | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Visa alla → Spara lägen per område | alla | Mina klasser → Vad eleverna ser → 3. Avancerat | Vad eleverna ser → Områden → Dölj övningslägen (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=omraden&oppen=lagen` | 4 → 4 | D |
| Plugga på/av → Spara moduler | alla | Mina klasser → Vad eleverna ser → 2. Delar i elevernas meny | Vad eleverna ser → Spel och delar | `mina-klasser?flik=ser` | `klassen/ser?del=spel` | 3 → 3 | D |
| Läsresan på/av → Spara moduler | alla | Mina klasser → Vad eleverna ser → 2. Delar i elevernas meny | Vad eleverna ser → Spel och delar | `mina-klasser?flik=ser` | `klassen/ser?del=spel` | 3 → 3 | D |
| Shoppen på/av → Spara moduler | alla | Mina klasser → Vad eleverna ser → 2. Delar i elevernas meny | Vad eleverna ser → Spel och delar | `mina-klasser?flik=ser` | `klassen/ser?del=spel` | 3 → 3 | D |
| Hitta rätt! på/av → Spara moduler – av som standard | alla | Mina klasser → Vad eleverna ser → 2. Delar i elevernas meny | Vad eleverna ser → Spel och delar | `mina-klasser?flik=ser` | `klassen/ser?del=spel` | 3 → 3 | D |
| Ekvationsresan på/av → Spara moduler – av som standard | alla | Mina klasser → Vad eleverna ser → 2. Delar i elevernas meny | Vad eleverna ser → Spel och delar | `mina-klasser?flik=ser` | `klassen/ser?del=spel` | 3 → 3 | D |
| Bråkresan på/av → Spara moduler | alla | Mina klasser → Vad eleverna ser → 2. Delar i elevernas meny | Vad eleverna ser → Spel och delar | `mina-klasser?flik=ser` | `klassen/ser?del=spel` | 3 → 3 | D |
| Schack på/av → Spara moduler – av som standard | alla | Mina klasser → Vad eleverna ser → 2. Delar i elevernas meny | Vad eleverna ser → Spel och delar | `mina-klasser?flik=ser` | `klassen/ser?del=spel` | 3 → 3 | D |
| Matchdagen på/av för hela klassen → Spara moduler – av som standard | alla | Mina klasser → Vad eleverna ser → 2. Delar i elevernas meny | Vad eleverna ser → Spel och delar | `mina-klasser?flik=ser` | `klassen/ser?del=spel` | 3 → 3 | D |
| Visa alla → Spara moduler – knapp ovanför raderna, bekräftas | alla | Mina klasser → Vad eleverna ser → 2. Delar i elevernas meny | Vad eleverna ser → Spel och delar | `mina-klasser?flik=ser` | `klassen/ser?del=spel` | **3 → 4** | D |
| Prov och Mattematchen: går inte att stänga av här, förklaras i raden | alla | Mina klasser → Vad eleverna ser → 2. Delar i elevernas meny | Vad eleverna ser → Spel och delar | `mina-klasser?flik=ser` | `klassen/ser?del=spel` | **1 → 2** | D |
| Klassens inställningar för Matchdagen (samma fält som för en elev) – eller Elever → *Hela klassen*, 2 klick | alla | Mina klasser → Vad eleverna ser → 2 → "Matchdagen: välj frågor för hela klassen" | Vad eleverna ser → Spel och delar → Matchdagen | `mina-klasser?flik=ser` | `klassen/ser?del=spel&oppen=matchdagen` | **2 → 3** | D |
| Kryssruta per klass → Spara byar | admin | Mina klasser → Vad eleverna ser → 2 → Byar | Vad eleverna ser → Spel och delar → Byar (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=spel&oppen=byar` | **3 → 5** | D |
| Visa alla → Spara byar | admin | Mina klasser → Vad eleverna ser → 2 → Byar | Vad eleverna ser → Spel och delar → Byar (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=spel&oppen=byar` | **3 → 5** | D |
| Dölj för alla andra klasser | admin | Mina klasser → Vad eleverna ser → 2 → Byar | Vad eleverna ser → Spel och delar → Byar (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=spel&oppen=byar` | **2 → 4** | D |
| Visa för alla | admin | Mina klasser → Vad eleverna ser → 2 → Byar | Vad eleverna ser → Spel och delar → Byar (hopfällt) | `mina-klasser?flik=ser` | `klassen/ser?del=spel&oppen=byar` | **2 → 4** | D |

### 3.5 Klassen → Schema och fokus

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Uppdateras av sig själv: tiden kvar varje sekund – måste finnas kvar | alla | Mina klasser → Fokusläge | Klassen → Schema och fokus → Fokusläge (överst, med "just nu") | `mina-klasser?flik=fokus` | `klassen/schema` | 2 → 1 | D |
| Hjälprutan med Dölj och visa – blir ett litet **?** | alla | Mina klasser → Fokusläge | Klassen → Schema och fokus → Fokusläge (överst, med "just nu") | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Mål: område, prov eller del | alla | Mina klasser → Fokusläge | Klassen → Schema och fokus → Fokusläge (överst, med "just nu") | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Till klockan | alla | Mina klasser → Fokusläge | Klassen → Schema och fokus → Fokusläge (överst, med "just nu") | `mina-klasser?flik=fokus` | `klassen/schema` | 2 → 1 | D |
| +15, +30, +45, +60 min | alla | Mina klasser → Fokusläge | Klassen → Schema och fokus → Fokusläge (överst, med "just nu") | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Dölj allt annat | alla | Mina klasser → Fokusläge | Klassen → Schema och fokus → Fokusläge (överst, med "just nu") | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Vad eleven får göra efter inlämnat prov | alla | Mina klasser → Fokusläge | Klassen → Schema och fokus → Fokusläge (överst, med "just nu") | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Lås klassen / Uppdatera låset | alla | Mina klasser → Fokusläge | Klassen → Schema och fokus → Fokusläge (överst, med "just nu") | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Lås upp nu | alla | Mina klasser → Fokusläge | Klassen → Schema och fokus → Fokusläge (överst, med "just nu") | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Uppdateras av sig själv: raden om vad som gäller just nu var 15:e sekund – måste finnas kvar | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 2 → 1 | D |
| Aktivera veckoschemat | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Raden om vad som gäller just nu | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 2 → 1 | D |
| + Lägg till lektion | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Ny lektion: Ämne | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 4 → 3 | D |
| Ny lektion: Från och Till | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Ny lektion: dagar mån–fre | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 4 → 3 | D |
| Ny lektion: Lägg till | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 4 → 3 | D |
| Ny lektion: Avbryt | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 4 → 3 | D |
| Lektion → Ändra → Spara | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 5 → 4 | D |
| Lektion → Ta bort | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 4 → 3 | D |
| "välj" på en lektion utan ämne | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Vilket ämne hör Läsresan, Mattematchen och de andra till? (hopfällt) | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 3 → 2 | D |
| Ämne per del (sex rullgardiner) | alla | Mina klasser → Fokusläge → Veckoschema (längst ned) | Klassen → Schema och fokus → Veckoschema | `mina-klasser?flik=fokus` | `klassen/schema` | 4 → 3 | D |

### 3.6 Klassen → Elever

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hjälprutan med Dölj och visa – blir ett litet **?** | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 3 → 2 | D |
| Elevtabellen: namn, användarnamn, lösenord | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 2 → 1 | D |
| Sök elev | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 2 → 1 | D |
| Lösenord → Visa – en läsning för just den eleven, som i dag | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 3 → 2 | D |
| Okänt lösenord → Sätt nytt | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 4 → 3 | D |
| Mynt → Visa – en läsning för just den eleven, som i dag | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 3 → 2 | D |
| Skriv ut inloggningskort | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 3 → 2 | D |
| Inloggningskort: välj elever, Markera alla, Avmarkera alla | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 4 → 3 | D |
| Inloggningskort: Skriv ut N kort | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 4 → 3 | D |
| Inloggningskort: Stäng | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 4 → 3 | D |
| Ge hela klassen mynt → antal → Ge → Ja, ge mynt | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| Lägg till elev | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 3 → 2 | D |
| Lägg till elev: Antal → Förbered konton | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 4 → 3 | D |
| Lägg till elev: Lägg till befintliga elever → välj → Lägg till valda | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 6 → 5 | D |
| Kontoeditorn: namn, användarnamn och lösenord per rad | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 4 → 3 | D |
| Kontoeditorn: Generera alla | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| Kontoeditorn: nytt förslag på en rad | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| Kontoeditorn: Skapa N konton | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| Kontoeditorn: Avbryt | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| Nya konton: Kopiera alla | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 6 → 5 | D |
| Nya konton: Skriv ut inloggningskort | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 6 → 5 | D |
| Nya konton: Stäng | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 6 → 5 | D |
| ⋯ (elevens meny) | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 3 → 2 | D |
| ⋯ → Byt lösenord – användarnamnet är låst | årskurs | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 4 → 3 | D |
| ⋯ → Byt lösenord eller användarnamn | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 4 → 3 | D |
| Byt lösenord: Generera enkelt lösenord | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| Byt lösenord: Spara – med genererat lösenord | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 6 → 5 | D |
| Byt lösenord: Stäng | alla | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| ⋯ → Ändra namn och avatar → Spara | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| ⋯ → Ge mynt: +10, +50 | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| ⋯ → Ge mynt: eget antal → Ge | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| ⋯ → Ta ur klassen → bekräfta | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| ⋯ → Ta bort konto → bekräfta | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 5 → 4 | D |
| Länken till Admin → Skapa klass (när klass saknas) | admin | Mina klasser → Elever | Klassen → Elever | `mina-klasser?flik=elever` | `klassen/elever` | 3 → 2 | D |
| Välj alla | alla | Mina klasser → Elever → Anpassningar per elev (under tabellen) | Elever: knapparna ovanför tabellen | `mina-klasser?flik=elever` | `klassen/elever` | 3 → 2 | D |
| Kryssruta per elev | alla | Mina klasser → Elever → Anpassningar per elev (under tabellen) | Elever: knapparna ovanför tabellen | `mina-klasser?flik=elever` | `klassen/elever` | 3 → 2 | D |
| Slå på för valda (Matchdagen) | alla | Mina klasser → Elever → Anpassningar per elev (under tabellen) | Elever: knapparna ovanför tabellen | `mina-klasser?flik=elever` | `klassen/elever` | 4 → 3 | D |
| Slå av för valda (Matchdagen) | alla | Mina klasser → Elever → Anpassningar per elev (under tabellen) | Elever: knapparna ovanför tabellen | `mina-klasser?flik=elever` | `klassen/elever` | 4 → 3 | D |
| Hela klassen (inställningar för elever utan egna) | alla | Mina klasser → Elever → Anpassningar per elev (under tabellen) | Elever: knapparna ovanför tabellen | `mina-klasser?flik=elever` | `klassen/elever` | 3 → 2 | D |
| Matchdagen på/av för eleven | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Följ klassens inställningar | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Frågor: Samma som Plugga / Välj områden själv | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Välj områden per ämne (hopfällda ämnen) | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 6 → 5 | D |
| Byt till Samma som Plugga | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Visa lästext till frågorna | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Gångertabeller 0–10 | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Svarssätt: Flerval / Skriv själv | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Klocka: Av, 30 s, 60 s | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Lugnt läge | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Paus efter: Av, 30, 45, 60 min | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Återställ lagnamn | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 4 → 3 | D |
| Spara – reglagen sparas direkt, områden och tabeller har Spara | alla | Mina klasser → Elever → Anpassningar per elev → eleven | Elever → eleven → panelen till höger → Anpassningar | `mina-klasser?flik=elever` | `klassen/elever?elev=` | 5 → 4 | D |

### 3.7 Klassen → Klasscentret

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Uppdateras av sig själv: klassens pokaler syns direkt – måste finnas kvar | admin | Mina klasser → Elever → Klasscentret → Pokaler | Klassen → Klasscentret → Pokaler (visas först) | `mina-klasser?flik=elever` | `klassen/klasscentret?del=pokaler` | 2 → 1 | D |
| Form: Guldpokal, Stjärna, Hjärta, Medalj | admin | Mina klasser → Elever → Klasscentret → Pokaler | Klassen → Klasscentret → Pokaler (visas först) | `mina-klasser?flik=elever` | `klassen/klasscentret?del=pokaler` | 3 → 2 | D |
| Titel och Text | admin | Mina klasser → Elever → Klasscentret → Pokaler | Klassen → Klasscentret → Pokaler (visas först) | `mina-klasser?flik=elever` | `klassen/klasscentret?del=pokaler` | 2 → 1 | D |
| 🏆 Dela ut pokalen | admin | Mina klasser → Elever → Klasscentret → Pokaler | Klassen → Klasscentret → Pokaler (visas först) | `mina-klasser?flik=elever` | `klassen/klasscentret?del=pokaler` | 3 → 2 | D |
| Raden om Läsresan: antal lästa texter, nästa milstolpe och "Ny pokal: … texter!" | admin | Mina klasser → Elever → Klasscentret → Pokaler | Klassen → Klasscentret → Pokaler (visas först) | `mina-klasser?flik=elever` | `klassen/klasscentret?del=pokaler` | 2 → 1 | D |
| Läsresans milstolpar delas ut av sig själva när sidan öppnas – händer oavsett flik, se val 15 | admin | Mina klasser → Elever → Klasscentret → Pokaler | Klassen → Klasscentret → Pokaler (visas först) | `mina-klasser?flik=elever` | `klassen/klasscentret?del=pokaler` | 2 → 1 | D |
| Klassens pokaler: listan, även de som delats ut automatiskt | admin | Mina klasser → Elever → Klasscentret → Pokaler | Klassen → Klasscentret → Pokaler (visas först) | `mina-klasser?flik=elever` | `klassen/klasscentret?del=pokaler` | 2 → 1 | D |
| Klassens pokaler: Ta bort (egna pokaler) → bekräfta – `confirm()` i dag, ruta i sidan sedan | admin | Mina klasser → Elever → Klasscentret → Pokaler | Klassen → Klasscentret → Pokaler (visas först) | `mina-klasser?flik=elever` | `klassen/klasscentret?del=pokaler` | 4 → 3 | D |
| Uppdateras av sig själv: insamlingen, saldot och historiken syns direkt – måste finnas kvar | admin | Mina klasser → Elever → Klasscentret → Insamling och Klasskassan | Klassen → Klasscentret → Insamling och kassa | `mina-klasser?flik=elever` | `klassen/klasscentret?del=kassa` | 2 → 2 | D |
| Insamlingens mätare | admin | Mina klasser → Elever → Klasscentret → Insamling och Klasskassan | Klassen → Klasscentret → Insamling och kassa | `mina-klasser?flik=elever` | `klassen/klasscentret?del=kassa` | 2 → 2 | D |
| Vem som har donerat | admin | Mina klasser → Elever → Klasscentret → Insamling och Klasskassan | Klassen → Klasscentret → Insamling och kassa | `mina-klasser?flik=elever` | `klassen/klasscentret?del=kassa` | 2 → 2 | D |
| Klasskassans saldo | admin | Mina klasser → Elever → Klasscentret → Insamling och Klasskassan | Klassen → Klasscentret → Insamling och kassa | `mina-klasser?flik=elever` | `klassen/klasscentret?del=kassa` | 2 → 2 | D |
| Föremål → Belopp → Lägg från klasskassan | admin | Mina klasser → Elever → Klasscentret → Insamling och Klasskassan | Klassen → Klasscentret → Insamling och kassa | `mina-klasser?flik=elever` | `klassen/klasscentret?del=kassa` | 4 → 4 | D |
| Kryssa i klasskassörer → Spara kassörer | admin | Mina klasser → Elever → Klasscentret → Insamling och Klasskassan | Klassen → Klasscentret → Insamling och kassa | `mina-klasser?flik=elever` | `klassen/klasscentret?del=kassa` | 4 → 4 | D |
| Klasskassans historik | admin | Mina klasser → Elever → Klasscentret → Insamling och Klasskassan | Klassen → Klasscentret → Insamling och kassa | `mina-klasser?flik=elever` | `klassen/klasscentret?del=kassa` | 2 → 2 | D |
| Kryssruta per elev → Spara | admin | Mina klasser → Elever → Klasscentret → Vem får inreda? och Rummets historik | Klassen → Klasscentret → Rummet | `mina-klasser?flik=elever` | `klassen/klasscentret?del=rummet` | 4 → 4 | D |
| Alla får inreda | admin | Mina klasser → Elever → Klasscentret → Vem får inreda? och Rummets historik | Klassen → Klasscentret → Rummet | `mina-klasser?flik=elever` | `klassen/klasscentret?del=rummet` | 3 → 3 | D |
| Rummets historik → ↩ Återställ → bekräfta | admin | Mina klasser → Elever → Klasscentret → Vem får inreda? och Rummets historik | Klassen → Klasscentret → Rummet | `mina-klasser?flik=elever` | `klassen/klasscentret?del=rummet` | 4 → 4 | D |

### 3.8 Undervisning → Läxor

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Uppdateras av sig själv: antalet klara läses om högst en gång i minuten och när läraren kommer tillbaka till webbläsarfliken; inget läses när den är dold – måste finnas kvar | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | 1 → 1 | E |
| Klassens knapp per klass | alla | Läxor | Klassväljaren i menyn | `laxor` | `?klass=` | 2 → 2 | E |
| Ny läxa – sidans huvudknapp (från Hem direkt med *Ny läxa*: 1) | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | 2 → 2 | E |
| Läsläxa (mallen) – neutral knapp bredvid | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | 2 → 2 | E |
| Visa arkiverade läxor | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | 2 → 2 | E |
| Äldre läxor (hopfällt) | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | 2 → 2 | E |
| Läxa: N av M klara → elevlistan | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | 2 → 2 | E |
| Elevlistan → Uppdatera | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | 3 → 3 | E |
| Läxa: Redigera | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | 2 → 2 | E |
| Läxa: Visa på tavlan | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | 2 → 2 | E |
| Läxa: Kopiera till annan klass – i ⋯ | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | **2 → 3** | E |
| Läxa: Arkivera / Återställ – i ⋯ | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | **2 → 3** | E |
| Läxa: Radera → bekräfta – i ⋯ | alla | Läxor | Undervisning → Läxor | `laxor` | `laxor` | **3 → 4** | E |
| Använd mallen Läsläxa | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Klasser (en eller flera) | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Titel | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 1 → 1 | E |
| Ämne (valfritt) | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Beskrivning (valfri) | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 1 → 1 | E |
| Bilaga PDF eller bild: välj eller släpp en fil, Byt fil, Öppna | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Bilaga Länk (adress, rubrik) | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Bilaga Text (Fetstil, Lista) | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Bilaga Glosor: rad för rad, Lägg till ord, språk | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Glosor: Klistra in en lista → Använd, Lägg till sist eller Ersätt | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 4 → 4 | E |
| Glosor: flera rader inklistrade i en ordruta öppnar samma förhandsvisning | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Glosor: Hämta från en tidigare läxa | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 4 → 4 | E |
| Bilaga Gångertabell: tabeller, Även division, Mål | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Bilaga Öva i Plugga: Ämne, Område, Spelläge | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Bilaga: flytta ⋮⋮, ↑, ↓ | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 3 → 3 | E |
| Bilaga: ta bort | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 3 → 3 | E |
| Klar till: Till imorgon, Till fredag, Om en vecka, Eget datum | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Synlig: Nu eller Senare | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Ge Pluggmynt för träningen | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Spara läxan – minst en bilaga krävs | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 3 → 3 | E |
| Tillbaka, ← Läxor, Avbryt | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 2 → 2 | E |
| Frågan om osparade ändringar när man lämnar sidan | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 1 → 1 | E |
| Visa på tavlan (sparad läxa) – kortare direkt i listan | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 3 → 3 | E |
| Radera (sparad läxa) → bekräfta – kortare direkt i listan | alla | Läxor → Ny läxa | Undervisning → Läxor → Ny läxa | `laxor?vy=ny` | `laxor?vy=ny` | 4 → 4 | E |
| ← Läxor | alla | Läxor → Visa på tavlan | oförändrad projektorvy | `laxor/visa?id=` | `laxor/visa?id=` | 3 → 3 | – |
| Öppna en bilaga, Öppna i ny flik | alla | Läxor → Visa på tavlan | oförändrad projektorvy | `laxor/visa?id=` | `laxor/visa?id=` | 3 → 3 | – |
| Helskärm | alla | Läxor → Visa på tavlan | oförändrad projektorvy | `laxor/visa?id=` | `laxor/visa?id=` | 3 → 3 | – |

### 3.9 Undervisning → Prov

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Att rätta → Rätta – står överst | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | 2 → 2 | E |
| Länken Provtillfällen | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | 2 → 2 | E |
| Nytt prov – sidans huvudknapp (från Hem direkt med *Nytt prov*: 1) | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | 2 → 2 | E |
| Prov: Redigera | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | 2 → 2 | E |
| Prov: Kör i klass | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | 2 → 2 | E |
| Prov: Förhandsvisa som elev – i ⋯, elevens utseende ändras inte | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | **2 → 3** | E |
| Prov: Skriv ut – i ⋯ | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | **2 → 3** | E |
| Prov: Kopiera – i ⋯ | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | **2 → 3** | E |
| Prov: Radera → bekräfta – i ⋯ | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | **3 → 4** | E |
| Kollegors prov (hopfällt): kör i klass | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | 3 → 3 | E |
| Kollegors prov (hopfällt): förhandsvisa, kopiera – i ⋯ | alla | Prov → Mina prov | Undervisning → Prov → fliken Mina prov | `prov` | `prov` | **3 → 4** | E |
| ← Mina prov, Tillbaka | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Namn, Beskrivning | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 1 → 1 | E |
| Ämne, Årskurs | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Hämta från område: Ämne, Visa, Område, Välj alla → Lägg till i provet | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 6 → 6 | E |
| Skapa med AI: Ämne, Årskurs, Antal, Poängsätt, frågetyper, Önskemål, Material | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Skapa med AI: Kopiera prompten, Visa prompten | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 3 → 3 | E |
| Skapa med AI: klistra in → Granska → Lägg till i provet | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 4 → 4 | E |
| Förhandsvisa som elev – elevens utseende ändras inte | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Skriv ut | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Poängsätt frågorna | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Visa poängen för eleven | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Använd nivåerna EG / G / MG | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Visa facit när provet lämnas tillbaka | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Visa poängkriterierna i elevens resultat | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Stavningskontroll | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Tidsgräns | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 1 → 1 | E |
| Stavfel: halva poängen eller rätta själv | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Fel svar på kortsvar rättas som fel | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Färggränser: gul från, grön från | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 1 → 1 | E |
| Fråga om körda tillfällen när färggränserna ändrats: Ja, uppdatera / Nej, behåll | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 4 → 4 | E |
| Pluggmynt: Inga, Fast summa, Mynt per poäng | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Lägg till fråga → frågetyp | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 3 → 3 | E |
| Frågans fält, facit, poäng, kriterier → Lägg till / Klar | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 4 → 4 | E |
| Frågan: Lägg till alternativ, par eller sak; Ta bort raden | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 4 → 4 | E |
| Frågan: klistra in flera alternativ, par eller saker på en gång | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 3 → 3 | E |
| Frågan: Hur visas svaren?, Rättning av stora bokstäver och stavning | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 4 → 4 | E |
| Fråga: Redigera (sparat prov) | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 3 → 3 | E |
| Fråga: kopiera (sparat prov) | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 3 → 3 | E |
| Fråga: ta bort (sparat prov) → Ångra | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 3 → 3 | E |
| Fråga: dra ⋮⋮, Alt + ↑ ↓, Flytta till… → Till plats → Flytta (sparat prov) | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 4 → 4 | E |
| Avsnitt och textblock | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 3 → 3 | E |
| Spara provet | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 2 → 2 | E |
| Frågan om osparade ändringar när man lämnar sidan | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 1 → 1 | E |
| Kör i klass, Kopiera (sparat prov) – kortare direkt i listan Mina prov | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 3 → 3 | E |
| Radera (sparat prov) → bekräfta – kortare direkt i listan Mina prov | alla | Prov → Mina prov → Redigera eller Nytt prov | Undervisning → Prov → provet | `prov?vy=ny&id=` | `prov?vy=ny&id=` | 4 → 4 | E |
| När listan öppnas märks äldre tillfällen som väntar på rättning, så att de syns i märket och Att rätta – måste finnas kvar | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 2 → 2 | E |
| Kör ett prov i klass → Prov → Vidare | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 4 → 4 | E |
| Kör i klass: Klass – räknat från knappen *Kör i klass* i Mina prov, som är kortast | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 3 → 3 | E |
| Kör i klass: Tidsgräns, Ingen | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 3 → 3 | E |
| Kör i klass: Extra tid för enskilda elever (hopfällt) | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 4 → 4 | E |
| Kör i klass: Helskärmsläge av eller på | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 3 → 3 | E |
| Kör i klass: Helskärmsläge → Undantag för enskilda elever (hopfällt) | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 4 → 4 | E |
| Kör i klass: "Efter inlämning får eleven:" | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 3 → 3 | E |
| Kör i klass: Fokusläge: Lås klassen till provet, till klockan, Dölj allt annat | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 3 → 3 | E |
| Kör i klass: Öppna nu – klassen väljs i rutan | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 4 → 4 | E |
| Kör i klass: Spara och öppna senare | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 4 → 4 | E |
| Kör i klass: Avbryt | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 3 → 3 | E |
| Tillfälle: Öppna (förberett), med samma val som i Kör i klass → Öppna | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 4 → 4 | E |
| Tillfälle: Stäng → Stäng provet | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 4 → 4 | E |
| Tillfälle: Översikt, Rätta (pågår eller väntar på rättning) | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | 3 → 3 | E |
| Tillfälle: Omprov (i ⋯) → välj elever (Markera alla, Ingen) → Öppna nu / Spara och öppna senare | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | **5 → 6** | E |
| Tillfälle: Radera (i ⋯) → bekräfta | alla | Prov → Provtillfällen | Undervisning → Prov → fliken Provtillfällen | `prov/tillfallen` | `prov/tillfallen` | **4 → 5** | E |
| Avslutat tillfälle: Öppna igen (i ⋯) → bekräfta | alla | Prov → Provtillfällen, avslutade tillfällen | Undervisning → Prov → fliken Provtillfällen → Avslutade (hopfällt) | `prov/tillfallen` | `prov/tillfallen?oppen=avslutade` | **4 → 6** | E |
| Avslutat tillfälle: Översikt | alla | Prov → Provtillfällen, avslutade tillfällen | Undervisning → Prov → fliken Provtillfällen → Avslutade (hopfällt) | `prov/tillfallen` | `prov/tillfallen?oppen=avslutade` | **3 → 4** | E |
| Avslutat tillfälle: Rätta (redan rättat) | alla | Prov → Provtillfällen, avslutade tillfällen | Undervisning → Prov → fliken Provtillfällen → Avslutade (hopfällt) | `prov/tillfallen` | `prov/tillfallen?oppen=avslutade` | **3 → 4** | E |
| Avslutat tillfälle: Resultat | alla | Prov → Provtillfällen, avslutade tillfällen | Undervisning → Prov → fliken Provtillfällen → Avslutade (hopfällt) | `prov/tillfallen` | `prov/tillfallen?oppen=avslutade` | **3 → 4** | E |
| Avslutat tillfälle: Omprov (i ⋯) → välj elever → Öppna nu / Spara och öppna senare | alla | Prov → Provtillfällen, avslutade tillfällen | Undervisning → Prov → fliken Provtillfällen → Avslutade (hopfällt) | `prov/tillfallen` | `prov/tillfallen?oppen=avslutade` | **5 → 7** | E |
| Avslutat tillfälle: Radera (i ⋯) → bekräfta | alla | Prov → Provtillfällen, avslutade tillfällen | Undervisning → Prov → fliken Provtillfällen → Avslutade (hopfällt) | `prov/tillfallen` | `prov/tillfallen?oppen=avslutade` | **4 → 6** | E |
| Uppdateras av sig själv: vem som skriver och har lämnat in läses om var 60:e sekund medan provet är öppet, tiden kvar räknas ner var 15:e sekund; inget läses när webbläsarfliken är dold – måste finnas kvar | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 1 → 1 | E |
| Uppdateras av sig själv: pausade elever syns direkt – måste finnas kvar | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 1 → 1 | E |
| ← Provtillfällen | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 2 → 2 | E |
| Vilka som skriver, har lämnat in, inte har börjat | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 1 → 1 | E |
| Rätta alla automatiska frågor | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 2 → 2 | E |
| Extra tid och anpassningar per elev → Spara | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 4 → 4 | E |
| Helskärm: Helskärmsläge av eller på → Spara | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 4 → 4 | E |
| Helskärm: Undantag för enskilda elever → Spara | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 5 → 5 | E |
| Pausade elever: panelen med namn och hur länge – syns bara när någon har lämnat helskärmen; måste synas direkt | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 1 → 1 | E |
| Pausade elever: Släpp in | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 2 → 2 | E |
| Pausade elever: Släpp in +5 min – bara när provet har tidsgräns | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 2 → 2 | E |
| Pausade elever: Släpp in alla – från två pausade | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 2 → 2 | E |
| Pausade elever: +5 min till alla → Släpp in alla – bara när provet har tidsgräns | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 3 → 3 | E |
| Pausade elever: Ljud – valet sparas i webbläsaren | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 2 → 2 | E |
| Pausade elever: Blinkande flikrubrik – valet sparas i webbläsaren | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 2 → 2 | E |
| Uppdatera nu | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 2 → 2 | E |
| Resultat | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 2 → 2 | E |
| Stäng → Stäng provet, Öppna igen → bekräfta | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 3 → 3 | E |
| Omprov → välj elever → Öppna nu / Spara och öppna senare | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 4 → 4 | E |
| Radera → bekräfta | alla | Hem → "Provet är öppet" → Öppna | Undervisning → Prov → tillfället | `prov/tillfalle?t=` | `prov/tillfalle?t=` | 3 → 3 | E |
| ← Provtillfällen | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Vyerna Per fråga, Per elev, Översikt – sidans enda lager flikar | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Dölj namn | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| När sidan öppnas skapas rättningar som saknas, med automatiska förslag, nya förslag läggs till i dem som inte är tillbakalämnade, och räknarna för "att rätta" rättas; allt sparas utan klick – måste finnas kvar | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 1 → 1 | E |
| Poäng, bedömningar och kommentarer sparas av sig själva efter några sekunder, och direkt när läraren lämnar sidan, byter flik eller stänger den; Spara-knapp saknas – måste finnas kvar | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 1 → 1 | E |
| Raden "Sparar…", "Sparat 10:42" eller "Kunde inte spara", med nya försök – måste finnas kvar | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 1 → 1 | E |
| När sidan öppnas betalas pluggmynt som inte hann betalas ut förra gången – måste finnas kvar | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 1 → 1 | E |
| Lämna tillbaka till alla rättade → Visa facit → Lämna tillbaka | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 3 → 3 | E |
| Rätta alla automatiska frågor, med sammanfattning och Stäng | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Färggränser i efterhand → Spara | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Per fråga: välj fråga, ‹ Föregående, Nästa fråga › | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Bedömning: Rätt, Delvis, Fel | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Poäng: sifferfält, snabbknappar (0, ½, 1 …) eller − och + | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Kommentar | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 1 → 1 | E |
| Tangenter: 1 Rätt, 2 Delvis, 3 Fel, + och − halva poäng, Tab nästa kort, Enter till fältet, N nästa fråga – måste fungera likadant | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 1 → 1 | E |
| Godkänn det automatiska förslaget | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Lägg till svaret i facit | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Bedömningsstöd (hopfällt), Poängkriterier | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Per elev: välj elev, ‹ Föregående elev, Nästa elev › | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 3 → 3 | E |
| Per elev: Nivå (frivillig), Helhetskommentar | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 3 → 3 | E |
| Per elev: Lämna tillbaka → Lämna tillbaka | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 4 → 4 | E |
| Per elev: Ångra tillbakalämning | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 3 → 3 | E |
| Översikt: tabellen elever × frågor, sortera på namn eller resultat | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 3 → 3 | E |
| Översikt: Per fråga – svårast först | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Översikt: Per avsnitt | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Översikt: Fördelning av poängen och Nivåerna du satt | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 2 → 2 | E |
| Översikt: Jämför med mina andra klasser, Försök igen – läser de andra klasserna först vid klicket, som i dag | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 3 → 3 | E |
| Översikt: klick på fråga eller elev | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 3 → 3 | E |
| Översikt: ⬇ Exportera CSV | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 3 → 3 | E |
| Översikt: 🖨 Skriv ut provet | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 3 → 3 | E |
| Översikt: 🖨 Skriv ut resultat | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 3 → 3 | E |
| Översikt → elev: ← Hela klassen, Föregående, Nästa, Rätta eleven, 🖨 Skriv ut | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 4 → 4 | E |
| Utskriften: val för namn, facit och kriterier → 🖨 Skriv ut, Stäng | alla | Hem → Att göra → Rätta | Undervisning → Prov → tillfället → Rätta | `prov/ratta?t=` | `prov/ratta?t=` | 4 → 4 | E |

### 3.10 Undervisning → Live

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Uppdateras av sig själv: pågående matcher direkt, klockan varje sekund – måste finnas kvar | alla | Live | Undervisning → Live | `live` | `live` | 1 → 1 | E |
| När sidan är öppen avslutas matcher vars tid har gått ut – måste finnas kvar | alla | Live | Undervisning → Live | `live` | `live` | 1 → 1 | E |
| Aktiva matcher → Öppna projektorvy | alla | Live | Undervisning → Live | `live` | `live` | 2 → 2 | E |
| Aktiv match → Ändra nämnare → Spara | alla | Live | Undervisning → Live | `live` | `live` | 3 → 3 | E |
| Match i lobbyn → Radera → bekräfta | alla | Live | Undervisning → Live | `live` | `live` | 3 → 3 | E |
| Avslutad match → vinnare och resultat per klass | alla | Live → Historik | Undervisning → Live → Historik (hopfällt) | `live?historik=` | `live?historik=` | **2 → 3** | E |
| Avslutad match: Elevresultat eller Topplista | alla | Live → Historik | Undervisning → Live → Historik (hopfällt) | `live?historik=` | `live?historik=` | **2 → 3** | E |
| Avslutad match: Andel rätt per fråga, uppgift eller kategori | alla | Live → Historik | Undervisning → Live → Historik (hopfällt) | `live?historik=` | `live?historik=` | **2 → 3** | E |
| Avslutad match: Handlingar (Meteorstormen) | alla | Live → Historik | Undervisning → Live → Historik (hopfällt) | `live?historik=` | `live?historik=` | **2 → 3** | E |
| När matchen öppnas sparas resultatet om det saknas, och mynt som inte hann betalas ut betalas – måste finnas kvar | alla | Live → Historik | Undervisning → Live → Historik (hopfällt) | `live?historik=` | `live?historik=` | **2 → 3** | E |
| Saknades resultatet och admin öppnar matchen delas också pokaler, klassbonus och priset till klasskassan ut i Klasscentret – måste finnas kvar | admin | Live → Historik | Undervisning → Live → Historik (hopfällt) | `live?historik=` | `live?historik=` | **2 → 3** | E |
| Alla frågor eller uppgifter, Varje elev och fråga (hopfällt) | alla | Live → Historik | Undervisning → Live → Historik (hopfällt) | `live?historik=` | `live?historik=` | **3 → 4** | E |
| ← Till Live – heter *Live* | alla | Live → Historik | Undervisning → Live → Historik (hopfällt) | `live?historik=` | `live?historik=` | **3 → 4** | E |
| Format: Klassmatchen | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Format: Snilleblixten | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Format: Guldrushen | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Format: Datakuppen | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Format: Meteorstormen | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Format: Kurragömma (Experiment) | admin | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Spelläge: gångertabellen 0–10 eller Plugga-frågor | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Plugga-frågor: Ämne, Arbetsområde | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 3 → 3 | E |
| Plugga-frågor: Visa lästext, Ta med tidslinjefrågor | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Svarssätt | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Klasser – den valda klassen är ikryssad från början, se val 3 | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Matchlängd 5–30 min | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Klassmatchen: Nämnare per klass | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 1 → 1 | E |
| Klassmatchen: Trollkarlsduellen, trollkarl per klass, ⇄ Byt | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Klassmatchen: Mynt-pris till vinnarklassen | admin | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 1 → 1 | E |
| Pris till 1:a plats, Pluggmynt per rätt svar, Tak per elev | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 1 → 1 | E |
| Snilleblixten: Antal frågor, Tid per fråga | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Snilleblixten: Slumpa frågeordningen, Visa frågan på elevernas skärmar | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Guldrushen: Stöld och byte | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Datakuppen: Hackning | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Meteorstormen: Läge, 🌀 Attacker | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Kurragömma: Gömtid, Startsökare, Tystnadsregeln, Karta | admin | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Visa namn i händelseflödet på projektorn | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 2 → 2 | E |
| Matchnamn | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 1 → 1 | E |
| Skapa lobby – klassen behöver inte väljas | alla | Hem → Starta Live (formuläret Skapa Live-match) | Undervisning → Live → Ny match, direkt från Hem | `live` | `live?vy=ny` | 3 → 2 | E |
| ← Live, ← Till Live | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 3 → 3 | – |
| ▶ STARTA MATCH (STARTA, STARTA STORMEN) | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 3 → 3 | – |
| Nämnare, ⇄ Byt trollkarlar, trollkarl per klass i lobbyn | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 3 → 3 | – |
| Avbryt matchen, Radera matchen → bekräfta – `confirm()` i dag | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 4 → 4 | – |
| Vyerna Raketrace, Statistik, Dragkamp, Trollkarlsduellen, även med tangenterna 1–4 | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 3 → 3 | – |
| Ljud på/av, Musik på/av | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 3 → 3 | – |
| ⛶ Fullskärm | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 3 → 3 | – |
| ÷ Nämnare under matchen | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 3 → 3 | – |
| Avsluta → bekräfta – `confirm()` i dag | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 4 → 4 | – |
| Snilleblixten: huvudknappen NÄSTA FRÅGA ▶, efter sista frågan 🏆 Till pallen! | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 3 → 3 | – |
| Snilleblixten: Avsluta frågan nu, Hoppa över | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 3 → 3 | – |
| Snilleblixten: Avsluta spelet → bekräfta – `confirm()` i dag | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 4 → 4 | – |
| Kurragömma: 🔔 Vissla → eleven, Läs listan igen ↻, Stäng | admin | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 4 → 4 | – |
| 📺 Öppna elevskärm, Stäng elevskärm | alla | Live → projektorvyn | oförändrad projektorvy | `live?id=` | `live?id=` | 3 → 3 | – |

### 3.11 Undervisning → Fråga klassen

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ny fråga – sidans huvudknapp (från Hem direkt med *Ny fråga*: 1) | alla | Live → Fråga klassen | Undervisning → Fråga klassen | `fraga` | `fraga` | 3 → 2 | E |
| Tre mallar – neutrala knappar bredvid | alla | Live → Fråga klassen | Undervisning → Fråga klassen | `fraga` | `fraga` | 3 → 2 | E |
| Fråga: Öppna | alla | Live → Fråga klassen | Undervisning → Fråga klassen | `fraga` | `fraga` | 3 → 2 | E |
| Fråga: Stäng | alla | Live → Fråga klassen | Undervisning → Fråga klassen | `fraga` | `fraga` | 3 → 2 | E |
| Fråga: Redigera | alla | Live → Fråga klassen | Undervisning → Fråga klassen | `fraga` | `fraga` | 3 → 2 | E |
| Pågående fråga: Visa resultat, Projektor | alla | Live → Fråga klassen | Undervisning → Fråga klassen | `fraga` | `fraga` | 3 → 2 | E |
| Stängd fråga: Öppna igen | alla | Live → Fråga klassen, stängda frågor | Undervisning → Fråga klassen → Tidigare frågor (hopfällt) | `fraga` | `fraga?oppen=tidigare` | 3 → 3 | E |
| Stängd fråga: Visa resultat, Projektor | alla | Live → Fråga klassen, stängda frågor | Undervisning → Fråga klassen → Tidigare frågor (hopfällt) | `fraga` | `fraga?oppen=tidigare` | 3 → 3 | E |
| Fråga: Kopiera (i ⋯) → klass → Kopiera | alla | Live → Fråga klassen, stängda frågor | Undervisning → Fråga klassen → Tidigare frågor (hopfällt) | `fraga` | `fraga?oppen=tidigare` | **5 → 6** | E |
| Fråga: Radera (i ⋯) → bekräfta | alla | Live → Fråga klassen, stängda frågor | Undervisning → Fråga klassen → Tidigare frågor (hopfällt) | `fraga` | `fraga?oppen=tidigare` | **4 → 5** | E |
| ← Tillbaka till listan | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Mallarna i formuläret | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Klass – den valda klassen är ifylld | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Titel | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 1 → 1 | E |
| Frågetyp per fråga | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Frågans text, exempel, etiketter vid 1 och 5 | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 1 → 1 | E |
| Alternativ, Lägg till alternativ, ta bort, Eleverna får välja flera | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Lägg till fråga, Ta bort | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Live på projektorn / Tyst – bara jag ser svaren | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Anonymt | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Visa resultatet för eleverna när jag stänger | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Öppna nu | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Spara till senare | alla | Hem → Fråga klassen (formuläret) | Hem → Ny fråga (formuläret) | `fraga?vy=ny` | `fraga?vy=ny` | 2 → 2 | E |
| Uppdateras av sig själv: svaren syns direkt – måste finnas kvar | alla | Live → Fråga klassen → Visa resultat | Undervisning → Fråga klassen → frågan | `fraga/resultat?id=` | `fraga/resultat?id=` | 3 → 2 | E |
| ← Fråga klassen | alla | Live → Fråga klassen → Visa resultat | Undervisning → Fråga klassen → frågan | `fraga/resultat?id=` | `fraga/resultat?id=` | 4 → 3 | E |
| Exportera | alla | Live → Fråga klassen → Visa resultat | Undervisning → Fråga klassen → frågan | `fraga/resultat?id=` | `fraga/resultat?id=` | 4 → 3 | E |
| Projektor | alla | Live → Fråga klassen → Visa resultat | Undervisning → Fråga klassen → frågan | `fraga/resultat?id=` | `fraga/resultat?id=` | 4 → 3 | E |
| ← Fråga klassen | alla | Live → Fråga klassen → Projektor | oförändrad projektorvy | `fraga/projektor?id=` | `fraga/projektor?id=` | 4 → 3 | – |
| 👀 Visa resultatet / Dölj resultatet | alla | Live → Fråga klassen → Projektor | oförändrad projektorvy | `fraga/projektor?id=` | `fraga/projektor?id=` | 4 → 3 | – |
| ⛶ Fullskärm | alla | Live → Fråga klassen → Projektor | oförändrad projektorvy | `fraga/projektor?id=` | `fraga/projektor?id=` | 4 → 3 | – |
| ← och → mellan frågorna | alla | Live → Fråga klassen → Projektor | oförändrad projektorvy | `fraga/projektor?id=` | `fraga/projektor?id=` | 4 → 3 | – |

### 3.12 Undervisning → Mattematchen

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Lista: pågående, kommande och tidigare | admin | Live → Mattematchen (och kort på Admin) | Undervisning → Mattematchen | `mattematchen` | `mattematchen` | 2 → 1 | E |
| Skapa Mattematch | admin | Live → Mattematchen (och kort på Admin) | Undervisning → Mattematchen | `mattematchen` | `mattematchen` | 3 → 2 | E |
| Formuläret: Tävlingsnamn, Deltagande klasser, Välj alla, Inga | admin | Live → Mattematchen (och kort på Admin) | Undervisning → Mattematchen | `mattematchen` | `mattematchen` | 4 → 3 | E |
| Formuläret: Startdatum, Starttid, Slutdatum, Sluttid | admin | Live → Mattematchen (och kort på Admin) | Undervisning → Mattematchen | `mattematchen` | `mattematchen` | 3 → 2 | E |
| Skapa tävlingen, Avbryt | admin | Live → Mattematchen (och kort på Admin) | Undervisning → Mattematchen | `mattematchen` | `mattematchen` | 4 → 3 | E |
| Uppdateras av sig själv: topplistan och klasskampen läses om var 30:e sekund medan tävlingen inte är avslutad; inget läses när webbläsarfliken är dold – måste finnas kvar | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 3 → 2 | E |
| ← Alla Mattematcher – heter *Mattematchen* | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 4 → 3 | E |
| Starta nu, Stoppa, Fortsätt | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 4 → 3 | E |
| Avsluta → bekräfta – `confirm()` i dag, ruta i sidan sedan | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 5 → 4 | E |
| Ändra → Spara ändringar | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 5 → 4 | E |
| Följ tävlingen: topplistan och klasskampen, Uppdatera | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 4 → 3 | E |
| Resultat: Vinnare individuellt, Vinnande klass, Statistik, Topp 25 | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 3 → 3 | E |
| Totalt per klass: rätt, fel och felprocent, summa per årskurs och Hela skolan | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 3 → 2 | E |
| Totalt per klass: Uppdatera (när resultatet inte är sparat) | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 4 → 3 | E |
| När admin öppnar en avslutad tävling första gången sparas resultatet, och vinnarklassen får sin pokal i Klasscentret – måste finnas kvar | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 3 → 3 | E |
| Klasskampen: Årskurs | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 4 → 3 | E |
| Elevresultat: Klass, sortera tabellen | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 4 → 3 | E |
| Elevresultat: klick på elev → Per multiplikationstabell och Totalt i multiplikation | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 4 → 3 | E |
| Hela tävlingen per tabell 0–10 (hopfällt) | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 4 → 4 | E |
| Nollställ tävlingen (skriv namnet för att bekräfta) | admin | Live → Mattematchen → tävlingen | Undervisning → Mattematchen → tävlingen | `mattematchen?id=` | `mattematchen?id=` | 4 → 3 | E |

### 3.13 Material → Plugga-områden

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hjälprutan med Dölj och visa – är ett litet **?** bredvid rubriken | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 3** | F |
| Ämnesflikar – sidans enda lager flikar | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 3** | F |
| Nytt ämne: Id, Namn, Ikon, Beskrivning → Skapa ämne | admin | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 4** | F |
| Visa årskurs | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 3** | F |
| Visa: Allt material / Mitt material | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 3** | F |
| Sortera på Område eller Årskurs – en rullgardin | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 3** | F |
| Skapa nytt område – sidans huvudknapp | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 3** | F |
| Område: Använd (→ klassens områden) | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 3** | F |
| Område: Duplicera | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 3** | F |
| Område: Redigera – i ⋯ och i detaljerna, årskurs bara eget material | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 4** | F |
| Område: Granska innehållet – raden öppnar detaljerna | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 3** | F |
| Område: Lägg till innehåll – i ⋯ och i detaljerna, årskurs bara eget material | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 4** | F |
| Område: Skapa ämnestexter – i ⋯ och i detaljerna, årskurs bara eget material | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **2 → 4** | F |
| Område: Ta bort → bekräfta – i ⋯, årskurs bara eget material | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 5** | F |
| Granska: redigera en fråga, par, händelse, text → Spara | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| Granska: Lägg till fråga, par, händelse, text | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 4** | F |
| Granska: Lästext till en fråga | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| Granska: Ta bort → bekräfta (Ångra heter Avbryt) | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 4** | F |
| Granska: tidslinjens spann Från, Till → Spara spann / Automatiskt | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 4** | F |
| Lägg till innehåll: Eget önskemål, Nya händelser | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 5** | F |
| Lägg till innehåll: Kopiera AI-prompt för mer innehåll | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 5** | F |
| Lägg till innehåll: Ladda upp .json, Visa exempel | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 5** | F |
| Lägg till innehåll: Kontrollera → Lägg till i området | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **4 → 6** | F |
| Lägg till innehåll: Stäng | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 5** | F |
| Ämnestexter: Antal texter per nivå, Önskemål, Eget material | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 5** | F |
| Ämnestexter: Kopiera AI-prompt | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 5** | F |
| Ämnestexter: Kontrollera → Spara | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **4 → 6** | F |
| Ämnestexter: Förhandsgranska, Läs igen, ta bort, Ångra | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **3 → 4** | F |
| Ämnestexter: redigera rubrik, nivå, Typ av text, text → Spara | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| Ämnestexter: Lägg till fråga, Ta bort frågan i en text | alla | Material → Plugga-områden | Material → Plugga-områden | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| Stegknapparna 1–4 överst (hoppar direkt till ett steg) – måste finnas kvar, annars blir vägen längre | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **3 → 4** | F |
| Steg 1: Namn på området | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **2 → 3** | F |
| Steg 1: Årskurs, Symbol | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **3 → 4** | F |
| Steg 2: Innehållstyper, Antal händelser, Eget önskemål | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| Steg 3: Kopiera AI-prompt för valda typer | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| Steg 3: Räknegenerator (varianter, Bildstöd, Talstorlek, Räknesätt) | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| Steg 3: klistra in, Ladda upp fil, Infoga exempel, Rensa | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| Steg 3: Kontrollera | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| Steg 4: Synliga lägen för eleverna, även Havshoppet och äventyren (gäller alla klasser) | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| Steg 4: ← Till AI-verkstaden (steg 3) | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |
| ← Föregående, Nästa → | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **3 → 4** | F |
| Spara (steg 3 → klistra in → steg 4 → Spara) | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **5 → 6** | F |
| Avbryt → Avbryt / Stäng utan att spara | alla | Material → Plugga-områden → Skapa nytt område (guiden) | Material → Plugga-områden → Skapa nytt område (guiden) | `material?flik=plugga` | `material/plugga` | **4 → 5** | F |

### 3.14 Material → Spel och resor

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Förklaringen med nivåtabellen | alla | Material → Läsresan | Material → Spel och resor → Läsresan | `material?flik=lasresan` | `material/spel?flik=lasresan` | **2 → 3** | F |
| Hjälprutans länk till nivåerna – leder till Elever (en elev) och Vad eleverna ser → Läsresan (klassen); länken ligger kvar synlig, inte inne i **?** | alla | Material → Läsresan | Material → Spel och resor → Läsresan | `material?flik=lasresan` | `material/spel?flik=lasresan` | **3 → 4** | F |
| Hjälprutans länk till nivåerna – leder till Elever (en elev) och Vad eleverna ser → Ekvationsresan (klassen) | alla | Material → Ekvationsresan | Material → Spel och resor → Ekvationsresan | `material?flik=ekvationsresan` | `material/spel?flik=ekvationsresan` | **3 → 4** | F |
| Nivå | alla | Material → Ekvationsresan | Material → Spel och resor → Ekvationsresan | `material?flik=ekvationsresan` | `material/spel?flik=ekvationsresan` | **3 → 4** | F |
| Börja om | alla | Material → Ekvationsresan | Material → Spel och resor → Ekvationsresan | `material?flik=ekvationsresan` | `material/spel?flik=ekvationsresan` | **3 → 4** | F |
| Nivåer, svara, Hjälp mig, Visa lösningen (som eleven) – elevens spelvy ändras inte | alla | Material → Ekvationsresan | Material → Spel och resor → Ekvationsresan | `material?flik=ekvationsresan` | `material/spel?flik=ekvationsresan` | **3 → 4** | F |
| Hjälprutans länk till framsteg och rekommendationer – leder till Hur går det? → Bråkresan och Vad eleverna ser → Bråkresan | alla | Material → Bråkresan | Material → Spel och resor → Bråkresan | `material?flik=brakresan` | `material/spel?flik=brakresan` | **3 → 4** | F |
| Utmaning → Granska med facit | alla | Material → Bråkresan | Material → Spel och resor → Bråkresan | `material?flik=brakresan` | `material/spel?flik=brakresan` | **3 → 4** | F |
| Utmaning → Spela som elev | alla | Material → Bråkresan | Material → Spel och resor → Bråkresan | `material?flik=brakresan` | `material/spel?flik=brakresan` | **3 → 4** | F |
| Kontrollera, Visa hjälp | alla | Material → Bråkresan | Material → Spel och resor → Bråkresan | `material?flik=brakresan` | `material/spel?flik=brakresan` | **4 → 5** | F |
| Variant → Visa, Ny variant | alla | Material → Bråkresan | Material → Spel och resor → Bråkresan | `material?flik=brakresan` | `material/spel?flik=brakresan` | **4 → 5** | F |
| ← Alla utmaningar | alla | Material → Bråkresan | Material → Spel och resor → Bråkresan | `material?flik=brakresan` | `material/spel?flik=brakresan` | **4 → 5** | F |
| Hjälprutans länk till att slå på schack för en klass – leder till Vad eleverna ser → Spel och delar → Schack | alla | Material → Schack | Material → Spel och resor → Schack | `material?flik=schack` | `material/spel?flik=schack` | **3 → 4** | F |
| Hjälprutans länk till partier och topplista – leder till samma rad; statistiken finns i Hur går det? → Schack | alla | Material → Schack | Material → Spel och resor → Schack | `material?flik=schack` | `material/spel?flik=schack` | **3 → 4** | F |
| Nivå: Bonden, Springaren, Tornet, Damen | alla | Material → Schack | Material → Spel och resor → Schack | `material?flik=schack` | `material/spel?flik=schack` | **3 → 4** | F |
| Färg: Vit, Svart, Slumpa | alla | Material → Schack | Material → Spel och resor → Schack | `material?flik=schack` | `material/spel?flik=schack` | **3 → 4** | F |
| Starta partiet | alla | Material → Schack | Material → Spel och resor → Schack | `material?flik=schack` | `material/spel?flik=schack` | **3 → 4** | F |
| Partiet: Ångra, Tips, Ge upp, Varna mig, Flytta ändå, Försök igen – elevens spelvy ändras inte | alla | Material → Schack | Material → Spel och resor → Schack | `material?flik=schack` | `material/spel?flik=schack` | **4 → 5** | F |
| Hjälprutans länk till vilka klasser som har Hitta rätt! – leder till Vad eleverna ser → Spel och delar → Hitta rätt! | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **3 → 4** | F |
| Fliken Färdiga områden: Visa innehåll | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Fliken Färdiga områden: Provspela | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 6** | F |
| Fliken Färdiga områden: Duplicera till Mina områden | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 6** | F |
| Fliken Mina områden (visas först) | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **2 → 3** | F |
| Mina områden: Redigera (raden), Provspela – Duplicera ligger i ⋯ och tar 5 | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **3 → 4** | F |
| Mina områden: Radera → bekräfta – i ⋯, frågan i sidan | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 6** | F |
| Kollegors områden (hopfällt): Visa innehåll, Provspela, Duplicera | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Skapa nytt område | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **3 → 4** | F |
| Redigeraren: Namn, Kort beskrivning | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **3 → 4** | F |
| Redigeraren: Ikon, Karta, Frågetyp | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Redigeraren: Startvy (Anpassad eller Hela kartan), Klasser som ser området, Skoltopplista | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Redigeraren: Lägg till fråga (platser) | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Redigeraren: Lägg till område: sök i listan eller klicka på kartan, klicka igen tar bort | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Redigeraren: Ta bort frågan ✕ | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Fråga: Namn, Frågetext | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **3 → 4** | F |
| Fråga: Avancerat (latitud, longitud) | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Ny fråga från kartan: klicka på kartan, eller sök en plats och välj träffen → Använd denna plats | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **5 → 6** | F |
| Fråga: Välj på kartan eller Flytta på kartan → välj platsen → Använd, Avbryt | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **6 → 7** | F |
| Sök i OpenStreetMap (när Wikidata inte hittar platsen) → välj träffen → Använd denna plats | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **6 → 7** | F |
| Fråga: 🔍 Sök bild online → Sök → välj en bild eller förslaget från Wikidata | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **6 → 7** | F |
| Fråga: ⬆️ Ladda upp egen → fil → "Jag har rätt att använda bilden" → Ladda upp – rutan om rätten måste finnas kvar | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **7 → 8** | F |
| Fråga: Ingen bild | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Fråga: Avbryt i bildrutan | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **5 → 6** | F |
| Redigeraren: Spara | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Redigeraren: Tillbaka, Provspela, Duplicera | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Redigeraren: Radera → bekräfta – frågan i sidan | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **5 → 6** | F |
| Redigeraren: varningen när facit eller kartan ändras → Spara → bekräfta – frågan i sidan | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **5 → 6** | F |
| Redigeraren: frågan om osparade ändringar när man lämnar sidan | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |
| Provspel: ← Tillbaka | admin | Material → Hitta rätt! (och kort på Admin) | Material → Spel och resor → Hitta rätt! | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` | **4 → 5** | F |

### 3.15 Admin → Klasser

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Klassnamn, Antal elever (0–40) → Skapa klass – sedan samma kontoeditor som i Elever | admin | Admin → Skapa klass | Admin → Klasser → Skapa klass | `admin?verktyg=skapa` | `admin/klasser?vy=ny` | **3 → 4** | F |
| Nytt namn → Spara namn | admin | Admin → Döp om klass | Admin → Klasser → ⋯ på klassen → Döp om | `admin?verktyg=dopom` | `admin/klasser` | **3 → 5** | F |
| Ta bort… → Ta bort klassen | admin | Admin → Ta bort klass | Admin → Klasser → ⋯ på klassen → Ta bort | `admin?verktyg=tabort` | `admin/klasser` | **4 → 5** | F |
| Avbryt | admin | Admin → Ta bort klass | Admin → Klasser → ⋯ på klassen → Ta bort | `admin?verktyg=tabort` | `admin/klasser` | **4 → 5** | F |
| Kortet Lärarkonton | admin | Admin → korten | Admin → Lärarkonton | `admin` | `konton` | 2 → 2 | F |
| Kortet Säsong | admin | Admin → korten | Admin → Säsong | `admin` | `admin/sasong` | 2 → 2 | F |
| Kortet Hitta rätt! | admin | Admin → korten | Material → Spel och resor → Hitta rätt! | `admin` | `material/spel?flik=hitta-ratt` | **2 → 3** | F |
| Kortet Mattematchen | admin | Admin → korten | Undervisning → Mattematchen | `admin` | `mattematchen` | 2 → 1 | F |
| Länken Mina klasser → Elever | admin | Admin → korten | Klassen → Elever | `admin` | `klassen/elever` | 2 → 1 | F |

### 3.16 Admin → Lärarkonton

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Listan med roll, klasser och status | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 2 → 2 | F |
| Nytt konto – sidans huvudknapp | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 3 → 3 | F |
| Nytt konto: Visningsnamn, Användarnamn, Lösenord, Skapa ett lösenord åt mig | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 4 → 4 | F |
| Nytt konto: Årskurskonto eller Admin | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 4 → 4 | F |
| Nytt konto: Klasser kontot får arbeta med, Avmarkera alla | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 4 → 4 | F |
| Nytt konto: Välj klasser som börjar på 4 (siffran följer visningsnamnet) | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 4 → 4 | F |
| Nytt konto: Spara, Avbryt | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 4 → 4 | F |
| Hantera | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 3 → 3 | F |
| Hantera: Visningsnamn, klasser, Avmarkera alla → Spara | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 5 → 5 | F |
| Hantera: Välj klasser som börjar på 4 (siffran följer visningsnamnet) | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 4 → 4 | F |
| Hantera: Nytt lösenord, Skapa ett lösenord åt mig → Byt lösenord | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 5 → 5 | F |
| Hantera: Gör till admin / Gör till årskurskonto → bekräfta – frågan i sidan | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 5 → 5 | F |
| Hantera: Stäng av kontot → bekräfta – frågan i sidan | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 5 → 5 | F |
| Hantera: Aktivera kontot | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 4 → 4 | F |
| Hantera: Radera kontot → skriv för att bekräfta – i ⋯, frågan i sidan | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | **5 → 6** | F |
| Hantera: Stäng | admin | Admin → Lärarkonton | Admin → Lärarkonton | `konton` | `konton` | 4 → 4 | F |

### 3.17 Admin → Säsong

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Årstid: Sommar | admin | Admin → Säsong | Admin → Säsong | `admin/sasong` | `admin/sasong` | 3 → 3 | F |
| Årstid: Höst | admin | Admin → Säsong | Admin → Säsong | `admin/sasong` | `admin/sasong` | 3 → 3 | F |
| Årstid: Vinter | admin | Admin → Säsong | Admin → Säsong | `admin/sasong` | `admin/sasong` | 3 → 3 | F |
| Halloween: Av eller På | admin | Admin → Säsong | Admin → Säsong | `admin/sasong` | `admin/sasong` | 3 → 3 | F |
| Halloween: Slutdatum, Inget slutdatum, Förval | admin | Admin → Säsong | Admin → Säsong | `admin/sasong` | `admin/sasong` | 3 → 3 | F |
| Jul: Av eller På | admin | Admin → Säsong | Admin → Säsong | `admin/sasong` | `admin/sasong` | 3 → 3 | F |
| Jul: Slutdatum, Inget slutdatum, Förval | admin | Admin → Säsong | Admin → Säsong | `admin/sasong` | `admin/sasong` | 3 → 3 | F |
| Spara → Ja, ändra för alla | admin | Admin → Säsong | Admin → Säsong | `admin/sasong` | `admin/sasong` | 4 → 4 | F |
| Avbryt | admin | Admin → Säsong | Admin → Säsong | `admin/sasong` | `admin/sasong` | 4 → 4 | F |

### 3.18 Hjälp och guide

| Vad | Vem | Plats i dag | Ny plats | Adress i dag | Ny adress | Klick i dag → efter | Del |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Innehållslistan som hoppar till guiden – rubrikerna är listan, och varje guide öppnas för sig (#997) | alla | Profilmenyn → Hjälp och guide | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 3 → 3 | H |
| Guide: Kom igång med en ny klass – första steget skiljer mellan admin och årskurs | alla | Profilmenyn → Hjälp och guide | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 3 → 3 | H |
| Guide: Välj vad eleverna ser – Områden, Spel och delar och Dölj övningslägen | alla | Profilmenyn → Hjälp och guide | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 3 → 3 | H |
| Guide: Fokusläge – längre tid med +15 min och Uppdatera låset | alla | Profilmenyn → Hjälp och guide | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 3 → 3 | H |
| Guide: Veckoschema | alla | Profilmenyn → Hjälp och guide | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 3 → 3 | H |
| Guide: Skapa ett område med AI – stegen öppnar guiden direkt | alla | Profilmenyn → Hjälp och guide | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 3 → 3 | H |
| Guide: Gör ett prov och rätta det | alla | Profilmenyn → Hjälp och guide | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 3 → 3 | H |
| Guide: Starta Live – steget om Mattematchen bara för admin | alla | Profilmenyn → Hjälp och guide | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 3 → 3 | H |
| Guide: Ändra elevernas nivåer – pekar på Elever och Vad eleverna ser sedan #995 | alla | Profilmenyn → Hjälp och guide | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 3 → 3 | H |
| Knappen i varje steg som leder dit – går direkt till den nya adressen | alla | Profilmenyn → Hjälp och guide | Profilmenyn → Hjälp och guide | `hjalp` | `hjalp` | 3 → 3 | H |

## 4. Hitta-provet

**I dag** och **efter** är klickade i webbläsaren mot emulatorn, på `main` (`9e32f1d3`) och på grenen (`cf8dadb5`), som admin och som
årskurslärare, från Hem med 4A redan vald. Båda ger samma antal som i tabellen. Uppgift 6 är räknad om efter #996. De två rollerna har
samma väg och samma antal klick om inget annat står. Tabellen för en annan klass längre ned är räknad, inte klickad.

| Uppgift | Väg i dag | I dag | Ny väg | Efter |
| --- | --- | --- | --- | --- |
| 1. Lägg upp en läxa | Lägg upp läxa → Text → (skriv titel och text) → Spara läxan | 3 | Ny läxa → Text → (skriv) → Spara läxan | 3 |
| 2. Slå på schack | Mina klasser → Schack · av → Slå på schack | 3 | Vad eleverna ser → Spel och delar → reglaget vid Schack | 3 |
| 3. Byt en elevs lösenord | Mina klasser → Elever → ⋯ → Byt lösenord → Generera enkelt lösenord → Spara | 6 | Elever → ⋯ → Byt lösenord → Generera enkelt lösenord → Spara | 5 |
| 4. Ändra en elevs nivå i Läsresan | Mina klasser → Läsresan → eleven → välj nivå → Spara nivå | 5 | Elever → eleven → välj nivå (sparas direkt) | 3 |
| 5. Lägg in en lektion i schemat | Mina klasser → Fokusläge → + Lägg till lektion → (tid) → Lägg till | 4 | Schema och fokus → + Lägg till lektion → (tid) → Lägg till | 3 |
| 6. Starta Live | Starta Live → 4A → (matchnamn) → Skapa lobby | 3 | Starta Live → (matchnamn) → Skapa lobby | 2 |
| 7. Rätta ett prov | Rätta i Att göra | 1 | Rätta i Att göra | 1 |
| 8. Dela ut en pokal (admin) | Mina klasser → Elever → (titel) → Dela ut pokalen | 3 | Klasscentret → (titel) → Dela ut pokalen | 2 |
| 9. Dölj ett område | Välj områden åt en klass → bocka ur → Spara områden | 3 | Vad eleverna ser → bocka ur → Spara | 3 |
| 10. Se vem som inte övat | Namnen står i Att göra | 0 | Namnen står i Att göra | 0 |
| **Summa admin** | | **31** | | **25** |
| **Summa årskurslärare** (uppgift 8 finns inte) | | **28** | | **23** |

- **Uppgift 1:** en läxa måste ha minst en bilaga. Klass och "Till fredag" är ifyllda från början.
- **Uppgift 3:** skriver man lösenordet själv blir det 5 i dag och 4 efter. Samma dialog nås också från elevens panel.
- **Uppgift 6:** Live spelas med en klass i taget sedan 62775724, och Klassmatchen med två klasser är avstängd. Klassen i menyn är
  förvald efter. Släpps flera klasser på igen är det ett klick till per klass, före och efter. Att starta matchen är sedan ett klick
  till på projektorn.
- **Uppgift 7:** klicken inne i rättningen är oförändrade.
- **I skissen M2** öppnas Vad eleverna ser på Spel och delar. Där tar uppgift 2 två klick men uppgift 9 fyra. Därför finns val 1.

**En annan klass än den valda.** Vägen går i dag genom klasskortet på Hem. Efter väljer man klass i menyn (1) eller klickar på
kortet (1).

| Uppgift för en annan klass | I dag | Efter |
| --- | --- | --- |
| Slå på schack | 3 | 3 (kortet → Schack i rullgardinen → Slå på, val 4) |
| Byt lösenord | 6 | 6 |
| Ändra nivå i Läsresan | 5 | 4 |
| Lägg in en lektion | 4 | 4 |
| Dölj ett område | 4 | 4 |
| Dela ut en pokal | 3 | 3 |
| Lägg mynt från klasskassan | 4 | **5** |

## 5. Det som tar fler klick än i dag

Uträknat ur tabellerna i §3. Kolumnen "när gruppen är öppen" gäller från andra gången, när menyn minns att gruppen är öppen.

| Vad | Vem | Klick i dag → efter, första gången | Efter, när gruppen är öppen | Varför |
| --- | --- | --- | --- | --- |
| Vänstermenyn → Material → Plugga-områden: Snabbval: Skapa nytt område (leder till Plugga-områden) | alla | 1 → 2 | 1 | Menygruppen är stängd första gången |
| Hem → klassernas rader: Dölj den här | admin | 1 → 2 | 2 | Valet ligger i ⋯ på raden |
| Hem → klassernas rader: Visa igen (på en dold klass) | admin | 2 → 3 | 3 | Valet ligger i ⋯ på raden |
| Vad eleverna ser → Spel och delar → Läsresan: Hela klassens nivå → Ändra nivå för klassen… → bekräfta | alla | 5 → 6 | 6 | Inställningen ligger under spelets rad i stället för i resultatet |
| Vad eleverna ser → Spel och delar → Ekvationsresan: Hela klassens nivå → Ändra nivå för klassen… → bekräfta | alla | 5 → 6 | 6 | Inställningen ligger under spelets rad i stället för i resultatet |
| Vad eleverna ser → Spel och delar → Schack: Uppdateras av sig själv: partier, topplista och partiet man tittar på syns direkt | alla | 2 → 3 | 3 | Inställningen ligger under spelets rad i stället för i resultatet |
| Vad eleverna ser → Spel och delar → Schack: Pågående partier | alla | 2 → 3 | 3 | Inställningen ligger under spelets rad i stället för i resultatet |
| Vad eleverna ser → Spel och delar → Schack: Parti → Titta | alla | 3 → 4 | 4 | Inställningen ligger under spelets rad i stället för i resultatet |
| Vad eleverna ser → Spel och delar → Schack: Titta → ← Alla partier | alla | 4 → 5 | 5 | Inställningen ligger under spelets rad i stället för i resultatet |
| Vad eleverna ser → Spel och delar → Schack: Parti → Avsluta, Avsluta partiet → bekräfta | alla | 4 → 5 | 5 | Inställningen ligger under spelets rad i stället för i resultatet |
| Vad eleverna ser → Spel och delar → Schack: Topplistan: Dölj för eleverna / Visa för eleverna | alla | 3 → 4 | 4 | Inställningen ligger under spelets rad i stället för i resultatet |
| Vad eleverna ser → Spel och delar → Schack: Topplistan: Nollställ topplistan → bekräfta | alla | 4 → 5 | 5 | Inställningen ligger under spelets rad i stället för i resultatet |
| Vad eleverna ser → Spel och delar: Visa alla → Spara moduler | alla | 3 → 4 | 4 | Ligger i sidans andra flik |
| Vad eleverna ser → Spel och delar: Prov och Mattematchen: går inte att stänga av här, förklaras i raden | alla | 1 → 2 | 2 | Ligger i sidans andra flik |
| Vad eleverna ser → Spel och delar → Matchdagen: Klassens inställningar för Matchdagen (samma fält som för en elev) | alla | 2 → 3 | 3 | Inställningen ligger under spelets rad i stället för i resultatet |
| Vad eleverna ser → Spel och delar → Byar (hopfällt): alla 4 rader | admin | 2–3 → 4–5 | 4–5 | Ligger hopfällt under Spel och delar |
| Undervisning → Läxor: Kopiera till annan klass, Arkivera / Återställ | alla | 2 → 3 | 3 | Valet ligger i ⋯ på raden |
| Undervisning → Läxor: Radera → bekräfta | alla | 3 → 4 | 4 | Valet ligger i ⋯ på raden |
| Undervisning → Prov → fliken Mina prov: Förhandsvisa som elev, Skriv ut, Kopiera | alla | 2 → 3 | 3 | Valet ligger i ⋯ på raden |
| Undervisning → Prov → fliken Mina prov: Radera → bekräfta | alla | 3 → 4 | 4 | Valet ligger i ⋯ på raden |
| Undervisning → Prov → fliken Mina prov → Kollegors prov: förhandsvisa, kopiera | alla | 3 → 4 | 4 | Valet ligger i ⋯ på raden |
| Undervisning → Prov → fliken Provtillfällen: Omprov → välj elever → Öppna nu / Spara och öppna senare | alla | 5 → 6 | 6 | Valet ligger i ⋯ på raden |
| Undervisning → Prov → fliken Provtillfällen: Radera → bekräfta | alla | 4 → 5 | 5 | Valet ligger i ⋯ på raden |
| Undervisning → Prov → fliken Provtillfällen → Avslutade (hopfällt): Översikt, Rätta, Resultat | alla | 3 → 4 | 4 | Det gamla är hopfällt |
| Undervisning → Prov → fliken Provtillfällen → Avslutade (hopfällt): Öppna igen, Omprov, Radera | alla | 4–5 → 6–7 | 6–7 | Det gamla är hopfällt, och valet ligger i ⋯ |
| Undervisning → Fråga klassen: Kopiera → klass → Kopiera | alla | 5 → 6 | 6 | Valet ligger i ⋯ på raden |
| Undervisning → Fråga klassen: Radera → bekräfta | alla | 4 → 5 | 5 | Valet ligger i ⋯ på raden |
| Undervisning → Live → Historik (hopfällt): alla 8 rader | alla | 2–3 → 3–4 | 3–4 | Det gamla är hopfällt |
| Material → Plugga-områden: 18 rader | alla | 2–4 → 3–5 | 2–4 | Menygruppen är stängd första gången |
| Material → Plugga-områden → området: Redigera, Lägg till innehåll, Skapa ämnestexter (och 8 rader i dem) | alla | 2–4 → 4–6 | 3–5 | Menygruppen är stängd första gången, och valet ligger i ⋯ |
| Material → Plugga-områden → området: Ta bort → bekräfta | alla | 3 → 5 | 4 | Menygruppen är stängd första gången, och valet ligger i ⋯ |
| Material → Plugga-områden → Skapa nytt område (guiden): alla 13 rader | alla | 2–5 → 3–6 | 2–5 | Menygruppen är stängd första gången |
| Material → Spel och resor → Läsresan: Förklaringen med nivåtabellen | alla | 2 → 3 | 2 | Menygruppen är stängd första gången |
| Material → Spel och resor → Läsresan: Hjälprutans länk till nivåerna | alla | 3 → 4 | 3 | Menygruppen är stängd första gången |
| Material → Spel och resor → Ekvationsresan: alla 4 rader | alla | 3 → 4 | 3 | Menygruppen är stängd första gången |
| Material → Spel och resor → Bråkresan: alla 6 rader | alla | 3–4 → 4–5 | 3–4 | Menygruppen är stängd första gången |
| Material → Spel och resor → Schack: alla 6 rader | alla | 3–4 → 4–5 | 3–4 | Menygruppen är stängd första gången |
| Material → Spel och resor → Hitta rätt!: 27 rader | admin | 2–7 → 3–8 | 2–7 | Menygruppen är stängd första gången |
| Material → Spel och resor → Hitta rätt! → Färdiga områden: Provspela, Duplicera | admin | 4 → 6 | 5 | Menygruppen är stängd första gången, och knapparna ligger i området som fälls ut |
| Material → Spel och resor → Hitta rätt! → Mina områden: Radera → bekräfta | admin | 4 → 6 | 5 | Menygruppen är stängd första gången, och valet ligger i ⋯ |
| Admin → Klasser → Skapa klass: Klassnamn, Antal elever (0–40) → Skapa klass | admin | 3 → 4 | 3 | Menygruppen är stängd första gången |
| Admin → Klasser → ⋯ på klassen → Döp om: Nytt namn → Spara namn | admin | 3 → 5 | 4 | Menygruppen är stängd första gången, och valet ligger i ⋯ |
| Admin → Klasser → ⋯ på klassen → Ta bort: Ta bort… → Ta bort klassen | admin | 4 → 5 | 4 | Menygruppen är stängd första gången |
| Admin → Klasser → ⋯ på klassen → Ta bort: Avbryt | admin | 4 → 5 | 4 | Menygruppen är stängd första gången |
| Material → Spel och resor → Hitta rätt!: Kortet Hitta rätt! | admin | 2 → 3 | 2 | Menygruppen är stängd första gången |
| Admin → Lärarkonton → kontot: Radera kontot → bekräfta | admin | 5 → 6 | 5 | Menygruppen är stängd första gången, och valet ligger i ⋯ |

För en **annan klass** än den valda tillkommer klasskassan: 4 → 5 klick (§4).

## 6. Elevkonton: så skapas nya elever

Flödet ska fungera oförändrat efter D och F. Varje konto skapas av funktionen `adminCreateStudent`. Stegen är genomklickade i
förhandsvisningen med en tillfällig låtsasfunktion. Texterna från servern är lästa i koden. Bara admin når flödet.

**Två vägar in**
- **Ny klass:** Admin → Skapa klass → Klassnamn och Antal elever (0–40) → Skapa klass. Med 0 elever skapas en tom klass och
  sidan Elever öppnas med `✓ Klassen "4C" skapades. Lägg till elever nedan.` Med fler öppnas kontoeditorn.
- **En klass som finns:** Mina klasser → Elever → Lägg till elev → Antal (5 är ifyllt) → Förbered konton.
  Under *Lägg till befintliga elever* (hopfällt) väljer man elever som redan har konto → Lägg till valda.

**Stegen**

| Steg | Vad läraren gör | Vad läraren ser |
| --- | --- | --- |
| 1 | Anger antal | 0 eller tomt: "Ange ett antal (minst 1)." |
| 2 | Går igenom raderna: namn, användarnamn, lösenord. *Generera alla* eller ett nytt förslag per rad | Förslag är ifyllda. Inget är skapat än. *Avbryt* stänger |
| 3 | Klickar *Skapa N konton* | "Kontrollerar uppgifter…". Knapparna Skapa och Avbryt är låsta |
| 4 | Väntar | "Skapar konton… 1/5". Kontona skapas ett i taget och kopplas sedan till klassen |
| 5 | Kopierar eller skriver ut | Panelen med namn, användarnamn och lösenord: *Kopiera alla*, *Skriv ut inloggningskort*, *Stäng* |

**Alla lägen**

| Läge | Vad läraren ser | Vad som har hänt |
| --- | --- | --- |
| En elev | Knappen heter "Skapa 1 konto". Annars samma steg | Kontot finns i klassen |
| Flera elever, allt gick bra | `✓ 5 elevkonton skapades i "4A". Skriv ut eller kopiera lösenorden nu.` och panelen med lösenord | Alla finns i klassen |
| Fel i en rad | "Åtgärda de markerade raderna först." Raden visar `Användarnamnet "4a01" är redan taget – välj ett annat.`, "Användarnamn: 3–40 tecken, endast a–z, 0–9, . _ -" eller "Lösenordet måste vara minst 6 tecken." Samma användarnamn på två rader markeras också | Inget är skapat |
| **En del gick, sedan fel** (2 av 5) | Editorn stängs. De två som skapades står i tabellen och i panelen med lösenord. **Felet syns inte** | Två konton finns och är kopplade. Resten är inte skapade |
| Inget gick | "Ett fel uppstod: Kunde inte skapa elevkontot. Försök igen." Skapa och Avbryt förblir låsta, så man stänger med *Stäng* | Inget är skapat |
| Kontona skapades men inte kopplingen | "Kontona skapades men klasskopplingen misslyckades: …" | Eleverna finns och kan läggas till som befintliga |

**Övriga felmeddelanden**
- Utloggad: "Du är utloggad – logga in som lärare igen."
- Inget svar inom 30 sekunder: "Kunde inte nå inloggningstjänsten (Cloud Functions). Ladda om sidan och kontrollera elevlistan innan du försöker igen."
- Osäkert läge: "Det är oklart om elevkontot skapades. Ladda om sidan och kontrollera elevlistan."
- Namnet blev upptaget: "Kunde inte skapa elevkontot, och användarnamnet … är nu upptaget" (eller "kan nu vara upptaget").
- Från servern: "Användarnamnet … är redan taget.", "Elevens namn ska vara 1–100 tecken.", "Ogiltig avatar.",
  "Lösenordet godtogs inte (minst 6 tecken).", "Det här kan bara admin göra.", "Något gick fel på servern – försök igen."

**Till D, två saker som är så redan i dag:** när en del konton skapas och resten misslyckas syns inget felmeddelande, bara de som
gick. Listan Anpassningar per elev säger "Klassen har inga elever än" tills sidan laddas om. Ingen av dem rättas här.

Bilder: [förbered](lararsida-fore/elevkonton-1-forbered.webp) · [fel i rader](lararsida-fore/elevkonton-2-radfel.webp) ·
[en del gick](lararsida-fore/elevkonton-3-delvis.webp) · [klart](lararsida-fore/elevkonton-4-klart.webp).

## 7. Havshoppet

| Vad | I dag | Efter |
| --- | --- | --- |
| Lärarens "Dölj" för en klass | Vad eleverna ser → 3. Avancerat → bocka ur Havshoppet vid området → Spara | Vad eleverna ser → Områden → Dölj övningslägen, samma ruta |
| Lärarens "Dölj" för alla klasser | Områdets guide, steg 4 Synlighet | Samma steg i guiden |
| "Bästa i området" | Hur går det? → Ämnen eller Per område → eleven: 🌊 med stjärnor och "bästa X p" | Samma ställe |

Äventyren Skattjakten, Spökjakten och Gruvan har samma två ställen att dölja på.

## 8. Adresser

Alla gamla adresser fungerar genom `TEACHER_REDIRECTS`, med ett test per rad i `test/larare-adresser.test.js`. Parametrar som inte nämns följer med oförändrade.

**Adresser som gäller i dag och får en ny**

| I dag | Ska leda till |
| --- | --- |
| `mina-klasser` | `klassen/hur` |
| `mina-klasser?flik=hur` med `&del=…` | `klassen/hur` med samma `del` |
| `mina-klasser?flik=ser` | `klassen/ser?del=omraden` |
| `mina-klasser?flik=fokus` | `klassen/schema` |
| `mina-klasser?flik=elever` | `klassen/elever` |
| `material`, `material?flik=plugga` | `material/plugga` |
| `material?flik=lasresan`, `ekvationsresan`, `brakresan`, `schack` eller `hitta-ratt` | `material/spel` med samma `flik` och övriga parametrar |
| `admin` | `admin/klasser` |
| `admin?verktyg=skapa` | `admin/klasser?vy=ny` |
| `admin?verktyg=dopom`, `admin?verktyg=tabort` | `admin/klasser` med samma `verktyg` |

**Adresser som redan är gamla**

| Gammal | Leder i dag till | Ska leda till |
| --- | --- | --- |
| `#/larare` | `hem` | `hem` |
| `oversikt` | `hem` | `hem` |
| `klasser` | `mina-klasser?flik=ser` | `klassen/ser` |
| `statistik` | `mina-klasser?flik=hur` | `klassen/hur` |
| `klass` | `mina-klasser?flik=hur` | `klassen/hur` |
| `elever` | `mina-klasser?flik=elever` | `klassen/elever` |
| `admin/klasser?klass=` | `mina-klasser?flik=elever&klass=` | `klassen/elever?klass=` |
| `admin/klasser` utan klass | `admin` | är nu den riktiga sidan |
| `innehall` | `material?flik=plugga` | `material/plugga` |
| `prompter` | `material?flik=plugga` | `material/plugga` |
| `brakresan` | `material?flik=brakresan` | `material/spel?flik=brakresan` |
| `hitta-ratt` | `material?flik=hitta-ratt` | `material/spel?flik=hitta-ratt` |

**Adresser som inte ändras:** `hem`, `laxor`, `laxor?vy=ny`, `prov`, `prov?vy=ny`, `prov/tillfallen`, `prov/tillfalle`, `prov/ratta`, `live`,
`fraga`, `fraga?vy=ny`, `fraga/resultat`, `fraga/projektor`, `mattematchen`, `konton`, `admin/sasong` och `hjalp`.
**`laxor/visa?id=` får aldrig ändras.** Den är utlovad till classroom (`UTVECKLINGSUPPDRAG_LAXOR.md` §0.1).

**Parametrar**

| Parameter | Används på | Efter |
| --- | --- | --- |
| `?klass=` (id eller namn, `4B`) | Mina klasser, Läxor, Ny läxa, `admin/klasser` | Väljer klass i menyn, på alla sidor |
| `?flik=` | Mina klasser: `hur`, `ser`, `fokus`, `elever`. Material: `plugga`, `lasresan`, `ekvationsresan`, `brakresan`, `hitta-ratt`, `schack` | Se tabellen ovan. Okänt värde → första sidan i gruppen |
| `?del=` | Hur går det?: `amnen`, `omraden`, `lasresan`, `ekvationsresan`, `prov`, `brakresan`, `mattematchen`, `live`, `schack`, `matchdagen` | Samma värden. Nytt: `omraden`, `spel` på Vad eleverna ser och `pokaler`, `kassa`, `rummet` på Klasscentret |
| `?sektion=` | Länkar från före #804 | `statistik` → `klassen/hur` · `schack` → `klassen/hur?del=schack` · `omraden` → `klassen/ser?del=omraden` · `lagen` → `klassen/ser?del=omraden&oppen=lagen` · `synlighet` → `klassen/ser?del=spel` · `fokus` → `klassen/schema` · `inloggning`, `elever`, `anpassningar` → `klassen/elever` · `klasscenter` → `klassen/klasscentret` |
| `?prov=` | Hitta rätt!, provspel, med `&fran=` | Följer med till `material/spel?flik=hitta-ratt` |
| `?id=` | Prov, läxa, `laxor/visa`, Live, Fråga klassen, Mattematchen, Hitta rätt! | Samma |
| `?t=` | `prov/tillfalle`, `prov/ratta`, med `&lage=`, `&f=`, `&e=`, `&rattaAlla=1` | Samma |
| `?vy=` | `ny` (prov, läxa, fråga), `spela` (Bråkresan), `dator` (Schack), `fardiga`, `mina`, `ny` (Hitta rätt!) | Samma. Nytt: `live?vy=ny`, `admin/klasser?vy=ny` |
| `?kopia=`, `?mall=`, `?u=`, `?seed=`, `?ny=1`, `?skarm=elev`, `?historik=` | Formulär, Bråkresan, Schack, Live | Samma |
| `?verktyg=` | Admin | Se tabellen ovan |
| `?oppen=`, `?elev=` | Finns inte i dag | Nya: utfälld del, och elevens panel |

**Två saker som C tog hand om**
- `admin/klasser` var en gammal adress som skickade vidare. Den är nu en riktig sida men leder fortfarande till Elever när
  `?klass=` finns med.
- Koden länkade själv till gamla adresser: `innehall` på 17 ställen och `klasser` på 13. De, hjälptexterna och guiderna pekar nu på de nya.

**Från classroom.** `eliasrens/classroom` är läst med `gh` (main 52a6c55, alla 54 grenar och hela historiken). **Där finns ingen länk
in till lärarsidan.** Det som hör ihop med Pluggporten är:

| Fil | Rad | Vad |
| --- | --- | --- |
| `js/pluggporten-config.js`, `js/data/pluggporten.js` | – | Läser klasser och frågestunder ur databasen, ingen adress |
| `js/vendor/pluggporten-fraga/` | – | Kopia av Fråga klassens moduler |
| `js/modes/fraga/elevvy.js` | 42 | Texten "Svara i Pluggporten → Fråga klassen" |
| `js/modes/fraga/larare.js` | 239 | Texten "Eleverna svarar i Pluggporten under Fråga klassen" |
| `js/modes/fraga/formular.js` | 17 | Texten "Du kan se vem som svarat i Pluggporten" |

Namnet *Fråga klassen* ska därför vara kvar.

## 9. Läsningar på Hem

Räknade i förhandsvisningen vid ett första besök, på `main` (`9e32f1d3`) och på `466fcdb3`. Det är samma läsningar i båda, en för en.
De stämmer med [`LARARSIDAN_HEM_LASNINGAR.md`](LARARSIDAN_HEM_LASNINGAR.md).

| Roll | Läsningar, före och efter | Vilka |
| --- | --- | --- |
| Admin, 10 klasser | **15** | klasserna, kontot, 10 klassöversikter, öppna prov, prov att rätta, pågående Live |
| Årskurslärare, 2 klasser | **9** första gången | klasserna, kontot, 2 klassöversikter, öppna prov, prov att rätta, pågående Live och två för Kom igång |

Dokumentet anger 6 *nya* läsningar för årskurslärare. De tre andra är klasserna, kontot och Live, som fanns redan före #807.
Hem läser inte mer än så efter ombygget.

## 10. Bilder före ombygget

Alla ligger i [`lararsida-fore/`](lararsida-fore/), 1 280 px breda, med påhittade elever och konton.

| Del | Filer |
| --- | --- |
| Hem och inloggning | `admin-hem`, `arskurs-hem`, `logga-in-larare` |
| Hur går det? | `admin-hur-amnen`, `-elevdetalj`, `-omraden`, `-lasresan`, `-ekvationsresan`, `-brakresan`, `-prov`, `-schack`, `-schack-partier`, `-mattematchen`, `-live`, `-matchdagen`, `arskurs-hur` |
| Vad eleverna ser, Fokusläge | `admin-ser`, `arskurs-ser`, `admin-fokus`, `arskurs-fokus-profilmeny` |
| Elever | `admin-elever`, `-meny`, `-byt-losenord`, `-matchdagen`, `-kort`, `arskurs-elever`, `elevkonton-1` till `-4` |
| Material | `admin-material-plugga`, `-nytt-omrade`, `-lasresan`, `-ekvationsresan`, `-brakresan`, `-hitta-ratt`, `-schack`, `admin-hitta-ratt-redigera`, `arskurs-material` |
| Prov | `admin-prov`, `-redigera`, `-tillfallen`, `-tillfalle`, `-ratta`, `prov-forhandsvisa-som-elev` |
| Läxor, Live, Fråga klassen, Mattematchen | `admin-laxor`, `-laxor-ny`, `-live`, `-fraga`, `-fraga-ny`, `-fraga-resultat`, `-mattematchen`, `-mattematchen-tavling`, `arskurs-live` |
| Admin och hjälp | `admin-admin-skapa`, `-admin-dopom`, `-admin-tabort`, `-konton`, `-sasong`, `-hjalp` |
| Projektorvyerna | `projektor-live`, `projektor-laxa`, `projektor-fraga` |
| Före #996, mörkt och ljust (samma sådd som förhandsvisningen) | `996-projektor-laxa`, `996-projektor-fraga`, `996-projektor-live` och `996-forhandsvisa-som-elev`, alla med `-mork` och `-ljus`. Bilderna är tagna före ombygget. De tre utan rörelse är lika punkt för punkt i mörkt och ljust, eftersom läget inte påverkar vyerna |
| Elevsidan, öva | `elev-plugga`, `-omrade`, `-spela-quiz`, `-lasresan`, `-ekvationsresan`, `-brakresan`, `-hitta-ratt`, `-schack`, `-matchdagen`, `-prov` |
| Elevsidan, övrigt | `elev-logga-in`, `-hem`, `-by`, `-rum`, `-gard`, `-laggard`, `-skolan`, `-shoppen`, `-profil`, `-laxor`, `-live`, `-fraga` |

## 11. Inte mätt eller fotograferat

- Hitta-provet och läsningarna på Hem är mätta före och efter (§4 och §9). Klicken för varje enskild rad i §3 är räknade ur koden, och
  har inte mätts om en och en.
- `adminCreateStudent` är körd i emulatorn, även med ett upptaget användarnamn, men inte i det riktiga projektet. Övriga felsvar är lästa
  i koden. Den skarpa databasen är inte använd.
- Bilder saknas av Lives historik med en spelad match och av elevens Mattematchen, eftersom båda kräver data som
  förhandsvisningen inte har. Elevens Läxor, Live och Fråga klassen är fotograferade när inget pågår.
- Elevens Hem, by och gård rör sig. Bilderna räcker för att jämföra med ögat, men inte bildpunkt för bildpunkt.
  Den som ska visa det behöver frysa rörelserna och ta nya före-bilder på 8fa91e5f.

## 12. Vad som är provat (#999)

Numren är radnummer i den här filen. Raderna i §3 som **sparar, raderar, betalar ut, skapar konton eller styr vad eleverna ser** är
347 av 662. 339 av dem är körda i appen, och 8 är inte det. **Skrivande betyder här att raden ändrar databasen eller fillagringen.** Rader som
bara sparar ett val i webbläsaren räknas inte dit, se längst ned.

- **Körd** betyder att raden är använd i webbläsaren, i förhandsvisningen med påhittade data eller mot emulatorn, och att ändringen
  kontrollerades i databasen när raden skriver något.
- **240** är körda på `466fcdb3` eller på slutkoden `9ba6d3e5`, som skiljer sig från den bara i en kommentar. Raderna 590, 949 och 950 är körda på
  slutkoden.
- **99** är körda på `06d5dc55` och inte igen. Det som ändrats i deras filer sedan dess är att en sida som laddas sent inte ritas, och att
  Escape och fokus på Elever är rättade. Båda är provade för sig.
- Mot emulatorn, med de riktiga reglerna och functions: 590, 949, 950, 496, 499–501, 503–509, 511–518, 709–714, 717–719.

| Del | Skrivande rader, körda på `466fcdb3` eller slutkoden | Skrivande rader, körda på `06d5dc55` | Inte körda |
| --- | --- | --- | --- |
| 3.2 Hem | – | 305 | – |
| 3.3 Klassen → Hur går det? | 352, 360, 390, 391, 399, 411–413, 417, 419 | 348, 349, 358, 385, 387, 397, 403, 407 | – |
| 3.4 Klassen → Vad eleverna ser | 430–443 | 426, 427, 444–452, 454–458 | – |
| 3.5 Klassen → Schema och fokus | 470 | 466–469, 471, 472, 474, 476–480, 482–484, 486 | – |
| 3.6 Klassen → Elever | 496, 502, 504–509, 515–518, 520–524, 528–543 | – | – |
| 3.7 Klassen → Klasscentret | – | 550–552, 554, 556, 561, 562, 564–566 | – |
| 3.8 Undervisning → Läxor | 582–584, 586–603 | 580, 585, 604, 608 | – |
| 3.9 Undervisning → Prov | 627, 638–658, 662–672, 691, 692, 695–697, 704, 709, 710, 712–715, 717–722, 725–727 | 624, 625, 631, 634, 637, 659, 661, 673, 675, 676, 678–680, 684, 685, 690, 693, 698, 703, 705 | – |
| 3.10 Undervisning → Live | 758–768, 772–776, 778–780, 784, 790–793 | 745, 747, 748, 753, 754, 781, 783, 785, 789 | 757, 769–771, 777, 794 |
| 3.11 Undervisning → Fråga klassen | 804, 813–822, 829 | 803, 805, 807, 809, 810, 812, 823 | – |
| 3.12 Undervisning → Mattematchen | 840 | 839, 841, 844–846, 850, 851, 856 | – |
| 3.13 Material → Plugga-områden | 864, 870, 871, 873–880, 884, 888–891, 893–903 | – | – |
| 3.14 Material → Spel och resor | 931, 934, 936–946, 949–955 | – | 947, 948 |
| 3.15 Admin → Klasser | 963–965 | – | – |
| 3.16 Admin → Lärarkonton | 979–983, 985–991 | – | – |
| 3.17 Admin → Säsong | 998–1005 | – | – |

**Inte körda, 8 rader**

| Rad | Vad | Varför |
| --- | --- | --- |
| 757, 769, 770, 771 | Klassmatchen i formuläret Ny match | Formuläret erbjuder inte Klassmatchen sedan 62775724, varken före eller efter. Nämnare och trollkarlar i lobbyn är körda (784) |
| 777 | Meteorstormens läge och attacker | Går bara att välja med två klasser, och Live spelas med en i taget. Med en klass sparas "en klass" och attacker av. Läst, inte kört: inställningarna, reglerna och functions är oförändrade mot `main` |
| 794 | Vissla i Kurragömma | Behöver elever i 3D-kartan |
| 947, 948 | Sök plats och bild på nätet i Hitta rätt! | Anropar tjänster på nätet |

**Övriga 315 rader** visar, sorterar, öppnar, skriver ut eller leder vidare. Tretton av dem sparar ett val i webbläsaren, inte i databasen: 283,
288, 302, 319–321, 330, 576, 699, 700, 708, 786 och 787.
- **Körda i webbläsaren, 37:** 288, 453, 497–501, 503, 510–514, 519, 526, 527, 711, 716, 723, 724, 872, 881–883, 885–887, 892, 904, 932, 933, 935, 956, 966, 978, 984, 1006.
- **Bara kod eller node, 278:** 275–287, 289–291, 297–304, 306–321, 327–347, 350, 351, 353–357, 359, 361–384, 386, 388, 389, 392–396, 398, 400–402, 404–406, 408–410, 414–416, 418, 425, 428, 429, 464, 465, 473, 475, 481, 485, 492–495, 525, 549, 553, 555, 557–560, 563, 572–579, 581, 605–607, 609–611, 617–623, 626, 628–630, 632, 633, 635, 636, 660, 674, 677, 681–683, 686–689, 694, 699–702, 706–708, 728–738, 744, 746, 749–752, 755, 756, 782, 786–788, 795, 801, 802, 806, 808, 811, 824–828, 830, 831, 837, 838, 842, 843, 847–849, 852–855, 862, 863, 865–869, 910–930, 957, 967–971, 977, 992, 1012–1021. Sidorna de ligger på är öppnade i webbläsaren, men raderna är inte
  avbockade en och en. Testet `test/larare-sok-inventering.test.js` läser alla rader och kontrollerar att sökningen hittar dem som går att söka.

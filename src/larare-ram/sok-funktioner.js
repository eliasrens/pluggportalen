// ============================================================================
// Pluggporten – lärarsidans sökning: allt som går att hitta (#998)
// ----------------------------------------------------------------------------
// Ren data, utan DOM och utan läsningar. EN rad per sak som läraren kan vilja göra.
//
// SÅ LÄGGER MAN TILL EN RAD
//   1. Leta upp sidan: sida("<nyckeln i TEACHER_TABS>", "<ord för hela sidan>", [ rader ]).
//      Sidans namn, ikon och adress kommer ur TEACHER_TABS, och en sida som bara admin
//      har gör alla sina rader till adminrader.
//   2. Skriv raden: f(namn, till, ord, roll)
//        namn – det läraren vill göra, kort, som i en meny: "Byt lösenord"
//        till – det som står efter ? i adressen: "del=spel&oppen=schack". "" = hela sidan.
//               Klassen läggs till av sig själv på sidorna under Klassen och på Läxor.
//        ord  – andra ord för samma sak, med komma mellan. Ta med det lärare säger och det
//               som står på knapparna. Små stavfel och ändelser behövs inte.
//        roll – ADMIN eller ARSKURS när bara den rollen ska hitta raden. Annars inget.
//   3. Det viktigaste först: vid lika bra träff vinner raden som står tidigast i filen.
//   4. Kör test/larare-sok.test.js och test/larare-sok-inventering.test.js. De kontrollerar
//      att adressen finns, att sidan läser det som står efter ? och att rollen stämmer.
//
// Exempel: reglaget för Rumstid under Vad eleverna ser är en rad i sida("ser"):
//      f("Rumstid", "del=spel&oppen=rumstid", "tid i rummet, möblera, hur länge får de vara i rummet"),
//
// En sak som gäller en viss elev, ett visst prov eller en viss match leder till sidan där man
// väljer den. Elever och klasser står inte här, de kommer från klasslistan (sok-elever.js).
// ============================================================================

const ADMIN = "admin", ARSKURS = "arskurs";
const f = (namn, till, ord = "", roll = null) => ({ namn, till, ord, roll });
const sida = (key, ord, rader) => ({ key, ord, rader });

export const FUNKTIONER = [
  sida("elever", "elev, elevlista, klasslista, mina elever, namn, användarnamn, konton, sök elev", [
    f("Byt lösenord för en elev", "", "byta lösenord, nytt lösenord, sätt nytt, okänt lösenord, glömt lösenord, generera enkelt lösenord, kan inte logga in, ändra användarnamn"),
    f("Visa en elevs lösenord", "", "se lösenord, användarnamn, vad är lösenordet, inloggning, inloggningsuppgifter"),
    f("Skriv ut inloggningskort", "", "logga in, inloggning, inloggningskort, skriva ut lösenord, lappar, välj elever, markera alla, avmarkera alla, kopiera alla"),
    f("Ändra en elevs nivå i Läsresan", "", "nivå, ny nivå, spara nivå, elevens nivå, nuvarande nivå, läsnivå, lättare texter, svårare texter"),
    f("Ändra en elevs nivå i Ekvationsresan", "", "ny nivå, spara nivå, elevens nivå, nuvarande nivå, lättare ekvationer, svårare ekvationer"),
    f("Rekommendera utmaningar i Bråkresan till en elev", "", "elevens rekommendationer, aktiva rekommendationer, kommentar, ta bort rekommendation, välj utmaningar"),
    f("Matchdagen för en elev", "", "anpassningar, anpassa för en elev, lugnt läge, paus, klocka, svarssätt, flerval, skriv själv, följ klassens inställningar, välj områden själv, visa lästext till frågorna, gångertabeller, samma som plugga"),
    f("Matchdagen för flera elever", "", "slå på för valda, slå av för valda, välj alla, kryssa för elever, hela klassen, elever utan egna inställningar"),
    f("Återställ lagnamn i Matchdagen", "", "byta lagnamn, olämpligt lagnamn, lagets namn"),
    f("Ge mynt till en elev", "", "mynt, pluggmynt, pengar, belöna, visa mynt, hur många mynt, +10, +50, eget antal", ADMIN),
    f("Ge hela klassen mynt", "", "mynt till alla, pluggmynt, belöna klassen, ge mynt", ADMIN),
    f("Lägg till en elev", "", "ny elev, skapa elevkonto, nya konton, förbered konton, befintliga elever, flytta elev till klassen, byta klass för en elev, kontoeditorn, generera alla, skapa konton", ADMIN),
    f("Ändra en elevs namn och avatar", "", "byta namn, stava om namnet, elevens figur, elevens meny", ADMIN),
    f("Ta bort en elev ur klassen", "", "ta ur klassen, elev har slutat, flyttat", ADMIN),
    f("Ta bort ett elevkonto", "", "radera konto, ta bort konto, radera elev", ADMIN),
  ]),
  sida("schema", "lektioner, lektionstid", [
    f("Fokusläge", "", "lås klassen, låsa, låsläge, stäng av fokusläge, uppdatera låset, bara en sak, mål, till klockan, 15 minuter, 30 minuter, 45 minuter, 60 minuter, dölj allt annat, störa inte, koncentrera"),
    f("Lås upp klassen", "", "lås upp nu, avsluta fokusläge, ta bort låset"),
    f("Vad eleven får göra efter inlämnat prov", "", "klar med provet, efter provet, färdig tidigt"),
    f("Veckoschema", "", "schema, aktivera veckoschemat, lektioner, vad gäller just nu, öppna och stänga av sig själv, timplan"),
    f("Lägg till en lektion", "oppen=ny", "ny lektion, lektion i schemat, ämne på lektionen, från och till, dagar, måndag till fredag"),
    f("Ändra eller ta bort en lektion", "", "ändra lektion, ta bort lektion, flytta lektion, lektion utan ämne, välj ämne"),
    f("Vilket ämne spelen hör till", "oppen=amnen", "ämne per del, vilket ämne hör läsresan till, läsresan på svenskan, mattematchen på matten, rullgardiner"),
  ]),
  sida("ser", "synlighet, elevernas meny, vad syns, menyn", [
    f("Dölj eller visa något för eleverna", "del=spel", "dölja, dölj, gömma, ta bort ur menyn, stänga av, slå på, moduler, spel och delar, visa alla"),
    f("Välj områden för klassen", "del=omraden", "tilldela områden, områden, arbetsområden, vad ska klassen jobba med, plugga, spara områden, rensa, visa allt"),
    f("Dölj spellägen i ett område", "del=omraden&oppen=lagen", "lägen per område, spara lägen, vilka lägen syns, läsförståelse, para ihop, quiz, tidsjakten, kunskapsjakt, fånga sanningar, memory, räkna, ämnesläsning, visa alla lägen"),
    f("Havshoppet", "del=omraden&oppen=lagen", "dölj havshoppet, visa havshoppet, isflak, hoppa på vattnet"),
    f("Äventyren: Skattjakten, Spökjakten och Gruvan", "del=omraden&oppen=lagen", "äventyr, dölj gruvan, dölj skattjakten, dölj spökjakten"),
    f("Plugga på eller av", "del=spel&oppen=plugga", "dölj plugga, visa plugga"),
    f("Läsresan för klassen", "del=spel&oppen=lasresan", "läsresan på eller av, startnivå, spara startnivå, hela klassens nivå, ändra nivå för klassen, dölj läsresan"),
    f("Shoppen på eller av", "del=spel&oppen=shop", "affären, köpa, handla, dölj shoppen, kläder"),
    f("Hitta rätt! på eller av", "del=spel&oppen=hittaratt", "kartor, karta, geografi, slå på hitta rätt"),
    f("Ekvationsresan för klassen", "del=spel&oppen=ekvationsresan", "ekvationsresan på eller av, hela klassens nivå, ändra nivå för klassen, slå på ekvationsresan, ekvationer"),
    f("Bråkresan för klassen", "del=spel&oppen=brakresan", "bråkresan på eller av, dölj bråkresan"),
    f("Rekommendera utmaningar i Bråkresan", "del=spel&oppen=brakresan", "rekommendation, rekommendationer, tilldela bråk, aktiva rekommendationer, välj utmaningar, kommentar, avsluta rekommendation"),
    f("Schack för klassen", "del=spel&oppen=schack", "schack på eller av, slå på schack, stäng av schack, tillåt schack"),
    f("Schackpartier och topplista", "del=spel&oppen=schack", "pågående partier, titta på parti, avsluta parti, alla partier, topplistan, dölj topplistan, nollställ topplistan"),
    f("Matchdagen för klassen", "del=spel&oppen=matchdagen", "fotboll, matchdagen på eller av, frågor i matchdagen, klassens inställningar"),
    f("Rumstid", "del=spel&oppen=rumstid", "tid i rummet, möblera, hur länge får de vara i rummet"),
    f("Byar som klassen ser", "del=spel&oppen=byar", "byar, grannbyar, andra klassers byar, besöka, dölj för alla andra klasser, spara byar, visa för alla", ADMIN),
  ]),
  sida("hur", "statistik, resultat, framsteg, översikt, följa upp, behöver hjälp, sticker ut, hur ligger klassen till, vilka har övat", [
    f("Resultat per ämne", "del=amnen", "stjärnor, ämnen, vad betyder stjärnorna, elevens områden, behöver hjälp här, svaga områden, ej påbörjade, bästa i området, nyckeltal, spellägen, äventyr"),
    f("Resultat per område", "del=omraden", "arbetsområde, rätt procent, senast aktiv, genomförda, frågekategorier, svåra frågor, per kategori, per spelläge"),
    f("Provresultat för klassen", "del=prov", "resultat på prov, snitt, klassens provtillfällen, elev över tid, kurvan, provbetyg"),
    f("Resultat i Läsresan", "del=lasresan", "lästa texter, ämnesläsning, läsförståelse, per frågetyp, senaste texterna, läsning, läsnivåer"),
    f("Resultat i Ekvationsresan", "del=ekvationsresan", "problemlösning, färdighetsindikatorer, vad eleven kan, nivå över tid, räknegång, senaste uppgifterna"),
    f("Resultat i Bråkresan", "del=brakresan", "bråk, momentöversikt, moment, matris, ämnesgrupp, behöver mer träning, går bra, litet underlag, inte tränat, omgångar, progression över tid, förslag, utmaningar"),
    f("Resultat i Mattematchen", "del=mattematchen", "multiplikationstabell, gångertabellen, tabellen per elev, period, totalt per klass, totalt i multiplikation, rätt och fel, felprocent, hela skolan"),
    f("Resultat från Live", "del=live", "gamla matcher, tidigare matcher, livehistorik, klassens matcher, svåraste frågorna, alla live-matcher"),
    f("Schackstatistik", "del=schack", "resultat i schack, partier mot datorn, hämta partier, vem har spelat schack"),
    f("Resultat i Matchdagen", "del=matchdagen", "speltid, division, säsong, rekord, cuper, vänskapsmatcher, klubbar, matcher per vecka"),
  ]),
  sida("klasscentret", "klassrummet, klassens rum, klassens hus", [
    f("Dela ut en pokal", "del=pokaler", "pokal, pokaler, guldpokal, stjärna, hjärta, medalj, pris, belöning till klassen, klassens pokaler, ta bort pokal, läsresans milstolpar, titel och text"),
    f("Klasskassan", "del=kassa", "kassan, saldo, klassens pengar, klassens mynt, historik, vad har hänt i kassan"),
    f("Insamlingen", "del=kassa", "samla in, donera, vem har donerat, mätare, föremål, belopp, lägg från klasskassan"),
    f("Välj klasskassörer", "del=kassa", "kassör, kassörer, ansvarig för kassan"),
    f("Vem som får inreda klassrummet", "del=rummet", "inreda, möblera, alla får inreda, tillåtelse, elever som får inreda"),
    f("Återställ klassrummet", "del=rummet", "rummets historik, ångra möblering, någon har förstört rummet"),
  ]),
  sida("laxor", "läxa, hemuppgift, hemläxa, vecka", [
    f("Ny läxa", "vy=ny", "lägg upp läxa, skapa läxa, ge läxa, bilaga, pdf, bild, länk, text, klar till, till fredag, synlig senare, släpp en fil, pluggmynt för träningen, ämne, beskrivning, titel, klasser, spara läxan"),
    f("Läsläxa", "vy=ny&mall=laslaxa", "mallen läsläxa, läsa hemma, ny läsläxa"),
    f("Glosor i en läxa", "vy=ny", "glosläxa, gloslista, engelska ord, klistra in en lista, lägg till ord, språk, hämta från en tidigare läxa"),
    f("Gångertabell i läxa", "vy=ny", "multiplikationsläxa, tabeller, även division, mål"),
    f("Öva i Plugga som läxa", "vy=ny", "läxa i plugga, område, spelläge"),
    f("Vem som har gjort läxan", "", "klara, elevlistan, n av m klara, gjort läxan, inte gjort läxan, uppdatera"),
    f("Visa en läxa på tavlan", "", "läxa på projektorn, helskärm, öppna bilaga, visa på tavlan"),
    f("Ändra, kopiera eller radera en läxa", "", "redigera läxa, kopiera läxa till annan klass, ta bort läxa"),
    f("Arkiverade och äldre läxor", "", "gamla läxor, arkivera läxa, återställ läxa, visa arkiverade"),
  ]),
  sida("prov", "mina prov, test, förhör", [
    f("Nytt prov", "vy=ny", "skapa prov, göra ett prov, provfrågor, namn och beskrivning, ämne, årskurs, avsnitt, textblock, spara provet"),
    f("Skapa provfrågor med AI", "vy=ny", "ai, prompt, kopiera prompten, klistra in, chatgpt, önskemål, poängsätt, material"),
    f("Hämta provfrågor från ett område", "vy=ny", "hämta från område, frågor från plugga, välj alla, lägg till i provet"),
    f("Frågor och facit i ett prov", "vy=ny", "lägg till fråga, frågetyp, facit, poäng, alternativ, poängkriterier, kopiera fråga, flytta fråga, ta bort fråga, par, hur visas svaren, stora bokstäver"),
    f("Regler för ett prov", "vy=ny", "tidsgräns, stavningskontroll, stavfel, färggränser, gul och grön, nivåer, eg g mg, visa poängen, visa facit, visa poängkriterierna i resultatet, pluggmynt, kortsvar rättas"),
    f("Ändra, kopiera eller radera ett prov", "", "redigera prov, ta bort prov, kopiera prov"),
    f("Skriv ut ett prov", "", "provet på papper, skriva ut"),
    f("Förhandsvisa ett prov som elev", "", "hur ser provet ut, prova provet, testa provet"),
    f("Kollegors prov", "", "andras prov, delade prov, låna prov"),
  ]),
  sida("provtillfallen", "pågående prov, provtillfälle, översikt, vilka skriver, vem har lämnat in", [
    f("Rätta prov", "", "rätta, rättning, att rätta, bedöma, poäng, kommentar, betyg, bedömning, delvis, helhetskommentar, automatiska förslag, bedömningsstöd, dölj namn, per fråga, per elev, svårast först, lägg till svaret i facit, tangenter"),
    f("Kör ett prov i klass", "", "starta prov, öppna prov, öppna nu, spara och öppna senare, köra prov, lås klassen till provet, efter inlämning, tidsgräns"),
    f("Extra tid på ett prov", "", "mer tid, anpassningar, extra tid för enskilda elever, extra tid per elev"),
    f("Helskärmsläge på prov", "", "fusk, helskärm, undantag för enskilda elever, låst skärm, lockdown"),
    f("Släpp in en pausad elev", "", "pausade elever, elev utelåst, lämnat helskärmen, släpp in, ljud, blinkande flikrubrik, fem minuter till"),
    f("Stäng ett prov", "", "avsluta prov, stoppa provet, samla in provet, stäng provet"),
    f("Lämna tillbaka ett prov", "", "ge tillbaka prov, lämna ut resultat, visa resultat för eleverna, ångra tillbakalämning"),
    f("Skriv ut eller exportera provresultat", "", "exportera csv, excel, skriv ut resultat, fördelning av poängen, jämför med mina andra klasser, per avsnitt"),
    f("Avslutade prov", "oppen=avslutade", "gamla prov, tidigare prov, öppna prov igen, öppna igen, resultat på prov, avslutat tillfälle, radera provtillfälle"),
    f("Omprov", "oppen=avslutade", "göra om provet, elev var sjuk, sjuk på provet, missade provet, välj elever"),
  ]),
  sida("live", "pågående match, lobby, projektorvy, aktiva matcher", [
    f("Starta en Live-match", "vy=ny", "ny match, starta live, tävling i klassrummet, klass mot klass, skapa lobby, matchlängd, matchnamn, svarssätt, plugga-frågor, gångertabellen, klasser, tidslinjefrågor, visa namn i händelseflödet"),
    f("Klassmatchen", "vy=ny", "raketrace, dragkamp, trollkarlsduellen, trollkarl per klass, nämnare per klass"),
    f("Snilleblixten", "vy=ny", "frågesport, kahoot, quiz i helklass, antal frågor, tid per fråga, slumpa frågeordningen"),
    f("Guldrushen", "vy=ny", "guld, stöld och byte"),
    f("Datakuppen", "vy=ny", "hackning, hacka"),
    f("Meteorstormen", "vy=ny", "meteorer, attacker, samarbete"),
    f("Kurragömma", "vy=ny", "gömma sig, gömtid, startsökare, tystnadsregeln, experiment", ADMIN),
    f("Mynt och pris i Live", "vy=ny", "mynt-pris till vinnarklassen, pris till 1:a plats, pluggmynt per rätt svar, tak per elev, vinst, pokal till vinnarklassen", ADMIN),
    f("Pris och pokal i Live", "vy=ny", "mynt, pris till 1:a plats, pluggmynt per rätt svar, tak per elev, vinst, vinnarklassen får en pokal", ARSKURS),
    f("Styr en pågående match", "", "öppna projektorvy, starta match, nämnare under matchen, byt trollkarlar, avbryt matchen, avsluta spelet, avsluta frågan, nästa fråga, ljud, musik, fullskärm, elevskärm, vissla, radera match, statistik"),
    f("Avslutade Live-matcher", "", "historik, vinnare, resultat per klass, elevresultat, topplista, handlingar, andel rätt per fråga, alla frågor eller uppgifter"),
  ]),
  sida("fraga", "rösta, tyck till, elevernas svar", [
    f("Ny fråga till klassen", "vy=ny", "ställa en fråga, skapa enkät, omröstning, anonymt, titel, frågetyp, exempel, etiketter, alternativ, välja flera, lägg till fråga, live på projektorn, tyst, visa resultatet för eleverna när jag stänger, öppna nu, spara till senare"),
    f("Mallar för frågor", "", "färdiga frågor, exempel på frågor, tre mallar"),
    f("Svaren på en pågående fråga", "", "visa resultat, dölj resultatet, projektor, öppna fråga, stäng fråga, redigera fråga, exportera svar, fullskärm"),
    f("Tidigare frågor", "oppen=tidigare", "stängda frågor, gamla frågor, öppna igen, kopiera fråga till en klass, radera fråga"),
  ]),
  sida("mattematchen", "tävling i matte, multiplikationstävling, pågående, kommande", [
    f("Skapa en Mattematch", "vy=ny", "ny mattematch, ny tävling, tävlingsnamn, deltagande klasser, startdatum, slutdatum, starttid"),
    f("Styr en Mattematch", "", "starta nu, stoppa, fortsätt, avsluta tävlingen, ändra tävlingen, nollställ tävlingen"),
    f("Topplistan i Mattematchen", "", "följ tävlingen, klasskampen, vinnare, vinnande klass, topp 25, statistik, elevresultat, per multiplikationstabell, totalt per klass, hela skolan, hela tävlingen per tabell"),
  ]),
  sida("plugga", "områden, material, innehåll, ämnen, allt material, mitt material, sortera", [
    f("Skapa nytt område", "vy=ny", "nytt område, eget område, göra ett område med ai, ai-prompt, kopiera ai-prompt, klistra in, ladda upp fil, räknegenerator, bildstöd, talstorlek, räknesätt, innehållstyper, antal händelser, symbol, synliga lägen, steg, lägg in innehåll"),
    f("Ändra ett område", "", "redigera område, duplicera område, ta bort område, granska innehållet, använd område, visa årskurs"),
    f("Ändra frågorna i ett område", "", "redigera en fråga, rätta fel i en fråga, lägg till fråga, par, händelse, lästext till en fråga, tidslinjens spann, granska, ta bort fråga"),
    f("Lägg till innehåll i ett område", "", "mer innehåll, fler frågor, nya händelser, ladda upp json, eget önskemål, kontrollera"),
    f("Skapa ämnestexter", "", "ämnestexter, ämnesläsning, faktatexter, texter per nivå, texter med ai, eget material, typ av text, förhandsgranska"),
    f("Nytt ämne", "", "skapa ämne, lägg till ämne, ikon", ADMIN),
  ]),
  sida("spel", "prova själv, testa spelen, testläge, provspela", [
    f("Så fungerar Läsresan", "flik=lasresan", "läsresans nivåer, nivåtabellen, världar, förklaringen"),
    f("Prova Ekvationsresan", "flik=ekvationsresan", "testa ekvationsresan, spela som elev, välj nivå, visa lösningen, hjälp mig, börja om"),
    f("Prova Bråkresan", "flik=brakresan", "facit till bråkresan, granska med facit, utmaningar, spela som elev, variant, alla utmaningar, kontrollera"),
    f("Spela schack mot datorn", "flik=schack", "prova schack, bonden, springaren, tornet, damen, vit eller svart, starta partiet, ge upp, tips"),
    f("Mina kartområden i Hitta rätt!", "flik=hitta-ratt&vy=mina", "kartor, redigera kartområde, provspela, duplicera, kollegors områden, radera kartområde, redigeraren, bild till en plats, sök bild, ladda upp egen bild, startvy, skoltopplista, flytta på kartan, openstreetmap", ADMIN),
    f("Färdiga områden i Hitta rätt!", "flik=hitta-ratt&vy=fardiga", "färdiga kartor, visa innehåll, världsdelar, europa", ADMIN),
    f("Gör en egen karta i Hitta rätt!", "flik=hitta-ratt&vy=ny", "skapa nytt område, nytt kartområde, ny karta, lägg till platser, namngeografi, klasser som ser området", ADMIN),
  ]),
  sida("klasser", "alla klasser, administrera klasser", [
    f("Skapa klass", "vy=ny", "ny klass, lägg till klass, antal elever, klassnamn"),
    f("Döp om en klass", "verktyg=dopom", "byta namn på klassen, nytt namn, spara namn, klassnamn"),
    f("Ta bort en klass", "verktyg=tabort", "radera klass, ta bort klassen"),
  ]),
  sida("konton", "lärare, kollegor, personal, behörighet, roll", [
    f("Nytt lärarkonto", "vy=ny", "lägg till lärare, skapa lärarkonto, bjud in kollega, årskurskonto, vikarie, visningsnamn, klasser kontot får arbeta med"),
    f("Byt lösenord för en lärare", "", "lärares lösenord, nytt lösenord för lärarkonto, skapa ett lösenord åt mig"),
    f("Ändra ett lärarkonto", "", "hantera konto, klasser för läraren, gör till admin, gör till årskurskonto, stäng av kontot, aktivera kontot, radera kontot"),
  ]),
  sida("sasong", "tillägg, tema, pynt", [
    f("Byt årstid", "", "sommar, höst, vinter, vår, snö, årstid"),
    f("Halloween och jul", "", "halloween, jul, julpynt, slutdatum, spöken, advent"),
  ]),
  sida("hem", "startsidan, början, att göra, snabbval, klasskort, övat den här veckan", [
    f("Dölj eller visa en klass på Hem", "", "dölj klasskort, visa igen, dölj den här, ta bort klass från hem", ADMIN),
    f("Kom igång", "", "checklista, ny lärare, börja använda, första stegen", ARSKURS),
  ]),
  sida("hjalp", "hjälp, guide, manual, hur gör man, instruktion, frågor och svar, support", [
    f("Guide: Kom igång med en ny klass", "guide=ny-klass", "komma igång, ny lärare, ny klass"),
    f("Guide: Välj vad eleverna ser", "guide=vad-eleverna-ser", "hur väljer man vad eleverna ser"),
    f("Guide: Fokusläge", "guide=fokuslage", "hur fungerar fokusläge"),
    f("Guide: Veckoschema", "guide=veckoschema", "hur fungerar veckoschemat"),
    f("Guide: Skapa ett område med AI", "guide=omrade-ai", "hur skapar man ett område"),
    f("Guide: Gör ett prov och rätta det", "guide=prov", "hur gör man ett prov"),
    f("Guide: Starta Live", "guide=live", "hur startar man live"),
    f("Guide: Ändra elevernas nivåer", "guide=nivaer", "hur ändrar man nivå"),
  ]),
];

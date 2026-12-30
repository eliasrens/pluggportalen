# Kläderna på figuren (#981), före och efter

- `jamforelse.webp`: utsnitt ur spelen, före överst och efter nederst. Kurragömma (amulett, sedan utan amulett),
  Havshoppet, Gruvan (pärlhalsband), Matchdagen och profilen.
- `alla-stallen-*.webp`: varje plagg i butiken, profilen och spelens färdiga bilder, fram och bak.
- `enhorning-kanin-*.webp`: hornet och öronen på samma ställen.
- Övriga `*-fore.webp` och `*-efter.webp`: hela fönstret i spelen, profilen och butiken.

**Kläderna som försvann.** `parlhalsband` och `amulett` hade `stroke` två gånger på samma element. Linjefärgen är den som
webbläsaren visade förut: `#A8BAD1` och `#8A6242`. Samma fel fanns i pepparkaksfatet och på två ställen i Ekvationsresan (korgen
och äpplet). `test/konst-attribut-981.test.js` vaktar all konst.

**De fyra avskurna teckningarna.** `jul-av-ren`, `jul-oronmuffar`, `riddarhjalm` och `vintermossa` har `utanfor: true` och
klipps inte vid sin `viewBox`. Måtten är orörda, så de sitter på samma plats och är lika stora.

**Enhörningens horn och kaninens öron** var avskurna på samma sätt. `unicorn` och `rabbit` har också `utanfor: true`, fram och bak.

**Kurragömma och Matchdagen** ritade figuren utan luft, så alla höga hattar kapades. Nu har bilden samma luft som i Havshoppet,
och skylten är lika mycket större. Figuren har lika många bildpunkter, samma storlek och samma plats.

**Jul och Halloween i Kurragömma och Matchdagen.** Säsongernas figurer och kläder laddas för sig, och spelen ritade figuren innan
de hade kommit. Nu väntar inget spel på filen: saknas figuren syns den ljusa platshållaren tills den finns, och saknas bara ett plagg
ritas figuren genast utan det och en gång till när det kommit. Går filen fel, eller svarar den aldrig, fortsätter spelet så.
Se `src/tre/sen-konst.js`, `test/sen-konst-981.test.js` och `test/sen-konst-fel-981.test.js`.

## Titta själv

Starta `PORT=4981 node server.mjs`. `?avatar=` väljer figuren och `?plagg=` plaggen, med komma emellan, till exempel
`?avatar=cat&plagg=amulett,vintermossa,cape,svard`:

| Vad | Sida |
| --- | --- |
| Allt på en gång | `/preview/preview-plagg-topp.html` |
| Havshoppet | `/preview/preview-havshoppet.html` (`&2d=1` för 2D) |
| Gruvan | `/preview/preview-gruvan-3d.html` |
| Kurragömma | `/preview/preview-kurragomma-scen.html` (`&2d=1`, `&lage=projektor`) |
| Matchdagen | `/preview/preview-matchdagen.html?ny=1`, tryck Avspark (`&2d=1`) |
| Profilen, butiken | `/preview/preview-jul-910-app.html`, sedan `#/elev/profil` eller `#/elev/shop` |

# Regeltesterna i #1045, fil för fil

Körda den 1 januari 2027 på `5f3a3c5a`. Reglerna, functions och testfilerna för reglerna är oförändrade sedan dess. Sammanfattningen står i [QA-rapporten](../QA-RAPPORT-rum-3d.md#5-testerna).

| Grupp | Filer | Pass | Fail |
| --- | --- | --- | --- |
| Reglerna i Firestore | 129 | 1414 | 0 |
| Räknare i Prov | 3 | 11 | 0 |
| Reglerna för filer | 1 | 14 | 0 |
| Reglerna i Realtime Database | 2 | 24 | 0 |

## Reglerna i Firestore

| Fil | Pass | Fail |
| --- | --- | --- |
| `test/firestore-prov-raknare-emulator.test.js` | 7 | 0 |
| `test/firestore-prov-raknare-paus-emulator.test.js` | 4 | 0 |
| `test/firestore-rules-amneslasning-texter.test.js` | 6 | 0 |
| `test/firestore-rules-amneslasning.test.js` | 6 | 0 |
| `test/firestore-rules-avatarer.test.js` | 7 | 0 |
| `test/firestore-rules-brakresan.test.js` | 18 | 0 |
| `test/firestore-rules-class-docs.test.js` | 14 | 0 |
| `test/firestore-rules-class-enabled-modules.test.js` | 6 | 0 |
| `test/firestore-rules-class-lock.test.js` | 14 | 0 |
| `test/firestore-rules-class-modules.test.js` | 8 | 0 |
| `test/firestore-rules-class-villages.test.js` | 8 | 0 |
| `test/firestore-rules-dekormat-925-tester.test.js` | 9 | 0 |
| `test/firestore-rules-dekormat-925.test.js` | 8 | 0 |
| `test/firestore-rules-egen-klass.test.js` | 16 | 0 |
| `test/firestore-rules-ekvationsresan.test.js` | 22 | 0 |
| `test/firestore-rules-fragestunder-karna-951.test.js` | 6 | 0 |
| `test/firestore-rules-fragestunder-tester.test.js` | 10 | 0 |
| `test/firestore-rules-fragestunder.test.js` | 25 | 0 |
| `test/firestore-rules-hitta-ratt-bilder.test.js` | 9 | 0 |
| `test/firestore-rules-hitta-ratt-egna.test.js` | 7 | 0 |
| `test/firestore-rules-hitta-ratt-pokal.test.js` | 6 | 0 |
| `test/firestore-rules-hitta-ratt.test.js` | 10 | 0 |
| `test/firestore-rules-klass-schema-tester-900.test.js` | 11 | 0 |
| `test/firestore-rules-klass-schema.test.js` | 10 | 0 |
| `test/firestore-rules-klasscenter-fund-sakerhet.test.js` | 14 | 0 |
| `test/firestore-rules-klasscenter-fund.test.js` | 17 | 0 |
| `test/firestore-rules-klasscenter-gast.test.js` | 12 | 0 |
| `test/firestore-rules-klasscenter-kassa.test.js` | 30 | 0 |
| `test/firestore-rules-klasscenter-layout-pokal.test.js` | 7 | 0 |
| `test/firestore-rules-klasscenter-layout.test.js` | 28 | 0 |
| `test/firestore-rules-klasscenter-pokal-528.test.js` | 20 | 0 |
| `test/firestore-rules-klasscenter-pokal.test.js` | 22 | 0 |
| `test/firestore-rules-klasscenter-sakerhet.test.js` | 13 | 0 |
| `test/firestore-rules-klasscenter.test.js` | 20 | 0 |
| `test/firestore-rules-konton.test.js` | 11 | 0 |
| `test/firestore-rules-lasresan-niva.test.js` | 12 | 0 |
| `test/firestore-rules-lasresan.test.js` | 6 | 0 |
| `test/firestore-rules-laxor-elev-939.test.js` | 7 | 0 |
| `test/firestore-rules-laxor-mynt-944-tester.test.js` | 10 | 0 |
| `test/firestore-rules-laxor-mynt-944.test.js` | 10 | 0 |
| `test/firestore-rules-laxor-oversikt-941.test.js` | 4 | 0 |
| `test/firestore-rules-laxor.test.js` | 19 | 0 |
| `test/firestore-rules-live-543.test.js` | 10 | 0 |
| `test/firestore-rules-live-answerkind.test.js` | 12 | 0 |
| `test/firestore-rules-live-core.test.js` | 7 | 0 |
| `test/firestore-rules-live-datakuppen.test.js` | 22 | 0 |
| `test/firestore-rules-live-format.test.js` | 7 | 0 |
| `test/firestore-rules-live-guldrush-tidslinje.test.js` | 4 | 0 |
| `test/firestore-rules-live-guldrush.test.js` | 15 | 0 |
| `test/firestore-rules-live-kurragomma-840.test.js` | 3 | 0 |
| `test/firestore-rules-live-kurragomma-842.test.js` | 3 | 0 |
| `test/firestore-rules-live-kurragomma-tester-838.test.js` | 4 | 0 |
| `test/firestore-rules-live-kurragomma.test.js` | 15 | 0 |
| `test/firestore-rules-live-meteorstorm-fusk.test.js` | 16 | 0 |
| `test/firestore-rules-live-meteorstorm.test.js` | 18 | 0 |
| `test/firestore-rules-live-rewards.test.js` | 9 | 0 |
| `test/firestore-rules-live-snilleblixt-tidslinje.test.js` | 10 | 0 |
| `test/firestore-rules-live-snilleblixt.test.js` | 19 | 0 |
| `test/firestore-rules-live-trollkarl.test.js` | 8 | 0 |
| `test/firestore-rules-matchdagen-cup-tester-872.test.js` | 7 | 0 |
| `test/firestore-rules-matchdagen-cup.test.js` | 8 | 0 |
| `test/firestore-rules-matchdagen-folj-899.test.js` | 5 | 0 |
| `test/firestore-rules-matchdagen-inst.test.js` | 13 | 0 |
| `test/firestore-rules-matchdagen-klass-tester-876.test.js` | 3 | 0 |
| `test/firestore-rules-matchdagen-klass.test.js` | 6 | 0 |
| `test/firestore-rules-matchdagen-kval-tester-870.test.js` | 7 | 0 |
| `test/firestore-rules-matchdagen-kval.test.js` | 9 | 0 |
| `test/firestore-rules-matchdagen-lastext-905.test.js` | 5 | 0 |
| `test/firestore-rules-matchdagen-mastarcup-tester-873.test.js` | 15 | 0 |
| `test/firestore-rules-matchdagen-mastarcup.test.js` | 13 | 0 |
| `test/firestore-rules-matchdagen-mm-879.test.js` | 6 | 0 |
| `test/firestore-rules-matchdagen-namne-919.test.js` | 8 | 0 |
| `test/firestore-rules-matchdagen-pris-890-tester.test.js` | 3 | 0 |
| `test/firestore-rules-matchdagen-pris-890.test.js` | 3 | 0 |
| `test/firestore-rules-matchdagen-tester-869.test.js` | 11 | 0 |
| `test/firestore-rules-matchdagen-topplista.test.js` | 2 | 0 |
| `test/firestore-rules-matchdagen-traning-883.test.js` | 8 | 0 |
| `test/firestore-rules-matchdagen-trupp-tester-871.test.js` | 17 | 0 |
| `test/firestore-rules-matchdagen-trupp.test.js` | 27 | 0 |
| `test/firestore-rules-matchdagen-vanskap-tester-874.test.js` | 8 | 0 |
| `test/firestore-rules-matchdagen-vanskap.test.js` | 10 | 0 |
| `test/firestore-rules-matchdagen.test.js` | 12 | 0 |
| `test/firestore-rules-mattematchen-elev.test.js` | 6 | 0 |
| `test/firestore-rules-mattematchen-larare.test.js` | 8 | 0 |
| `test/firestore-rules-mattematchen-live-847-tester.test.js` | 16 | 0 |
| `test/firestore-rules-mattematchen-live-847.test.js` | 12 | 0 |
| `test/firestore-rules-mattematchen-live.test.js` | 20 | 0 |
| `test/firestore-rules-mattematchen-mynt-tester-846.test.js` | 11 | 0 |
| `test/firestore-rules-mattematchen-mynt.test.js` | 11 | 0 |
| `test/firestore-rules-mynt-dag-tester-853.test.js` | 14 | 0 |
| `test/firestore-rules-mynt-dag.test.js` | 25 | 0 |
| `test/firestore-rules-prov-764-kantfall.test.js` | 14 | 0 |
| `test/firestore-rules-prov-765-kantfall.test.js` | 7 | 0 |
| `test/firestore-rules-prov-anpassningar.test.js` | 12 | 0 |
| `test/firestore-rules-prov-helskarm-tester.test.js` | 6 | 0 |
| `test/firestore-rules-prov-helskarm.test.js` | 20 | 0 |
| `test/firestore-rules-prov-installningar.test.js` | 9 | 0 |
| `test/firestore-rules-prov-kriterier-765.test.js` | 3 | 0 |
| `test/firestore-rules-prov-mynt-omprov.test.js` | 9 | 0 |
| `test/firestore-rules-prov-mynt.test.js` | 14 | 0 |
| `test/firestore-rules-prov-poang-avsnitt.test.js` | 8 | 0 |
| `test/firestore-rules-prov-raknare.test.js` | 7 | 0 |
| `test/firestore-rules-prov-ratta-alla.test.js` | 7 | 0 |
| `test/firestore-rules-prov-rattning.test.js` | 6 | 0 |
| `test/firestore-rules-prov-statistik.test.js` | 5 | 0 |
| `test/firestore-rules-prov-tillfalle.test.js` | 6 | 0 |
| `test/firestore-rules-prov.test.js` | 31 | 0 |
| `test/firestore-rules-roller-klasser-elever.test.js` | 12 | 0 |
| `test/firestore-rules-roller-live-ekonomi.test.js` | 21 | 0 |
| `test/firestore-rules-roller-overgang.test.js` | 13 | 0 |
| `test/firestore-rules-roller-ovrigt.test.js` | 9 | 0 |
| `test/firestore-rules-roller-statistik-material.test.js` | 13 | 0 |
| `test/firestore-rules-rolltabell.test.js` | 10 | 0 |
| `test/firestore-rules-rum3d-besok-tester1020.test.js` | 8 | 0 |
| `test/firestore-rules-rum3d-besok.test.js` | 7 | 0 |
| `test/firestore-rules-rum3d.test.js` | 4 | 0 |
| `test/firestore-rules-rumstid.test.js` | 9 | 0 |
| `test/firestore-rules-schack-grans-792.test.js` | 13 | 0 |
| `test/firestore-rules-schack-larare.test.js` | 3 | 0 |
| `test/firestore-rules-schack-lektioner.test.js` | 7 | 0 |
| `test/firestore-rules-schack-mynt.test.js` | 7 | 0 |
| `test/firestore-rules-schack-pussel.test.js` | 7 | 0 |
| `test/firestore-rules-schack-uttryck-792.test.js` | 7 | 0 |
| `test/firestore-rules-schack.test.js` | 11 | 0 |
| `test/firestore-rules-season.test.js` | 18 | 0 |
| `test/firestore-rules-student-credentials.test.js` | 6 | 0 |
| `test/firestore-rules-teacher-accounts.test.js` | 7 | 0 |
| `test/firestore-rules-tidsjakt.test.js` | 4 | 0 |
| `test/firestore-rules.test.js` | 34 | 0 |

## Räknare i Prov

| Fil | Pass | Fail |
| --- | --- | --- |
| `test/firestore-prov-raknare-elev-tester807.test.js` | 3 | 0 |
| `test/firestore-prov-raknare-kollega-tester807.test.js` | 2 | 0 |
| `test/firestore-prov-raknare-paus-tester812.test.js` | 6 | 0 |

## Reglerna för filer

| Fil | Pass | Fail |
| --- | --- | --- |
| `test/storage-rules-laxor.test.js` | 14 | 0 |

## Reglerna i Realtime Database

| Fil | Pass | Fail |
| --- | --- | --- |
| `test/rtdb-rules-kurragomma-tester-838.test.js` | 13 | 0 |
| `test/rtdb-rules-kurragomma.test.js` | 11 | 0 |

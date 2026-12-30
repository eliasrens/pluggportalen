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
textur (256 px) är större än figuren på skärmen (ungefär 170 px), så den är oförändrad, och golvet i Gruvan också.
Siffrorna i svaren är vanlig HTML och var skarpa redan förut.

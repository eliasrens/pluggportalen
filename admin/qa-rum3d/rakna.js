// Bildrutorna från en inspelning blir siffror (#1013). Körs i sidan av sida.js, och i node av testet. Ingen DOM.
//   __rakna([{ t, bilder: [[ritanrop på skärmen, i skuggan]], arbete }])   en rad per bildruta i webbläsaren
// Bara bildrutor där rummet verkligen ritade räknas: webbläsaren har 60 i sekunden också när rummet står stilla.
// Ett rum som slutar rita får alltså 0, både i medel och i sämsta sekund.
globalThis.__rakna = (alla) => {
  if (alla.length < 2) return { sek: 0, medel: 0, samst: 0, langst: 0, over40: 0, webblasaren: 0, anrop: 0, totalt: 0, kod: 0, kodMax: 0 }; // inget hann ritas: en brist i alla moment som rör sig
  const fran = alla[0].t, slut = alla.at(-1).t, ms = slut - fran, storst = (tal) => tal.reduce((a, b) => Math.max(a, b), 0);
  const ritade = alla.slice(1).filter((r) => r.bilder.length).map((r) => r.t), bilderna = alla.flatMap((r) => r.bilder);
  // Sämsta sekund: börjar precis efter en ritad bild (eller när inspelningen börjar), och har minst antal ritade bilder.
  let samst = Infinity, j = 0;
  [fran, ...ritade].forEach((t, i) => {
    if (t + 1000 > slut + 1) return;
    while (j < ritade.length && ritade[j] <= t + 1000.5) j++;
    samst = Math.min(samst, j - i);
  });
  const luckor = [...ritade, slut].map((t, i) => t - (i ? ritade[i - 1] : fran));
  return {
    sek: ms / 1000, medel: (ritade.length * 1000) / ms, samst: samst === Infinity ? null : samst, langst: storst(luckor),
    over40: luckor.filter((l) => l > 40).length, webblasaren: ((alla.length - 1) * 1000) / ms,
    anrop: storst(bilderna.map((b) => b[0])), totalt: storst(bilderna.map((b) => b[0] + b[1])),
    kod: alla.reduce((summa, r) => summa + r.arbete, 0) / alla.length, kodMax: storst(alla.map((r) => r.arbete)),
  };
};

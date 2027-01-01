// Bildkartan (#1033): många figurer bredvid varandra på en duk, sist på sidan. Till docs/figurer-3d/ och för att granska.
//
//   await window.bildkarta({ figurer, kolumner, spalter, bredd })
//     kolumner  [{ namn, grader, dag, rorelse, t, klader, enkel, upp, zoom, mitt, huvudet, sits }]   dag = dagens bild i stället för 3D
//               upp = grader uppifrån, zoom och mitt = kamerans, som SCEN i sida.js. huvudet = kameran riktas mot huvudet, sits = pall eller stol
//     spalter   antal figurer bredvid varandra, bredd = en bilds bredd i bildpunkter
//     tom       så mycket av rutans topp som skärs bort. 0 när figurerna hoppar, så att öron och horn får plats
//     utsnitt   [x, y, bredd, höjd] av rutans 140 × 176 mått, till närbilder. Går före tom
//   Svaret är { bredd, hojd, ritanrop }: kartans storlek och flest ritanrop för en figur.
//     figurer   id:n, eller { figur, namn, klader … }: då kan varje ruta ha egna kläder

const FRAM_BAK = [
  { namn: "I dag", grader: 0, dag: true }, { namn: "I 3D", grader: 0 }, { namn: "Snett", grader: 35 },
  { namn: "Sidan", grader: 90 }, { namn: "Bak i 3D", grader: 180 }, { namn: "Bak i dag", grader: 180, dag: true },
];

export async function byggKarta(bild, { figurer, namnPaFigur, kolumner = FRAM_BAK, spalter = 2, bredd = 150, tom = 22, utsnitt = [0, tom, 140, 176 - tom] }) {
  // Rutan är 140 × 176 mått. Överst är den tom så när som på hattar, så kartan visar de nedersta 154. tom = 0 visar hela rutan.
  const [ux, uy, ub, uh] = utsnitt, k = bredd / ub, h = Math.round(uh * k), RAD = h + 26, HUVUD = 24;
  const rader = Math.ceil(figurer.length / spalter), spaltbredd = kolumner.length * bredd + 16;
  const duk = Object.assign(document.createElement("canvas"), { width: spalter * spaltbredd, height: HUVUD + rader * RAD, id: "karta" });
  const g = duk.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, duk.width, duk.height);
  let ritanrop = 0;
  for (const [i, post] of figurer.entries()) {
    const { figur: id, namn = namnPaFigur(id), ...eget } = typeof post === "string" ? { figur: post } : post;
    const x0 = (i % spalter) * spaltbredd + 8, y0 = HUVUD + Math.floor(i / spalter) * RAD;
    g.fillStyle = "#3b3350";
    g.font = "600 16px system-ui, sans-serif";
    g.fillText(namn, x0, y0 + 18);
    g.font = "13px system-ui, sans-serif";
    for (const [n, kolumn] of kolumner.entries()) {
      if (i < spalter) g.fillText(kolumn.namn ?? "", x0 + n * bredd + 4, 16);
      const b = await bild(id, { ...eget, ...kolumn }, Math.round(140 * k), Math.round(176 * k)), del = b.width / 140;
      ritanrop = Math.max(ritanrop, b.ritanrop ?? 0);
      g.drawImage(b, ux * del, uy * del, ub * del, uh * del, x0 + n * bredd, y0 + 24, bredd, h);
    }
  }
  document.getElementById("karta")?.remove();
  document.body.append(duk);
  return { bredd: duk.width, hojd: duk.height, ritanrop };
}

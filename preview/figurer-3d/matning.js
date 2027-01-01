// Mätningen av hur lik 3D-figuren är dagens bild (#1032). Samma metod som i provet (#1030): båda ritas i 280 × 352
// bildpunkter, och det som är tätare än 200 av 255 räknas som figur. Siluetten = det båda täcker delat med det någon av
// dem täcker, i procent. Färgfelet = medelskillnaden per färgkanal (0–255) där båda täcker.

const B = 280, H = 352, TAT = 200;
const LAGE = { x: 40, y: 88, b: 200, h: 240 }; // dagens bild i rutan: 100 × 120 börjar 20 in och 44 ner, i dubbel storlek

function punkter(rita, skala = 1) {
  const duk = Object.assign(document.createElement("canvas"), { width: B * skala, height: H * skala }), g = duk.getContext("2d", { willReadFrequently: true });
  g.scale(skala, skala);
  rita(g);
  return g.getImageData(0, 0, duk.width, duk.height).data;
}

/** Dagens bild med kläderna på sina platser. figur = elementet .avatar-figure, som måste ligga i dokumentet. skala = gånger 280 × 352 bildpunkter. */
export async function lasDagens(figur, skala = 1) {
  const ram = figur.getBoundingClientRect(), bilder = [];
  for (const svg of figur.querySelectorAll("svg")) {
    const r = svg.getBoundingClientRect(), k = LAGE.b / ram.width, kopia = svg.cloneNode(true);
    const [x, y, b, h] = [LAGE.x + (r.left - ram.left) * k, LAGE.y + (r.top - ram.top) * k, r.width * k, r.height * k];
    kopia.setAttribute("width", b * skala);
    kopia.setAttribute("height", h * skala);
    const bild = new Image();
    bild.src = `data:image/svg+xml,${encodeURIComponent(kopia.outerHTML)}`;
    await bild.decode();
    bilder.push([bild, x, y, b, h]);
  }
  return punkter((g) => { for (const bild of bilder) g.drawImage(...bild); }, skala);
}

export const lasDuk = (duk) => punkter((g) => g.drawImage(duk, 0, 0, B, H));

export function jamfor(a, b) {
  let snitt = 0, union = 0, fel = 0;
  for (let p = 0; p < a.length; p += 4) {
    const x = a[p + 3] > TAT, y = b[p + 3] > TAT;
    if (x || y) union++;
    if (!(x && y)) continue;
    snitt++;
    for (let k = 0; k < 3; k++) fel += Math.abs(a[p + k] - b[p + k]) / 3;
  }
  return { siluett: Math.round((1000 * snitt) / (union || 1)) / 10, farg: Math.round((10 * fel) / (snitt || 1)) / 10 };
}

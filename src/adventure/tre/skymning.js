// ============================================================================
// Pluggporten – äventyret i 3D: skymning.js  (#958)
// ----------------------------------------------------------------------------
// Figuren får aldrig skymmas (uppdragets §5): allt som står mellan kameran och
// figuren blir genomskinligt.
//
// Sett uppifrån är det fria fältet en TRIANGEL från kameran till figurens båda
// sidor. Varje sak är en eller flera cirklar med sin verkliga radie. Rör en cirkel
// triangeln är saken i vägen. Så räknas både blockens bredd och figurens halva bredd.
// Figuren lutar lite bakåt: en sak strax bortom fötterna kan ändå nå fram framför
// huvudet. Därför når triangeln längre bort ju högre upp (y) cirkeln sitter.
//   • Block, lyktor, svampar, småsten och kristallernas socklar ligger i InstancedMesh: de i
//     vägen flyttas till en genomskinlig tvilling.
//   • Stöttor och kristaller har eget material och tonas mjukt. De blir fasta först när de
//     varit ur vägen en stund.
// Figuren ritas efter allt genomskinligt (figur.js), så den dämpas aldrig av det.
// ============================================================================

const BERG_SYNS = 0.16;
const TON_TAKT = 9; // per sekund
const NIVAER = 4; // så många steg delas figurens höjd i
const OVER_HUVUDET = 1.25; // × figurens höjd: bortom fötterna når inget så högt upp framför den
const SLAPP = 0.15; // enheter extra innan något blir fast igen, så att det inte blinkar
const VILA = 1.2; // s som en stötta eller kristall förblir tonad: i en tvär sväng far den in och ur vägen

function avstandTillStracka(p, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
}

/** Triangeln kamera → figurens sidor. `bortom` = hur långt bakom fötterna den når. */
export function fritFalt(kam, fig, halvBredd, bortom = 0) {
  const l = Math.hypot(fig.x - kam.x, fig.z - kam.z) || 1;
  const ux = (fig.x - kam.x) / l, uz = (fig.z - kam.z) / l;
  const x = fig.x + ux * bortom, z = fig.z + uz * bortom;
  return [
    { x: kam.x, z: kam.z },
    { x: x - uz * halvBredd, z: z + ux * halvBredd },
    { x: x + uz * halvBredd, z: z - ux * halvBredd },
  ];
}

/** Rör cirkeln {x, z, r} triangeln? */
export function iVagen([a, b, c], s, extra = 0) {
  const sida = (p, q) => (q.x - p.x) * (s.z - p.z) - (q.z - p.z) * (s.x - p.x);
  const d1 = sida(a, b), d2 = sida(b, c), d3 = sida(c, a);
  if ((d1 >= 0 && d2 >= 0 && d3 >= 0) || (d1 <= 0 && d2 <= 0 && d3 <= 0)) return true;
  return Math.min(avstandTillStracka(s, a, b), avstandTillStracka(s, b, c), avstandTillStracka(s, c, a)) < s.r + extra;
}

/** Dela ett InstancedMesh i ett fast och ett genomskinligt. dela(spoken) lägger ut båda. */
function skapaTvilling(T, fast) {
  const antal = fast.count;
  const matriser = fast.instanceMatrix.array.slice();
  const farger = fast.instanceColor && fast.instanceColor.array.slice();
  const mat = fast.material.clone();
  Object.assign(mat, { transparent: true, opacity: BERG_SYNS, depthWrite: false });
  const spoke = new T.InstancedMesh(fast.geometry, mat, antal);
  if (farger) spoke.instanceColor = new T.InstancedBufferAttribute(new Float32Array(farger.length), 3);
  spoke.renderOrder = 2;
  spoke.frustumCulled = fast.frustumCulled = false; // den omslutande sfären stämmer inte när block flyttas
  fast.parent.add(spoke);

  function lagg(mesh, valda) {
    valda.forEach((fran, till) => {
      mesh.instanceMatrix.array.set(matriser.subarray(fran * 16, fran * 16 + 16), till * 16);
      if (farger) mesh.instanceColor.array.set(farger.subarray(fran * 3, fran * 3 + 3), till * 3);
    });
    mesh.count = valda.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (farger) mesh.instanceColor.needsUpdate = true;
  }
  return {
    spoke,
    dela(spoken) {
      const alla = spoken.map((_, i) => i);
      lagg(fast, alla.filter((i) => !spoken[i]));
      lagg(spoke, alla.filter((i) => spoken[i]));
    },
  };
}

/** En stötta sedd uppifrån: små cirklar längs bjälken, som sticker ut förbi stolparna. */
function stottCirklar({ x, z, bredd, mesh }) {
  const v = -mesh.rotation.y;
  const cirkel = (s, y) => ({ x: x - Math.sin(v) * s, z: z + Math.cos(v) * s, r: 0.2, y });
  const halv = bredd / 2 + 0.35;
  const n = Math.ceil((2 * halv) / 0.3);
  const bjalke = Array.from({ length: n + 1 }, (_, i) => cirkel(-halv + (2 * halv * i) / n, 2.75));
  return [...bjalke, cirkel(-bredd / 2), cirkel(bredd / 2)]; // stolparna är lika breda hela vägen upp
}

/**
 * @param {object} o
 * @param {object} o.gruva       från byggGruva
 * @param {object} o.kristaller  från byggKristaller
 * @param {number} o.halvBredd   figurens halva bredd
 * @param {number} o.hojd        figurens höjd
 * @param {number} o.lutning     hur långt bakom fötterna figurens överkant hamnar
 */
export function skapaSkymning(T, { gruva, kristaller, halvBredd, hojd, lutning }) {
  // Vilken av trianglarna cirkeln prövas mot. Utan y: saken är minst lika hög som figuren.
  const medNiva = (c) => ({
    x: c.x, z: c.z, r: c.r,
    niva: c.y === undefined ? NIVAER : c.y > hojd * OVER_HUVUDET ? 0 : Math.min(NIVAER, Math.ceil((c.y / hojd) * NIVAER)),
  });
  const block = [{ lagen: gruva.stenar, meshar: [gruva.berg] }, gruva.lyktor, gruva.svampar, gruva.smasten, kristaller.socklar]
    .map(({ lagen, meshar }) => ({ cirklar: lagen.map(medNiva), dolda: null, tvillingar: meshar.map((m) => skapaTvilling(T, m)) }));

  const jp = kristaller.jatte.position;
  const tonade = [
    ...gruva.stottor.map((s) => ({ mat: s.mesh.material, cirklar: stottCirklar(s), syns: 0.22 })),
    ...kristaller.kristaller.map((k) => ({ mat: k.mesh.material, cirklar: k.cirklar, syns: 0.35 })),
    { mat: kristaller.jatteKropp.material, cirklar: kristaller.jatteCirklar, syns: 0.65 },
    { mat: kristaller.jatteSten.material, cirklar: [{ x: jp.x, z: jp.z, r: 1.15, y: 0.34 }], syns: 0.65 },
  ].map((t) => ({ ...t, cirklar: t.cirklar.map(medNiva), dold: false, vila: 0 }));
  // Genomskinliga från början: att slå på det under spelet bygger om materialet (hack).
  for (const t of tonade) t.mat.transparent = true;

  return {
    tvillingar: block.flatMap((b) => b.tvillingar),
    /** kam och fig är platser i 3D ({x, z}). Anropas varje bildruta innan den ritas. */
    uppdatera(kam, fig, dt) {
      const falt = Array.from({ length: NIVAER + 1 }, (_, i) => fritFalt(kam, fig, halvBredd, (lutning * i) / NIVAER));
      const ivag = (c, dold) => iVagen(falt[c.niva], c, dold ? SLAPP : 0);
      for (const b of block) {
        const nya = b.cirklar.map((c, i) => ivag(c, b.dolda && b.dolda[i]));
        if (b.dolda && nya.every((v, i) => v === b.dolda[i])) continue;
        b.dolda = nya; // första gången läggs allt ut direkt
        b.tvillingar.forEach((t) => t.dela(nya));
      }
      for (const t of tonade) {
        t.vila = t.cirklar.some((c) => ivag(c, t.dold)) ? VILA : t.vila - dt;
        t.dold = t.vila > 0;
        const mot = t.dold ? t.syns : 1;
        t.mat.opacity += (mot - t.mat.opacity) * (1 - Math.exp(-TON_TAKT * dt));
        if (Math.abs(mot - t.mat.opacity) < 0.01) t.mat.opacity = mot;
        t.mat.depthWrite = !t.dold; // skymmer inte figuren ens medan den tonas
      }
    },
  };
}

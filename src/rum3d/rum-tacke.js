// ============================================================================
// Rummet i 3D (#1029): täcket över den som sover, och de små "z" som stiger från huvudet.
//
//   const tacke = skapaTacke(T, { material, vila, matt, lugnt })     vila ur sovplats(), matt = figurens mått
//   scen.varld.add(tacke.grupp)
//   tacke.stega(dt, kamera)      täcket läggs på, andas med figuren, och z:na stiger. Med lugnt är allt stilla
//   tacke.slapp()
//
// Två ritanrop: täcket är en form som möblernas (rum-bygg.js), med samma material som sängen, och z:na är en bild i tre storlekar.
// Täcket följer figuren: det läggs över hörnen som figuren mätte upp (matt.kropp), och når över hela sängens eget täcke.
// ============================================================================

import { byggSak } from "./rum-bygg.js";
import { INK } from "./recept/delar.js";

const HAKA = 0.36; // från huvudets mitt ner till täckets kant
const TJOCK = 0.035; // luft över kroppen: plats att andas
const PLATT = 0.03; // så högt ligger täcket på madrassen bredvid figuren
const LAGT = 0.2; // sidorna, ner över madrassen
const MJUK = 0.12, RUTA = 0.05, VARV = 3; // täcket når så långt utanför kroppen innan det faller, och jämnas ut så många varv
const UNDER = 0.02; // så långt under det figuren bär ligger täcket
const RUND = [0, 0.02, 0.05, 0.09]; // den runda kanten, från ytterst och in
const VID_HAKAN = 0.25, NERE = 9; // vid hakan är kanten tunnare, så att den ligger ovanpå bröstet
const VIK = { langd: 0.15, upp: 0.012 }; // den vikta kanten ligger platt mot bröstet
const PA_TID = 0.3;
const ANDAS = { takt: 1.3, djup: 0.025 }; // figurens egen takt när den sover
const Z = { antal: 3, tid: 3.6, upp: 0.75, fran: 0.34, storlek: 0.2, sida: 0.2, framfor: 0.3 };

/** Täckets höjd över madrassen, som (sida, längs) från sängens mitt. Det ligger mjukt över varje del av kroppen. */
export function tackeYta({ langs, at, bredd, sov: { hojd: madrass, till, stang } }, { kropp, sjunk, sak = [] }) {
  const x0 = -bredd / 2 - MJUK, z0 = langs, nx = Math.ceil((bredd + 2 * MJUK) / RUTA) + 1, nz = Math.ceil((till + MJUK - z0) / RUTA) + 1, nar = Math.ceil(MJUK / RUTA);
  let falt = new Float32Array(nx * nz).fill(PLATT);
  const under = kropp.map(([sida, fram, y]) => [at + sida, langs + fram, y - sjunk]);
  if (stang) for (let x = -bredd / 2; x <= bredd / 2; x += RUTA) under.push([x, stang[0], stang[1] - madrass]);
  for (const [x, z, y] of under) {
    const i = Math.round((x - x0) / RUTA), j = Math.round((z - z0) / RUTA), hojd = y + TJOCK;
    for (let a = Math.max(0, i - nar); a <= Math.min(nx - 1, i + nar); a++) {
      for (let b = Math.max(0, j - nar); b <= Math.min(nz - 1, j + nar); b++) falt[b * nx + a] = Math.max(falt[b * nx + a], hojd);
    }
  }
  // Saken i handen ligger på täcket och trycker ner det, men aldrig ner i kroppen.
  const nara = new Float32Array(nx * nz).fill(PLATT);
  for (const [x, z, y] of under) {
    for (const a of [Math.floor, Math.ceil]) for (const b of [Math.floor, Math.ceil]) {
      const n = Math.min(nz - 1, Math.max(0, b((z - z0) / RUTA))) * nx + Math.min(nx - 1, Math.max(0, a((x - x0) / RUTA)));
      nara[n] = Math.max(nara[n], y + UNDER);
    }
  }
  const tak = new Float32Array(nx * nz).fill(Infinity);
  for (const [sida, fram, y] of sak) {
    const i = Math.round((at + sida - x0) / RUTA), j = Math.round((langs + fram - z0) / RUTA);
    for (let a = Math.max(0, i - 1); a <= Math.min(nx - 1, i + 1); a++) {
      for (let b = Math.max(0, j - 1); b <= Math.min(nz - 1, j + 1); b++) tak[b * nx + a] = Math.min(tak[b * nx + a], Math.max(nara[b * nx + a], y - sjunk - UNDER));
    }
  }
  const tryck = () => { falt = falt.map((v, n) => Math.min(v, tak[n])); };
  tryck();
  const vid = (i, j) => falt[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))];
  for (let varv = 0; varv < VARV; varv++) {
    falt = falt.map((_, n) => {
      const i = n % nx, j = (n - i) / nx;
      let summa = 0;
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) summa += vid(i + a, j + b) * (2 - Math.abs(a)) * (2 - Math.abs(b));
      return summa / 16;
    });
    tryck();
  }
  return (x, z) => {
    const u = (x - x0) / RUTA, w = (z - z0) / RUTA, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j;
    return (vid(i, j) * (1 - a) + vid(i + 1, j) * a) * (1 - b) + (vid(i, j + 1) * (1 - a) + vid(i + 1, j + 1) * a) * b;
  };
}

/** Ett tyg över ytan mellan fran och till, med runda kanter och sidor som hänger ner. */
const tyg = (yta, bredd, fran, till, upp) => (T) => {
  // Varje linje är [plats, så mycket sjunker kanten]. Sist är den nere vid madrassen.
  const rund = RUND.at(-1), kant = (skala) => RUND.map((r) => [r * skala, skala * (rund - Math.sqrt(rund ** 2 - (rund - r) ** 2))]);
  const linjer = (a, b, skala = 1) => {
    const a1 = a + rund * skala, b1 = b - rund, n = Math.max(1, Math.ceil((b1 - a1) / 0.06));
    const mitt = Array.from({ length: n - 1 }, (_, i) => [a1 + ((b1 - a1) * (i + 1)) / n, 0]);
    return [[a, NERE], ...kant(skala).map(([r, ner]) => [a + r, ner]), ...mitt, ...kant(1).map(([r, ner]) => [b - r, ner]).reverse(), [b, NERE]];
  };
  const xs = linjer(-bredd / 2, bredd / 2), zs = linjer(fran, till, VID_HAKAN), pos = [], index = [];
  zs.forEach(([z, rz], j) => xs.forEach(([x, rx], i) => {
    pos.push(x, Math.max(-LAGT, yta(x, z) + upp - Math.hypot(rx, rz)), z);
    if (!i || !j) return;
    const d = j * xs.length + i, c = d - 1, b = d - xs.length, a = b - 1;
    index.push(a, c, b, b, c, d);
  }));
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
};

function delar(vila, matt) {
  const { langs, bredd, sov: { till, tacke: [farg, vik] } } = vila, yta = tackeYta(vila, matt), fran = langs + HAKA;
  return [
    { form: "egen", matt: tyg(yta, bredd, fran, till, 0), farg },
    { form: "egen", matt: tyg(yta, bredd + 0.02, fran - 0.02, fran + VIK.langd, VIK.upp), farg: vik },
  ];
}

function zBild(T) {
  const duk = document.createElement("canvas");
  duk.width = duk.height = 64;
  const g = duk.getContext("2d");
  Object.assign(g, { font: "900 60px system-ui, sans-serif", textAlign: "center", textBaseline: "middle", lineJoin: "round", lineWidth: 10, strokeStyle: INK, fillStyle: "#ffffff" });
  g.strokeText("z", 32, 28);
  g.fillText("z", 32, 28);
  const map = new T.CanvasTexture(duk);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function skapaTacke(T, { material, vila, matt, lugnt }) {
  const grupp = new T.Group();
  const tacke = new T.Mesh(byggSak(T, delar(vila, matt)), material);
  tacke.receiveShadow = true;
  // Täcket ligger som sängen: receptets mått räknas från dess mitt.
  const [s, c] = [Math.sin(vila.rot), Math.cos(vila.rot)];
  tacke.position.set(vila.huvud.x - vila.at * c - vila.langs * s, vila.hojd, vila.huvud.z + vila.at * s - vila.langs * c);
  tacke.rotation.y = vila.rot;

  const zMat = new T.MeshBasicMaterial({ map: zBild(T), transparent: true, depthWrite: false });
  const zGeo = new T.PlaneGeometry(1, 1), z = new T.InstancedMesh(zGeo, zMat, Z.antal);
  z.frustumCulled = false;
  z.renderOrder = 5; // efter den platta figuren
  grupp.add(tacke, z);

  const lage = new T.Vector3(), storlek = new T.Vector3(), matris = new T.Matrix4(), sida = new T.Vector3(), upp = new T.Vector3();
  let t = 0;
  return {
    grupp,
    stega(dt, kamera) {
      t += dt;
      const pa = lugnt ? 1 : Math.min(1, t / PA_TID);
      tacke.scale.y = pa * (lugnt ? 1 : 1 + ANDAS.djup * Math.sin(t * ANDAS.takt));
      sida.set(1, 0, 0).applyQuaternion(kamera.quaternion);
      upp.set(0, 1, 0).applyQuaternion(kamera.quaternion);
      for (let i = 0; i < Z.antal; i++) {
        const k = lugnt ? (i + 1) / (Z.antal + 1) : (t / Z.tid + i / Z.antal) % 1;
        const stor = Z.storlek * (0.5 + 0.7 * k) * Math.min(1, 6 * k, 5 * (1 - k)) * pa; // växer på vägen upp, och krymper bort
        // De stiger uppåt i bilden, så att de syns en och en också när kameran tittar snett uppifrån.
        lage.set(vila.huvud.x, vila.hojd + Z.framfor, vila.huvud.z).addScaledVector(upp, Z.fran + Z.upp * k).addScaledVector(sida, 0.12 + Z.sida * (k + 0.3 * Math.sin(k * 7)));
        z.setMatrixAt(i, matris.compose(lage, kamera.quaternion, storlek.setScalar(Math.max(stor, 1e-4))));
      }
      z.instanceMatrix.needsUpdate = true;
    },
    slapp() {
      grupp.removeFromParent();
      tacke.geometry.dispose();
      z.dispose();
      zGeo.dispose();
      zMat.map.dispose();
      zMat.dispose();
    },
  };
}

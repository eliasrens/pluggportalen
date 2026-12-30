// ============================================================================
// Havshoppet (#968): det scenen ritar utom figuren – blocken, plattformen, flaggan,
// vattnet, sakerna i det och plasket. Allt skapas en gång och återanvänds: inget nytt byggs
// under spelet, och omspel lämnar inget kvar. Var delarna är står i hopp-bana.js.
// ============================================================================

import { slaIhop } from "../tre/geometri.js";
import { ANTAL_BLOCK, ANTAL_DROPPAR, PLASK_TID, droppe } from "./hopp-bana.js";
import { ANTAL_SAKER } from "./hopp-dekor.js";
import { BLOCK_BOTTEN } from "./hopp-vy.js";

const KONTUR = 0x3b3350; // art-style.js
const LYSER = [1, 0.82, 0.3]; // blockets färg gånger detta när svaret är rätt
const KONTUR_TJOCK = 0.05;

/** Varje del lite större, sedd inifrån: en mörk kant runt om, till priset av ett ritanrop. */
function konturAv(T, delar) {
  return slaIhop(T, delar.map((d) => {
    const geo = slaIhop(T, [d]);
    geo.computeBoundingBox();
    const mitt = geo.boundingBox.getCenter(new T.Vector3());
    const storlek = geo.boundingBox.getSize(new T.Vector3());
    const k = ["x", "y", "z"].map((a) => 1 + (2 * KONTUR_TJOCK) / storlek[a]);
    geo.translate(-mitt.x, -mitt.y, -mitt.z).scale(...k).translate(mitt.x, mitt.y, mitt.z);
    return { geo, farg: KONTUR };
  }));
}

/**
 * Ett bioms geometrier. Byggs för alla biom före start, så att bytet inte hackar.
 * Delar som rör sig (biom.rorlig) räknas från sin led.
 */
export function byggFormer(T, biom) {
  const r = biom.rorlig;
  const iLed = (delar) => slaIhop(T, delar).translate(...r.led.map((v) => -v));
  return {
    biom,
    block: slaIhop(T, biom.block(T)), blockKontur: konturAv(T, biom.block(T)),
    rorlig: r ? iLed(r.delar(T)) : null, rorligKontur: r ? iLed([{ geo: konturAv(T, r.delar(T)), farg: KONTUR }]) : null,
    o: slaIhop(T, biom.o(T)), oKontur: konturAv(T, biom.o(T)),
    sak: slaIhop(T, biom.sak(T)), himmel: biom.himmel3d ? slaIhop(T, biom.himmel3d(T)) : null,
  };
}

const farg = (T, o = {}) => new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });
const kant = (T) => new T.MeshBasicMaterial({ color: KONTUR, side: T.BackSide });

/** En form och dess kontur på ANTAL_BLOCK platser: två ritanrop oavsett antal. */
function byggFlera(T, grupp) {
  const tom = new T.BufferGeometry();
  const mesh = new T.InstancedMesh(tom, farg(T), ANTAL_BLOCK);
  const kontur = new T.InstancedMesh(tom, kant(T), ANTAL_BLOCK);
  kontur.instanceMatrix = mesh.instanceMatrix; // samma platser
  mesh.frustumCulled = kontur.frustumCulled = false;
  grupp.add(mesh, kontur);
  return {
    mesh,
    satForm(geo, kontGeo) { mesh.geometry = geo; kontur.geometry = kontGeo; },
    visa(pa) { mesh.count = kontur.count = pa ? ANTAL_BLOCK : 0; },
  };
}

/** Blocken, och delen som rör sig på dem om biomet har en (sköldpaddans huvud). */
export function byggBlock(T) {
  const grupp = new T.Group();
  const kropp = byggFlera(T, grupp), del = byggFlera(T, grupp);
  const m = new T.Matrix4(), led = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color();
  const p = new T.Vector3(), en = new T.Vector3(1, 1, 1), noll = new T.Vector3(0, 0, 0), axel = new T.Vector3();
  let biom = null;
  return {
    grupp,
    satForm(f) {
      biom = f.biom;
      kropp.satForm(f.block, f.blockKontur);
      del.satForm(f.rorlig ?? f.block, f.rorligKontur ?? f.blockKontur);
      del.visa(!!f.rorlig); // utan delen blir det inget ritanrop
    },
    rita(block) {
      const r = biom.rorlig;
      block.forEach((b, i) => {
        q.setFromEuler(e.set(0, 0, b.lut + (biom.dyk ?? 0) * b.dyk));
        m.compose(p.set(b.x, b.y, b.z), q, b.iBruk ? en : noll);
        kropp.mesh.setMatrixAt(i, m);
        c.setRGB(...LYSER.map((v) => 1 + (v - 1) * b.lyser));
        kropp.mesh.setColorAt(i, c);
        if (!r) return;
        led.makeRotationAxis(axel.set(...r.axel).normalize(), r.vinkel * b.titt).setPosition(...r.led);
        del.mesh.setMatrixAt(i, m.multiply(led));
        del.mesh.setColorAt(i, c);
      });
      for (const { mesh } of r ? [kropp, del] : [kropp]) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
  };
}

/**
 * Sakerna i vattnet (hopp-dekor.js): ett ritanrop oavsett antal. De ligger still på havet, så under ett hopp
 * flyttas bara gruppen. Matriserna skrivs när en sak har bytt plats. Solen eller månen följer kameran.
 */
export function byggDekor(T) {
  const grupp = new T.Group();
  const saker = new T.InstancedMesh(new T.BufferGeometry(), farg(T), ANTAL_SAKER);
  const himmel = new T.Mesh(saker.geometry, new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
  saker.frustumCulled = himmel.frustumCulled = false;
  grupp.name = "dekor";
  grupp.add(saker, himmel);
  const m = new T.Matrix4(), q = new T.Quaternion(), upp = new T.Vector3(0, 1, 0), p = new T.Vector3(), storlek = new T.Vector3();
  let version = null;
  return {
    grupp,
    satForm(f) {
      saker.geometry = f.sak;
      himmel.geometry = f.himmel ?? f.sak;
      himmel.visible = !!f.himmel;
    },
    rita(dekor, k) {
      saker.position.set(dekor.nolla.x, BLOCK_BOTTEN, dekor.nolla.z);
      himmel.position.set(k.x, 0, k.z);
      if (version === dekor.version) return;
      version = dekor.version;
      dekor.saker.forEach(({ x, z, s, hojd, vrid }, i) => {
        saker.setMatrixAt(i, m.compose(p.set(x, 0, z), q.setFromAxisAngle(upp, vrid), storlek.set(s, s * hojd, s)));
      });
      saker.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Startplattformen, som också är ön efter tio rätt. */
export function byggO(T) {
  const grupp = new T.Group();
  const mesh = new T.Mesh(new T.BufferGeometry(), farg(T));
  const kontur = new T.Mesh(mesh.geometry, kant(T));
  grupp.add(mesh, kontur);
  return { grupp, satForm(f) { mesh.geometry = f.o; kontur.geometry = f.oKontur; } };
}

/** Flaggan på det säkra flaket. */
export function byggFlagga(T) {
  const duk = new T.Shape([[0, 0], [0, 0.6], [-0.8, 0.3]].map(([x, y]) => new T.Vector2(x, y)));
  const geo = slaIhop(T, [
    { geo: new T.CylinderGeometry(0.045, 0.045, 1.4, 6), farg: KONTUR, pos: [0, 0.8, 0] },
    { geo: new T.ExtrudeGeometry(duk, { depth: 0.05, bevelEnabled: false }), farg: 0xef6f6c, pos: [0, 0.86, -0.025] },
  ]);
  return new T.Mesh(geo, farg(T));
}

const RUTA = 6; // enheter per upprepning av vågmönstret
const VATTEN = [280, 200];

/** Vågstrecken på vattnets färg. */
function ritaVagor(duk, { vatten, vag }) {
  const g = duk.getContext("2d");
  g.setTransform(4, 0, 0, 4, 0, 0);
  g.fillStyle = `#${vatten.toString(16).padStart(6, "0")}`;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = vag;
  g.lineWidth = 3.4;
  g.lineCap = "round";
  for (const [x, y, b] of [[14, 24, 34], [78, 46, 28], [30, 82, 26], [84, 108, 32]]) {
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + b / 4, y - 7, x + b / 2, y);
    g.quadraticCurveTo(x + (3 * b) / 4, y + 7, x + b, y);
    g.stroke();
  }
}

/** Havet: en platt yta med vågmönster. */
export function byggVatten(T) {
  const duk = document.createElement("canvas");
  duk.width = duk.height = 512; // så att vågorna närmast är skarpa i full upplösning (#976)
  const map = new T.CanvasTexture(duk);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(VATTEN[0] / RUTA, VATTEN[1] / RUTA);
  map.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(...VATTEN).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map }));
  mesh.position.y = BLOCK_BOTTEN;
  return {
    mesh,
    satBiom(biom) {
      ritaVagor(duk, biom);
      map.needsUpdate = true;
    },
    /** Mönstret ligger still i världen när kameran flyttas (#977): annars rinner det under det som står i vattnet. */
    dra({ x, z }) { map.offset.set((x / RUTA) % 1, (-z / RUTA) % 1); },
  };
}

/** Plasket: en ring och tolv droppar. lugnt: bara ringen. */
export function byggPlask(T, { lugnt }) {
  const grupp = new T.Group();
  const matta = () => new T.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const ring = new T.Mesh(new T.RingGeometry(0.78, 1, 24).rotateX(-Math.PI / 2), matta());
  ring.position.y = BLOCK_BOTTEN + 0.03;
  const droppar = new T.InstancedMesh(new T.IcosahedronGeometry(0.12, 0), new T.MeshBasicMaterial(), ANTAL_DROPPAR);
  droppar.frustumCulled = false;
  grupp.add(ring, droppar);
  grupp.visible = false;
  const m = new T.Matrix4();
  return {
    grupp,
    satBiom({ plask }) { ring.material.color.setHex(plask.farg); droppar.material.color.setHex(plask.farg); },
    /** plask = { x, z, t } | null ur banan. */
    rita(plask) {
      grupp.visible = !!plask;
      if (!plask) return;
      const u = plask.t / PLASK_TID;
      grupp.position.set(plask.x, 0, plask.z);
      ring.scale.setScalar(0.9 + 1.5 * u);
      ring.material.opacity = 0.9 * (1 - u);
      droppar.visible = !lugnt;
      for (let i = 0; i < ANTAL_DROPPAR; i++) {
        const { x, y, z } = droppe(i, plask.t);
        droppar.setMatrixAt(i, m.makeTranslation(x, y, z));
      }
      droppar.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Himlens och solens ljus när biomet inte har ett eget (fältet ljus). */
const DAGSLJUS = { himmel: 0xffffff, vatten: 0x8fb4cc, styrka: 2.2, sol: 0xfff2d8, solstyrka: 1.4 };

export function byggLjus(T) {
  const himmel = new T.HemisphereLight();
  const sol = new T.DirectionalLight();
  sol.position.set(-5, 9, 6);
  return {
    delar: [himmel, sol],
    satBiom({ ljus }) {
      const l = { ...DAGSLJUS, ...ljus };
      himmel.color.setHex(l.himmel);
      himmel.groundColor.setHex(l.vatten);
      himmel.intensity = l.styrka;
      sol.color.setHex(l.sol);
      sol.intensity = l.solstyrka;
    },
  };
}

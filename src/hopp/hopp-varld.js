// ============================================================================
// Havshoppet (#968): det scenen ritar utom figuren – blocken, plattformen, flaggan,
// vattnet, dekoren och plasket. Allt skapas en gång och återanvänds: inget nytt byggs
// under spelet, och omspel lämnar inget kvar. hopp-scen-tre.js flyttar delarna.
// ============================================================================

import { slaIhop } from "../tre/geometri.js";
import { BLOCK_BOTTEN } from "./hopp-vy.js";

const KONTUR = 0x3b3350; // art-style.js
const VIT = [1, 1, 1];
/** Fyra nya, fyra på väg bort, plattformen och den förra plattformen. */
const ANTAL_BLOCK = 10;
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

/** Ett bioms geometrier. Byggs för alla biom före start, så att bytet inte hackar. */
export function byggFormer(T, biom) {
  return {
    biom,
    block: slaIhop(T, biom.block(T)), blockKontur: konturAv(T, biom.block(T)),
    o: slaIhop(T, biom.o(T)), oKontur: konturAv(T, biom.o(T)),
    dekor: slaIhop(T, biom.dekor(T)),
  };
}

const farg = (T, o = {}) => new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });
const kant = (T) => new T.MeshBasicMaterial({ color: KONTUR, side: T.BackSide });

/** Blocken: två ritanrop oavsett antal. */
export function byggBlock(T) {
  const tom = new T.BufferGeometry();
  const mesh = new T.InstancedMesh(tom, farg(T), ANTAL_BLOCK);
  const kontur = new T.InstancedMesh(tom, kant(T), ANTAL_BLOCK);
  kontur.instanceMatrix = mesh.instanceMatrix; // samma platser
  mesh.frustumCulled = kontur.frustumCulled = false;
  const grupp = new T.Group();
  grupp.add(mesh, kontur);
  const alla = Array.from({ length: ANTAL_BLOCK }, () => ({ iBruk: false, x: 0, y: 0, z: 0, lut: 0, farg: VIT }));
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color();
  const p = new T.Vector3(), en = new T.Vector3(1, 1, 1), noll = new T.Vector3(0, 0, 0);
  return {
    grupp,
    alla,
    satForm(f) { mesh.geometry = f.block; kontur.geometry = f.blockKontur; },
    ta(o) {
      return Object.assign(alla.find((b) => !b.iBruk), { iBruk: true, y: 0, lut: 0, farg: VIT, sjunker: null }, o);
    },
    rita() {
      alla.forEach((b, i) => {
        q.setFromEuler(e.set(0, 0, b.lut));
        mesh.setMatrixAt(i, m.compose(p.set(b.x, b.y, b.z), q, b.iBruk ? en : noll));
        mesh.setColorAt(i, c.setRGB(...b.farg));
      });
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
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
  g.setTransform(2, 0, 0, 2, 0, 0);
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

/** Havet: en platt yta med vågmönster som driver. */
export function byggVatten(T) {
  const duk = document.createElement("canvas");
  duk.width = duk.height = 256;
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
    /** Världen flyttas dx, dz: mönstret följer med, så att det inte hoppar. */
    flytta(dx, dz) {
      map.offset.x = (map.offset.x - dx / RUTA) % 1;
      map.offset.y = (map.offset.y + dz / RUTA) % 1;
    },
  };
}

const ANTAL_DROPPAR = 12;
const PLASK_TID = 0.9;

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
  let tid = null;
  return {
    grupp,
    satBiom({ plask }) { ring.material.color.setHex(plask.farg); droppar.material.color.setHex(plask.farg); },
    starta(x, z) {
      tid = 0;
      grupp.position.set(x, 0, z);
      grupp.visible = true;
      droppar.visible = !lugnt;
    },
    sluta() { tid = null; grupp.visible = false; },
    stega(dt) {
      if (tid === null) return;
      tid += dt;
      if (tid >= PLASK_TID) return this.sluta();
      const u = tid / PLASK_TID;
      ring.scale.setScalar(0.9 + 1.5 * u);
      ring.material.opacity = 0.9 * (1 - u);
      for (let i = 0; i < ANTAL_DROPPAR; i++) {
        const v = (i / ANTAL_DROPPAR) * 2 * Math.PI, ut = 1.3 + (i % 3) * 0.5, upp = 4.2 + (i % 4) * 0.7;
        m.makeTranslation(Math.cos(v) * (0.5 + ut * tid), BLOCK_BOTTEN + upp * tid - 7 * tid * tid, Math.sin(v) * (0.4 + ut * tid));
        droppar.setMatrixAt(i, m);
      }
      droppar.instanceMatrix.needsUpdate = true;
    },
  };
}

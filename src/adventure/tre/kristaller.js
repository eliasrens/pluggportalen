// ============================================================================
// Pluggporten – äventyret i 3D: kristaller.js  (#957)
// ----------------------------------------------------------------------------
// Kristallerna (frågestationerna) i samma fyra färger som i 2D, hur de spricker, och
// jättekristallen som tänds i slutkammaren vid 10 rätt. Lugnt läge (reduced motion):
// inga pulser, inga flygande skärvor, jättekristallen står där direkt.
// ============================================================================

import { KRIST_VARIANTER } from "../themes/gruvan.js";
import { rng } from "../themes/gruvan-scen-svg.js";
import { till3d } from "./skala.js";
import { instanser, slaIhop } from "../../tre/geometri.js";
import { ritaSken } from "../../tre/sken.js";

const STEN = 0x6e6254;
const HACK_TID = 0.28; // s innan pickhackan träffar och kristallen spricker
const SKARV_TID = 0.8;
const ANTAL_SKARVOR = 16;
const TAND_TID = 1.1; // s för jättekristallen att växa fram

const hex = (s) => parseInt(s.slice(1), 16);

/** En kantig kristallpelare med spets: [x, z, höjd, radie, lutning]. */
function pelare(T, [x, z, h, r, lut], v) {
  const vrid = [0, 0, lut];
  const flytta = (y) => [x - Math.sin(lut) * y, Math.cos(lut) * y, z];
  return [
    { geo: new T.CylinderGeometry(r, r * 0.8, h * 0.7, 6), farg: hex(v.c), pos: flytta(h * 0.35), vrid },
    { geo: new T.ConeGeometry(r, h * 0.3, 6), farg: hex(v.l), pos: flytta(h * 0.85), vrid },
  ];
}
/** Pelarna sedda uppifrån: cirklar {x, z, r, y} längs varje pelare, y = höjden (skymning.js). */
function pelarCirklar(former, plats, vrid = 0) {
  const c = Math.cos(vrid), s = Math.sin(vrid);
  return former.flatMap(([x0, z, h, r, lut]) => {
    const n = Math.ceil(h / 0.25);
    return Array.from({ length: n + 1 }, (_, i) => {
      const l = (h * i) / n, x = x0 - Math.sin(lut) * l;
      return { x: plats.x + x * c + z * s, z: plats.z - x * s + z * c, r: r + 0.03, y: plats.y + Math.cos(lut) * l };
    });
  });
}
const klunga = (T, v, former) => slaIhop(T, former.flatMap((f) => pelare(T, f, v)));

export function byggKristaller(T, { stationer, mal, lugnt }) {
  const grupp = new T.Group();
  const punkter = stationer.map(till3d);
  const variant = (i) => KRIST_VARIANTER[i % KRIST_VARIANTER.length];
  const slump = rng(10);

  const former = [[0, 0, 1.45, 0.23, 0], [-0.26, 0.08, 0.95, 0.17, 0.32], [0.27, 0.06, 0.8, 0.16, -0.36], [0.05, 0.26, 0.55, 0.13, -0.08]];
  const kristaller = punkter.map((p, i) => {
    const v = variant(i);
    const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: hex(v.m), emissiveIntensity: 0.6 });
    const mesh = new T.Mesh(klunga(T, v, former), mat);
    mesh.position.set(p.x, 0.12, p.z);
    mesh.rotation.y = (slump() - 0.5) * 0.9;
    grupp.add(mesh);
    return { ...p, mesh, cirklar: pelarCirklar(former, mesh.position, mesh.rotation.y), klar: false, sprickTid: null };
  });

  const sten = new T.DodecahedronGeometry(1, 0);
  const socklar = punkter.map((p) => ({ pos: [p.x, 0.05, p.z], skala: [0.5, 0.2, 0.42], vrid: slump() * 6 }));
  const sockelMesh = instanser(T, sten, new T.MeshLambertMaterial({ color: STEN, flatShading: true }), socklar);
  grupp.add(sockelMesh);

  // --- Skenet på golvet: en platta per kristall, färgen är styrkan (additivt) -----
  const duk = document.createElement("canvas");
  ritaSken(duk);
  const skenMat = (o) => new T.MeshBasicMaterial({
    map: new T.CanvasTexture(duk), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, ...o,
  });
  const platta = (r) => new T.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2);
  const sken = instanser(T, platta(1.7), skenMat(), punkter.map((p) => ({ pos: [p.x, 0.12, p.z], farg: [0, 0, 0] })));
  grupp.add(sken);
  const farg = new T.Color();
  const skenSatt = (i, styrka) => sken.setColorAt(i, farg.setHex(hex(variant(i).m)).multiplyScalar(styrka));

  // --- Skärvorna: ett enda InstancedMesh som återanvänds för varje kristall --------
  const skarvor = new T.InstancedMesh(new T.OctahedronGeometry(0.13, 0), new T.MeshBasicMaterial(), ANTAL_SKARVOR);
  skarvor.frustumCulled = false;
  skarvor.visible = false;
  for (let n = 0; n < ANTAL_SKARVOR; n++) skarvor.setColorAt(n, farg.setHex(0xffffff)); // färgbufferten finns från start
  grupp.add(skarvor);
  let flykt = null; // { t, x, z, fart: [[vx, vy, vz, snurr]] }
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3();

  function spreng(k, i) {
    k.mesh.visible = false;
    k.sprickTid = null;
    if (lugnt) return;
    const fart = Array.from({ length: ANTAL_SKARVOR }, (_, n) => {
      const a = (n / ANTAL_SKARVOR) * Math.PI * 2 + slump();
      const f = 1 + slump() * 1.6;
      return [Math.cos(a) * f, 2.4 + slump() * 2.4, Math.sin(a) * f, 4 + slump() * 8];
    });
    for (let n = 0; n < ANTAL_SKARVOR; n++) skarvor.setColorAt(n, farg.setHex(hex(n % 3 ? variant(i).c : variant(i).l)));
    skarvor.instanceColor.needsUpdate = true;
    skarvor.visible = true;
    flykt = { t: 0, x: k.x, z: k.z, fart };
  }

  function stegaSkarvor(dt) {
    if (!flykt) return;
    flykt.t += dt;
    if (flykt.t >= SKARV_TID) {
      flykt = null;
      skarvor.visible = false;
      return;
    }
    const t = flykt.t, storlek = 1 - t / SKARV_TID;
    flykt.fart.forEach(([vx, vy, vz, snurr], n) => {
      q.setFromEuler(e.set(snurr * t, snurr * t * 0.7, 0));
      v3.set(flykt.x + vx * t, Math.max(0.08, 0.7 + vy * t - 6 * t * t), flykt.z + vz * t);
      skarvor.setMatrixAt(n, m.compose(v3, q, s3.setScalar(storlek)));
    });
    skarvor.instanceMatrix.needsUpdate = true;
  }

  // --- Jättekristallen ------------------------------------------------------------
  const gron = KRIST_VARIANTER[0];
  const p = till3d(mal);
  const jatte = new T.Group();
  jatte.position.set(p.x, 0, p.z);
  jatte.visible = false;
  const jatteMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: hex(gron.m), emissiveIntensity: 0.9 });
  const jatteFormer = [[0, 0, 4.2, 0.62, 0], [-0.62, 0.1, 2.7, 0.42, 0.24], [0.66, 0.12, 2.3, 0.4, -0.28], [0.1, 0.62, 1.4, 0.3, -0.05], [-0.1, -0.6, 1.9, 0.34, 0.08]];
  const kropp = new T.Mesh(klunga(T, gron, jatteFormer), jatteMat);
  kropp.position.y = 0.15;
  const jatteSten = new T.Mesh(sten.clone().scale(1.15, 0.34, 1.05), new T.MeshLambertMaterial({ color: STEN, flatShading: true }));
  const jatteSkenMat = skenMat({ color: hex(gron.m) });
  const jatteSken = new T.Mesh(platta(6.2), jatteSkenMat);
  jatteSken.position.y = 0.14;
  jatte.add(kropp, jatteSten, jatteSken);
  grupp.add(jatte);
  // Ljuset finns från början med styrkan 0: antalet ljus ändras aldrig, så inget material
  // behöver byggas om (hack) när jättekristallen tänds.
  const jatteLjus = new T.PointLight(hex(gron.c), 0, 13, 1.2);
  jatteLjus.position.set(p.x, 3, p.z + 1.2);
  grupp.add(jatteLjus);
  let tand = null; // 0..1 när den är framme

  let tid = 0;
  return {
    grupp,
    kristaller,
    jatte,
    jatteKropp: kropp,
    jatteCirklar: pelarCirklar(jatteFormer, { x: p.x, y: 0.15, z: p.z }),
    jatteSten,
    socklar: { lagen: punkter.map((q) => ({ ...q, r: 0.5, y: 0.25 })), meshar: [sockelMesh] },
    /** Kristallen spricker (när pickhackan träffar). */
    spricka(i) {
      const k = kristaller[i];
      if (!k || k.klar) return;
      k.klar = true;
      k.sprickTid = 0;
      if (lugnt) spreng(k, i);
    },
    tandJatten() {
      if (tand !== null) return;
      tand = lugnt ? 1 : 0;
      jatte.visible = true;
    },
    stega(dt) {
      tid += dt;
      const puls = (i) => (lugnt ? 0.5 : 0.5 + 0.5 * Math.sin(tid * 2.2 + i * 1.7));
      kristaller.forEach((k, i) => {
        if (k.sprickTid !== null) {
          k.sprickTid += dt;
          k.mesh.rotation.z = Math.sin(k.sprickTid * 70) * 0.05;
          if (k.sprickTid >= HACK_TID) spreng(k, i);
        }
        k.mesh.material.emissiveIntensity = 0.5 + 0.25 * puls(i);
        skenSatt(i, k.klar ? 0 : 0.6 + 0.25 * puls(i));
      });
      if (sken.instanceColor) sken.instanceColor.needsUpdate = true;
      stegaSkarvor(dt);
      if (tand === null) return;
      tand = Math.min(1, tand + dt / TAND_TID);
      const mjuk = 1 - (1 - tand) ** 3;
      jatte.scale.setScalar(0.15 + 0.85 * mjuk);
      jatteMat.emissiveIntensity = 0.75 + 0.2 * puls(0);
      jatteSkenMat.opacity = mjuk * (0.6 + 0.12 * puls(0));
      jatteLjus.intensity = mjuk * (18 + 4 * puls(0));
    },
  };
}

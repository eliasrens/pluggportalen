// ============================================================================
// Rummet i 3D (#1011): musen, fingret och tangenterna i rummet.
//
//   const styr = skapaStyr({ yta, scen, m, vid });
//     yta   elementet som tar emot pekaren och tangenterna (canvasen ligger i det)
//     m     skapaMoblering(…)
//     vid   { andrat(), svar(svar), overLadan(y) → bool, klar({ avbrots }) }
//   styr.draUr(id, e)     fortsätt ett drag som började i lådan (e = pointermove)
//   styr.tagUr(id)        tangentbordet: håll i saken och flytta den med pilarna
//   styr.tangent(e)       → true när tangenten användes
//   styr.stada()
//
// Ett drag på en sak flyttar den, ett drag bredvid snurrar rummet. Två fingrar eller hjulet zoomar.
// Släpps saken över lådan läggs den där. Pilarna följer skärmen, hur rummet än är snurrat.
// ============================================================================

import { arVaggsak, punktFor, receptAv } from "./rum-ledigt.js";
import { platsIRum, vaggLangd, vaggSyns } from "./rum-plats.js";

const DRAG_PX = 6; // kortare än så är ett klick
const SNURR = 0.008, LUTA = 0.005; // radianer per px, som i skissen
const HJUL = 0.001, HJUL_MAX = 120; // som i skissen, men ett enda hjulsteg hoppar aldrig
const PILAR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const GENOMSKINLIG = 20; // av 255

export function skapaStyr({ yta, scen, m, vid }) {
  const { T, kamera, saker, skal, fast, rumKamera } = scen.tre;
  const strale = new T.Raycaster(), plan = new T.Plane(), traff = new T.Vector3();
  const pekare = new Map(); // pointerId → { x, y }
  let drag = null; // { typ: null | "sak" | "snurra", nyckel, x, y, dx, dz }
  let nyp = 0;

  /** Pekaren följer med också utanför rummet. Den kan ha hunnit släppas. */
  function fanga(id) {
    try {
      yta.setPointerCapture(id);
    } catch { /* släppt */ }
  }

  function sikta(x, y) {
    const r = yta.getBoundingClientRect();
    strale.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: 1 - ((y - r.top) / r.height) * 2 }, kamera);
  }

  /** Där strålen går genom en vågrät yta på höjden `h`. */
  function pa(h) {
    plan.set({ x: 0, y: 1, z: 0 }, -h);
    return strale.ray.intersectPlane(plan, traff) ? { x: traff.x, z: traff.z } : null;
  }

  function paVagg() {
    const { matt } = m.rum;
    let bast = null;
    for (let vagg = 0; vagg < 4; vagg++) {
      if (!skal.vaggar[vagg].visible) continue;
      const langsZ = vagg % 2 === 1, sida = vagg === 0 || vagg === 1 ? -1 : 1;
      plan.set(langsZ ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 }, (-sida * (langsZ ? matt.b : matt.d)) / 2);
      if (!strale.ray.intersectPlane(plan, traff)) continue;
      const u = [traff.x, -traff.z, -traff.x, traff.z][vagg], { y } = traff;
      const utanfor = Math.max(0, Math.abs(u) - vaggLangd(matt, vagg) / 2) + Math.max(0, -y, y - matt.h);
      if (!bast || utanfor < bast.utanfor) bast = { utanfor, vagg, u, y };
    }
    return bast && { vagg: bast.vagg, u: bast.u, y: bast.y };
  }

  /** Platsen under pekaren för det som hålls i. En småsak hamnar på bordet som pekaren är över. */
  function punkt() {
    const { id, nyckel } = m.hall;
    if (arVaggsak(id)) {
      const p = paVagg();
      return p && (drag.vagg === p.vagg ? { vagg: p.vagg, u: p.u + drag.dx, y: p.y + drag.dz } : p);
    }
    const { dx, dz } = drag;
    if (receptAv(id).sort === "smasak") {
      const bord = Object.entries(m.rum.saker).filter(([n, p]) => n !== nyckel && !p.pa && !("vagg" in p) && receptAv(n).bord != null)
        .map(([n, p]) => ({ p, r: receptAv(n) })).sort((a, b) => b.r.bord - a.r.bord);
      for (const { p, r } of bord) {
        const g = pa(r.bord), [b, d] = p.r % 2 ? [r.yta[1], r.yta[0]] : r.yta;
        if (g && Math.abs(g.x + dx - p.x) <= b / 2 && Math.abs(g.z + dz - p.z) <= d / 2) return { x: g.x + dx, z: g.z + dz };
      }
    }
    const g = pa(0);
    return g && { x: g.x + dx, z: g.z + dz };
  }

  const genomskinlig = ({ object: { material }, uv }) => {
    const duk = material.map?.image;
    if (!uv || !duk?.getContext) return false;
    try {
      const { data } = duk.getContext("2d").getImageData(Math.floor(uv.x * (duk.width - 1)), Math.floor((1 - uv.y) * (duk.height - 1)), 1, 1);
      return data[3] < GENOMSKINLIG;
    } catch {
      return false;
    }
  };

  /** Nyckeln på det som syns under pekaren. */
  function under(x, y) {
    sikta(x, y);
    const synliga = [...saker.alla().map((o) => o.grupp), fast.fonster.grupp].filter((g) => g.visible);
    const forst = strale.intersectObjects(synliga, true).find((t) => !genomskinlig(t));
    let o = forst?.object;
    while (o && !o.userData.nyckel) o = o.parent;
    return o?.userData.nyckel ?? null;
  }

  function lyft(nyckel, x, y) {
    if (!m.lyft(nyckel).ok) return;
    const mitt = punktFor(m.rum, nyckel);
    sikta(x, y);
    drag.typ = "sak";
    if ("vagg" in mitt) {
      const p = paVagg();
      if (p?.vagg === mitt.vagg) Object.assign(drag, { vagg: p.vagg, dx: mitt.u - p.u, dz: mitt.y - p.y });
      return;
    }
    const sak = m.rum.saker[nyckel], g = pa(sak?.pa ? receptAv(sak.pa).bord ?? 0 : 0);
    if (g) Object.assign(drag, { dx: mitt.x - g.x, dz: mitt.z - g.z });
  }

  function flytta(x, y) {
    sikta(x, y);
    const p = punkt();
    if (p) m.till(p);
    vid.andrat();
  }

  function avslutaDrag(avbrots) {
    drag = null;
    vid.klar({ avbrots });
  }

  const nypAvstand = () => {
    const [a, b] = [...pekare.values()];
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  };

  function ner(e) {
    if (e.button > 0) return;
    pekare.set(e.pointerId, { x: e.clientX, y: e.clientY });
    fanga(e.pointerId);
    if (pekare.size === 2) {
      if (drag?.typ === "sak") m.avbryt();
      nyp = nypAvstand();
      return avslutaDrag(true);
    }
    if (pekare.size > 2) return;
    drag = { typ: null, nyckel: m.hall ? null : under(e.clientX, e.clientY), x: e.clientX, y: e.clientY, dx: 0, dz: 0 };
    if (!m.hall) return;
    drag.typ = "sak"; // tangentbordet höll i den: nu tar pekaren över
    flytta(e.clientX, e.clientY);
  }

  function ror(e) {
    const p = pekare.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    Object.assign(p, { x: e.clientX, y: e.clientY });
    if (pekare.size === 2) {
      const nu = nypAvstand();
      scen.zooma(nyp / nu);
      nyp = nu;
      return;
    }
    if (!drag) return;
    if (!drag.typ) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < DRAG_PX) return;
      if (drag.nyckel) lyft(drag.nyckel, drag.x, drag.y);
      drag.typ ??= "snurra";
    }
    if (drag.typ === "snurra") {
      scen.snurra(-dx * SNURR);
      scen.luta(dy * LUTA);
      return;
    }
    flytta(e.clientX, e.clientY);
    vid.overLadan(e.clientY);
  }

  function upp(e) {
    if (!pekare.delete(e.pointerId) || !drag) return;
    const { typ, nyckel } = drag, avbruten = e.type !== "pointerup";
    if (typ === "sak") {
      if (avbruten) m.avbryt();
      else if (vid.overLadan(e.clientY)) vid.svar(m.iLadan());
      else vid.svar(m.slapp());
    } else if (!typ && !avbruten) m.valj(nyckel);
    avslutaDrag(avbruten);
  }

  const hjul = (e) => {
    e.preventDefault();
    scen.zooma(Math.exp(Math.max(-HJUL_MAX, Math.min(HJUL_MAX, e.deltaY)) * HJUL));
  };

  /** Vänder rummet så att väggen syns, när saken har gått runt hörnet. */
  function visaVagg(vagg) {
    const { vinkel, lutning, avstand, zoom } = rumKamera.mal, bort = Math.cos(lutning) * avstand * zoom;
    if (vaggSyns(m.rum.matt, vagg, { x: Math.sin(vinkel) * bort, z: Math.cos(vinkel) * bort })) return;
    const rakt = (vagg * Math.PI) / 2 - vinkel, diff = Math.atan2(Math.sin(rakt), Math.cos(rakt));
    scen.snurra(diff - Math.sign(diff) * 0.7);
  }

  function pil([dx, dy]) {
    const { hall } = m;
    if ("vagg" in hall.punkt) {
      m.steg(dx, dy);
      visaVagg(m.hall.punkt.vagg);
      return;
    }
    const { vinkel } = rumKamera.mal, c = Math.cos(vinkel), s = Math.sin(vinkel);
    const [x, z] = Math.abs(c) >= Math.abs(s) ? [dx * Math.sign(c), dy * Math.sign(c)] : [dy * Math.sign(s), -dx * Math.sign(s)];
    m.steg(x + 0, z + 0);
  }

  /** Nästa sak i rummet, i ordning från vänster till höger på skärmen. */
  function nasta(steg) {
    const { saker: karta, fonster } = m.syns(), { vinkel } = rumKamera.mal;
    const hoger = (n) => {
      const o = n === "fonster" ? fast.fonster.grupp.position : saker.objekt(n)?.grupp.position ?? platsIRum(karta, n);
      return o.x * Math.cos(vinkel) - o.z * Math.sin(vinkel);
    };
    const alla = [...Object.keys(karta), ...(fonster ? ["fonster"] : [])].sort((a, b) => hoger(a) - hoger(b) || (a < b ? -1 : 1));
    if (!alla.length) return;
    const i = alla.indexOf(m.vald);
    m.valj(alla[i < 0 ? (steg > 0 ? 0 : alla.length - 1) : (i + steg + alla.length) % alla.length]);
    const plats = karta[m.vald] ?? fonster;
    if ("vagg" in plats) visaVagg(plats.vagg);
  }

  function tangent(e) {
    if (e.altKey || e.metaKey) return false;
    const hall = !!m.hall, { key } = e;
    if ((e.ctrlKey && key.toLowerCase() === "z") && !hall) vid.svar(m.angra());
    else if (e.ctrlKey) return false;
    else if (PILAR[key]) hall ? pil(PILAR[key]) : nasta(PILAR[key][0] || PILAR[key][1]);
    else if (key.toLowerCase() === "r") vid.svar(m.vrid());
    else if (key === "Delete" || key === "Backspace") {
      const nagot = hall || m.vald;
      vid.svar(m.iLadan());
      if (hall) avslutaDrag(false);
      return !!nagot;
    } else if (key === "Escape") {
      if (!hall && !m.vald) return false;
      if (hall) {
        m.avbryt();
        avslutaDrag(true);
      } else m.valj(null);
    } else if (key === "Enter" || key === " ") {
      if (hall) {
        // På rött står saken kvar i handen, så att eleven kan flytta den vidare.
        if (!m.hall.ok) vid.svar({ ok: false, text: "Den får inte plats där. Flytta den, eller tryck Escape för att avbryta." });
        else {
          vid.svar(m.slapp());
          avslutaDrag(false);
        }
      } else if (m.vald) m.lyft(m.vald);
      else return false;
    } else return false;
    vid.andrat();
    return true;
  }

  const lyssnar = { pointerdown: ner, pointermove: ror, pointerup: upp, pointercancel: upp, wheel: hjul };
  for (const [typ, fn] of Object.entries(lyssnar)) yta.addEventListener(typ, fn, { passive: false });
  // Tar webbläsaren över ett finger som började i lådan säger den det till lådans knapp, inte till rummet.
  const SLUT = ["pointerup", "pointercancel"];
  for (const typ of SLUT) document.addEventListener(typ, upp);

  return {
    tangent,
    get drar() { return drag?.typ === "sak"; },
    draUr(id, e) {
      const svar = m.taUr(id);
      vid.svar(svar);
      if (!svar.ok) return false;
      pekare.clear();
      pekare.set(e.pointerId, { x: e.clientX, y: e.clientY });
      fanga(e.pointerId);
      drag = { typ: "sak", nyckel: null, x: e.clientX, y: e.clientY, dx: 0, dz: 0 };
      flytta(e.clientX, e.clientY);
      return true;
    },
    tagUr(id) {
      const svar = m.taUr(id);
      vid.svar(svar);
      if (svar.ok && "vagg" in m.hall.punkt) visaVagg(m.hall.punkt.vagg);
      vid.andrat();
      return svar.ok;
    },
    stada() {
      for (const [typ, fn] of Object.entries(lyssnar)) yta.removeEventListener(typ, fn);
      for (const typ of SLUT) document.removeEventListener(typ, upp);
    },
  };
}

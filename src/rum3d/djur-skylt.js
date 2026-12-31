// ============================================================================
// Rummet i 3D (#1018): namnskyltarna över djuren. Vanlig text ovanpå 3D-bilden, så att de är skarpa och lika stora på Låg,
// Mellan och Hög, och inte kostar några ritanrop. De flyttas varje gång rummet ritas, till samma bild.
//
//   const skyltar = skapaSkyltar(scen, rang)       scen.el ska ligga i sidan. rang(nyckel) → 0 = viktigast
//   skyltar.visa(nyckel, grupp, text, hojd) → elementet     sitter `hojd` meter över gruppen och följer med den
//   skyltar.taBort(nyckel), skyltar.slapp()
//
// TRÄNGSEL. Där skyltarna hamnar på varandra syns bara några: lägst rang först, sedan den närmast kameran. En skylt som täcker
// mer än en fjärdedel av en som redan syns göms, och kommer tillbaka när det finns plats. Bara namnet göms, aldrig hjärtan.
// Inget byts förrän det har varit så en stund, så att skyltarna inte blinkar när djuren går förbi varandra. Det räknas när
// rummet ändå ritas (två gånger i sekunden när det vilar), så skyltarna håller aldrig rummet vaket.
//
// Bara för ögat: skärmläsaren får namnen i lådan, i raden för det valda och i "Tryck E".
// ============================================================================

const LUFT = 0.04;
const GRANS = 0.25; // så stor del av den minsta skylten får vara täckt
const RAKNA_MS = 250, DROJ_MS = 450;
const GOMD = "rum3d-gomd"; // inte hidden: ett gömt namn måste ha kvar sin storlek, annars ser det ut att få plats
const KVAR = 0.3; // meter: en skylt som syns räknas som lite närmare, så att två djur bredvid varandra inte turas om

const gomd = ({ namn }) => namn.classList.contains(GOMD);

/** Hamnar skyltarna för mycket på varandra? */
function krockar(a, b) {
  const x = Math.min(a.v + a.b, b.v + b.b) - Math.max(a.v, b.v), y = Math.min(a.t + a.h, b.t + b.h) - Math.max(a.t, b.t);
  return x > 0 && y > 0 && x * y > GRANS * Math.min(a.b * a.h, b.b * b.h);
}

export function skapaSkyltar(scen, rang = () => 0) {
  const { T, scen: varlden } = scen.tre;
  const alla = new Map(); // nyckel → { el, namn, grupp, hojd, sedan, … }     sedan = när skylten senast var som den ska
  let raknat = -Infinity;
  const lager = document.createElement("div"), p = new T.Vector3();
  lager.className = "rum3d-skyltar";
  lager.setAttribute("aria-hidden", "true");
  scen.el.parentNode.append(lager);

  function gom(s) {
    s.namn.classList.add(GOMD);
    s.sedan = -Infinity; // får den plats ska den synas direkt
  }

  function rakna(nu) {
    const { clientWidth: bredd, clientHeight: hojd } = lager, med = [], fria = [];
    for (const [nyckel, s] of alla) {
      if (s.el.hidden) continue;
      const { offsetWidth: b, offsetHeight: h } = s.namn;
      med.push(Object.assign(s, { b, h, v: s.x * bredd - b / 2, t: s.y * hojd - h, rang: rang(nyckel), nara: s.langt - (gomd(s) ? 0 : KVAR) }));
    }
    med.sort((a, b) => a.rang - b.rang || a.nara - b.nara);
    for (const s of med) {
      const fri = !fria.some((f) => krockar(f, s));
      if (fri) fria.push(s);
      if (fri !== gomd(s)) s.sedan = nu;
    }
    const byts = med.filter((s) => nu - s.sedan >= DROJ_MS);
    const byt = (s, dold) => Object.assign(s, { sedan: nu }).namn.classList.toggle(GOMD, dold);
    for (const s of byts) if (!fria.includes(s)) byt(s, true);
    // En skylt som ska fram väntar tills den som är i vägen är borta.
    for (const s of byts) if (fria.includes(s) && !med.some((a) => a !== s && !gomd(a) && krockar(a, s))) byt(s, false);
  }

  varlden.onAfterRender = (ritare, vad, kamera) => {
    for (const s of alla.values()) {
      const { el, grupp } = s;
      p.setFromMatrixPosition(grupp.matrixWorld).setY(p.y + s.hojd + LUFT);
      s.langt = p.distanceTo(kamera.position);
      p.project(kamera);
      s.x = (p.x + 1) / 2;
      s.y = (1 - p.y) / 2;
      el.hidden = !grupp.visible || p.z > 1; // bakom kameran
      if (el.hidden) gom(s);
      el.style.left = `${(s.x * 100).toFixed(2)}%`;
      el.style.top = `${(s.y * 100).toFixed(2)}%`;
      el.style.zIndex = Math.round((1 - p.z) * 1e5) + (el.children.length > 1 ? 1e6 : 0); // den närmaste överst, och hjärtan över allt
    }
    const nu = performance.now();
    if (nu - raknat < RAKNA_MS) return;
    raknat = nu;
    rakna(nu);
  };

  function taBort(nyckel) {
    alla.get(nyckel)?.el.remove();
    alla.delete(nyckel);
  }

  return {
    visa(nyckel, grupp, text, hojd) {
      let s = alla.get(nyckel);
      if (!s) {
        const el = document.createElement("div");
        el.className = "rum3d-skylt";
        el.hidden = true; // tills rummet har ritats
        const namn = document.createElement("span");
        el.append(namn);
        lager.append(el);
        gom((s = { el, namn }));
        alla.set(nyckel, s);
      }
      Object.assign(s, { grupp, hojd });
      if (s.namn.textContent !== text) s.namn.textContent = text;
      return s.el;
    },
    taBort,
    slapp() {
      varlden.onAfterRender = () => {};
      alla.clear();
      lager.remove();
    },
  };
}

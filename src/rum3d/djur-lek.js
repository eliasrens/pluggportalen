// ============================================================================
// Rummet i 3D (#1018): klappa. Mysterydjuren lägger sig på rygg och sprattlar, de andra gör ett skutt. Hjärtan stiger.
//
//   const lek = skapaLek({ lugnt, rad })     rad(nyckel) → { o, h, skylt } ur djur-liv.js, eller undefined
//   lek.klappa(nyckel, { rygg })     → false när djuret redan leker
//   lek.hjartan(nyckel, tecken)      bara hjärtan, efter mat
//   lek.leker(nyckel)                djuret ska stå still så länge
//   lek.stega(dt)                    → ska rummet ritas om?
//   lek.slapp()
//
// Hjärtan är text på namnskylten, så de kostar inga ritanrop. Med minskad rörelse står både djuret och hjärtat still, och hjärtat syns en stund.
// ============================================================================

const RYGG_S = 3.85, VAND_S = 0.55, SKUTT_S = 0.9; // samma tider som i 2D-rummet
const SKUTT = 0.2, SPRATTEL = 0.2;
const HJARTA_S = 1.8; // tills det sista hjärtat är borta: rörelsen i 65-rum-3d.css

export function skapaLek({ lugnt, rad }) {
  const lekar = new Map(); // nyckel → { t, langd, rygg }
  let hjartan = []; // { el, nyckel, t }

  function visaHjartan(nyckel, tecken = "💖") {
    const skylt = rad(nyckel)?.skylt;
    if (!skylt || hjartan.some((s) => s.nyckel === nyckel)) return;
    const el = document.createElement("div");
    el.className = "rum3d-hjartan";
    el.innerHTML = `<i>${tecken}</i>`.repeat(lugnt ? 1 : 3);
    skylt.append(el);
    hjartan.push({ el, nyckel, t: 0 });
  }

  /** Vrider kroppen runt sin mitt, så att ryggen hamnar mot golvet. */
  function lagg({ o: { kropp }, h }, vinkel, y = 0) {
    kropp.rotation.z = vinkel;
    kropp.position.set((h / 2) * Math.sin(vinkel), (h / 2) * (1 - Math.cos(vinkel)) + y, 0);
  }

  function stegaLek(nyckel, lekt, dt) {
    const r = rad(nyckel);
    lekt.t += dt;
    const { t, langd, rygg } = lekt, klar = t >= langd || !r;
    if (klar) lekar.delete(nyckel);
    if (!r) return;
    if (klar) lagg(r, 0);
    else if (rygg) {
      const upp = Math.min(1, t / VAND_S, (langd - t) / VAND_S);
      lagg(r, Math.PI * upp + (upp === 1 ? Math.sin(t * 13) * SPRATTEL : 0));
    } else lagg(r, 0, Math.abs(Math.sin((t / langd) * 2 * Math.PI)) * SKUTT);
  }

  return {
    klappa(nyckel, { rygg = false } = {}) {
      if (!rad(nyckel) || lekar.has(nyckel)) return false;
      if (!lugnt) lekar.set(nyckel, { t: 0, langd: rygg ? RYGG_S : SKUTT_S, rygg });
      visaHjartan(nyckel);
      return true;
    },
    hjartan: visaHjartan,
    leker: (nyckel) => lekar.has(nyckel),
    stega(dt) {
      const rita = lekar.size > 0;
      for (const [nyckel, lekt] of [...lekar]) stegaLek(nyckel, lekt, dt);
      for (const s of hjartan) if ((s.t += dt) >= HJARTA_S) s.el.remove();
      hjartan = hjartan.filter((s) => s.t < HJARTA_S);
      return rita;
    },
    slapp() {
      hjartan = [];
      lekar.clear();
    },
  };
}

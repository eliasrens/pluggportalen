// ============================================================================
// Rummet i 3D (#1018): klappa. Mysterydjuren lägger sig på rygg och sprattlar, de andra gör ett skutt. Hjärtan stiger.
//
//   const lek = skapaLek({ scen, lugnt, rad })     rad(nyckel) → { o, h, djur } ur djur-liv.js, eller undefined
//   lek.klappa(nyckel, { rygg })     → false när djuret redan leker
//   lek.hjartan(nyckel, tecken)      bara hjärtan, efter mat
//   lek.leker(nyckel)                djuret ska stå still så länge
//   lek.stega(dt)                    → ska rummet ritas om?
//   lek.slapp()
//
// Med minskad rörelse står både djuret och hjärtat still, och hjärtat syns en stund.
// ============================================================================

const RYGG_S = 3.85, VAND_S = 0.55, SKUTT_S = 0.9; // samma tider som i 2D-rummet
const SKUTT = 0.2, SPRATTEL = 0.2;
const HJARTA_S = 1.3, STILLA_S = 1.6, HJARTA = 0.24, STIGER = 0.5, MELLAN_S = 0.22;
const PX = 64;

export function skapaLek({ scen, lugnt, rad }) {
  const { T } = scen.tre;
  const lekar = new Map(); // nyckel → { t, langd, rygg }
  const bilder = new Map(); // tecken → material
  let hjartan = []; // { sprite, nyckel, t, i }

  function material(tecken) {
    if (!bilder.has(tecken)) {
      const duk = document.createElement("canvas");
      duk.width = duk.height = PX;
      const g = duk.getContext("2d");
      g.font = `${PX * 0.75}px system-ui, "Noto Color Emoji", sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(tecken, PX / 2, PX / 2 + 3);
      const map = new T.CanvasTexture(duk);
      map.colorSpace = T.SRGBColorSpace;
      bilder.set(tecken, new T.SpriteMaterial({ map, depthWrite: false }));
    }
    return bilder.get(tecken);
  }

  function visaHjartan(nyckel, tecken = "💖") {
    if (!rad(nyckel) || hjartan.some((s) => s.nyckel === nyckel)) return;
    for (let i = 0; i < (lugnt ? 1 : 3); i++) {
      const sprite = new T.Sprite(material(tecken));
      sprite.scale.setScalar(HJARTA);
      sprite.renderOrder = 4;
      sprite.visible = false;
      hjartan.push({ sprite, nyckel, t: -i * MELLAN_S, i: lugnt ? 1 : i });
    }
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
      let rita = lekar.size > 0;
      for (const [nyckel, lekt] of [...lekar]) stegaLek(nyckel, lekt, dt);
      for (const s of hjartan) {
        const r = rad(s.nyckel);
        s.t += dt;
        const andel = s.t / (lugnt ? STILLA_S : HJARTA_S), syns = !!r && andel >= 0 && andel < 1;
        if (syns !== s.sprite.visible || (syns && !lugnt)) rita = true;
        s.sprite.visible = syns;
        s.borta = !r || andel >= 1;
        if (s.borta) s.sprite.removeFromParent();
        if (!syns) continue;
        if (s.sprite.parent !== r.o.grupp) r.o.grupp.add(s.sprite);
        const upp = lugnt ? 0.3 : andel;
        s.sprite.position.set((s.i - 1) * 0.2, r.djur.matt.hojd + 0.3 + upp * STIGER, 0.05);
        s.sprite.scale.setScalar(HJARTA * (lugnt ? 1.2 : Math.min(1, andel * 6, (1 - andel) * 4)));
      }
      hjartan = hjartan.filter((s) => !s.borta);
      return rita;
    },
    slapp() {
      for (const { sprite } of hjartan) sprite.removeFromParent();
      for (const m of bilder.values()) {
        m.map.dispose();
        m.dispose();
      }
      hjartan = [];
      lekar.clear();
    },
  };
}

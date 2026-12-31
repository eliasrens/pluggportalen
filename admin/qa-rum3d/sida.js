// Körs i sidan före appen (#1013): räknar ritanrop och bildrutor, och spelar rummet som en elev. Rör inget i src/.
// Scenen hittas genom att three säger till före varje bild (Scene.onBeforeRender).
//   __m.start(), __m.stopp()       spela in, och svaret i siffror
//   __m.snurra(ms) dra(ms, var) ryck(ms, var) ga(ms) trippa(ms) tappa() dorrar(n, stopp) hacka(n, ms) vila(ms)   Promise. Ett steg per bildruta
//   __m.gaIn(ms) kvall(spel, ms)   trycker på knappen medan rummet rör sig, så att hacket kommer med
//   __m.rutt                       vägen figuren går i ga (rutt.mjs)
//   __m.lage()                     kort, nivå, dukens storlek, reservrutan, saker, minne
//   __m.kostar()                   ms per bild: rita och vänta på grafikkortet
(() => {
  const m = window.__m = { reserv: 0, nivabyten: [], fel: [], tappade: 0 };
  addEventListener("error", (e) => m.fel.push(e.message));
  addEventListener("unhandledrejection", (e) => m.fel.push(String(e.reason?.message ?? e.reason)));

  // --- Ritanrop: duken på skärmen och allt annat (skuggans yta) för sig.
  // En bild börjar när three säger till. Byter duken storlek ritas bilden om i samma bildruta: det är två bilder.
  let skarm = 0, skugga = 0, bilder = [];
  const nyBild = () => {
    if (skarm || skugga) bilder.push([skarm, skugga]);
    skarm = skugga = 0;
  };
  const G = WebGL2RenderingContext.prototype, ytor = new WeakMap(), sedda = new WeakSet(), dukar = []; // svaga: mätaren får inte hålla kvar minne
  const bind = G.bindFramebuffer;
  G.bindFramebuffer = function (mal, yta) {
    if (mal !== this.READ_FRAMEBUFFER) ytor.set(this, yta);
    return bind.call(this, mal, yta);
  };
  let tyst = false; // kostar() ritar extra bilder som inte ska räknas
  for (const namn of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
    const rita = G[namn];
    G[namn] = function (...a) {
      if (!tyst) ytor.get(this) ? skugga++ : skarm++;
      return rita.apply(this, a);
    };
  }
  const hamta = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (typ, ...a) {
    const gl = hamta.call(this, typ, ...a);
    if (gl && String(typ).startsWith("webgl") && !sedda.has(gl)) {
      sedda.add(gl);
      dukar.push(new WeakRef(gl));
      this.addEventListener("webglcontextlost", () => { if (this.isConnected) m.tappade++; });
    }
    return gl;
  };

  import("/src/vendor/three/three.module.min.js").then((T) => {
    m.T = T;
    T.Scene.prototype.onBeforeRender = (r, scen, kamera) => {
      if (!tyst) nyBild();
      Object.assign(m, { r, scen, kamera });
    };
  });

  // --- Bildrutor: tiden, vad som ritades, och hur länge sidans egen kod höll på.
  let rutor = null, arbete = 0;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (fn) => raf((t) => {
    const fran = performance.now();
    fn(t);
    arbete += performance.now() - fran;
  });
  let nivaNu = null;
  raf(function tick(t) {
    raf(tick);
    nyBild();
    if (rutor) rutor.push({ t, bilder, arbete });
    bilder = [];
    arbete = 0;
    const niva = sessionStorage.getItem("pp:rum3d:niva");
    if (niva !== nivaNu) {
      if (rutor) m.nivabyten.push(niva);
      nivaNu = niva;
    }
    const finns = !!document.querySelector(".rum3d-reserv");
    if (finns && !m.varReserv) m.reserv++;
    m.varReserv = finns;
  });
  m.start = () => { rutor = []; };
  m.stopp = () => {
    const svar = window.__rakna(rutor.slice(1));
    rutor = null;
    return svar;
  };

  // --- Läget
  const yta = () => document.querySelector(".rum3d-yta");
  const saker = () => {
    const ut = new Map();
    m.scen?.traverse((o) => { if (o.userData.nyckel && o.children.length) ut.set(o.userData.nyckel, o); });
    return ut;
  };
  m.lage = () => {
    const duk = yta()?.querySelector("canvas"), gl = m.r?.getContext(), info = gl?.getExtension("WEBGL_debug_renderer_info");
    const niva = sessionStorage.getItem("pp:rum3d:niva"), nycklar = [...saker().keys()].filter((n) => !["fonster", "dorr", "dorr-nasta"].includes(n));
    if (info && !gl.isContextLost()) m.kort = gl.getParameter(info.UNMASKED_RENDERER_WEBGL); // en stängd scen svarar inte
    return {
      kort: m.kort, prov: gl?.getContextAttributes()?.antialias ? gl.getParameter(gl.SAMPLES) : 0,
      niva: niva === null ? 1 : Number(niva), duk: duk ? [duk.width, duk.height] : null, yta: yta() ? [yta().clientWidth, yta().clientHeight] : null,
      reserv: m.reserv, reservNu: document.querySelector(".rum3d-reserv")?.textContent ?? null, langsam: sessionStorage.getItem("pp:rum3d:langsam"),
      skarpa: sessionStorage.getItem("pp:rum3d:skarpa"), nivabyten: m.nivabyten, tappade: m.tappade, fel: m.fel,
      saker: nycklar.filter((n) => !n.startsWith("djur:")).length, djur: nycklar.filter((n) => n.startsWith("djur:")).length,
      former: m.r?.info.memory.geometries, bilder: m.r?.info.memory.textures, trianglar: m.r?.info.render.triangles,
      ljus: m.scen?.children.filter((o) => o.isPointLight && o.visible && o.intensity > 0).length,
      oppnaKort: dukar.filter((g) => g.deref()?.isContextLost() === false).length,
    };
  };
  m.kostar = (ganger = 12) => {
    const gl = m.r.getContext(), punkt = new Uint8Array(4), tider = [];
    tyst = true;
    for (let i = 0; i < ganger; i++) {
      const fran = performance.now();
      m.r.render(m.scen, m.kamera);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punkt);
      tider.push(performance.now() - fran);
    }
    tyst = false;
    return tider.sort((a, b) => a - b)[ganger >> 1];
  };

  // --- Spelaren
  const varjeRuta = (ms, fn) => new Promise((klar) => {
    const fran = performance.now();
    requestAnimationFrame(function steg() {
      const t = performance.now() - fran;
      if (t >= ms || fn(t) === false) return klar(t);
      requestAnimationFrame(steg);
    });
  });
  const vanta = (ms) => new Promise((r) => { setTimeout(r, ms); });
  m.vila = vanta;
  const pekare = (typ, x, y) => yta()?.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: 77, pointerType: "mouse", button: typ === "pointermove" ? -1 : 0, clientX: x, clientY: y }));
  const tangenter = new Set();
  function tangent(key, ner) {
    if (tangenter.has(key) === ner) return;
    tangenter[ner ? "add" : "delete"](key);
    yta()?.dispatchEvent(new KeyboardEvent(ner ? "keydown" : "keyup", { key, code: key, bubbles: true, cancelable: true }));
  }
  const slapp = () => { for (const k of [...tangenter]) tangent(k, false); };

  /** Snurrar kameran tills tiden är ute, eller tills `klar()`. */
  m.snurra = async (ms, klar = () => false) => {
    pekare("pointerdown", 20, 120); // himlen uppe till vänster
    await varjeRuta(ms, (t) => { pekare("pointermove", 20 + t * 0.12, 120 + 40 * Math.sin(t / 900)); return !klar(); });
    pekare("pointerup", 20, 120);
  };

  /** Snurrar lite, väntar, snurrar lite: kameran hinner stanna emellan. */
  m.ryck = async (ms, mellan) => {
    let forra = -Infinity, x = 20;
    pekare("pointerdown", x, 120);
    await varjeRuta(ms, (t) => {
      if (t - forra < mellan) return;
      forra = t;
      pekare("pointermove", (x += 7), 120);
    });
    pekare("pointerup", x, 120);
  };

  const hack = (ms) => { for (const slut = performance.now() + ms; performance.now() < slut;); };
  /** Datorn har annat för sig: `antal` långa stopp medan rummet snurrar. */
  m.hacka = async (antal, ms) => {
    for (let i = 0; i < antal; i++) {
      hack(ms);
      await m.snurra(1500);
    }
  };

  /** Drar en möbel runt på golvet. var = ms mellan musens steg, 0 = varje bildruta. */
  m.dra = async (ms, mellan = 0) => {
    const { T } = m, stralen = new T.Raycaster(), r = yta().getBoundingClientRect(), alla = saker();
    const px = (v) => ({ x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height });
    let start = null;
    for (const nyckel of ["soffa", "fatolj", "matbord", "sittpuff", "stol", "krukvaxt", "nattduksbord", "kylskap", "byra", ...alla.keys()]) {
      const o = alla.get(nyckel);
      if (!o || Math.abs(o.position.y) > 0.01) continue;
      const v = new T.Box3().setFromObject(o).getCenter(new T.Vector3()).project(m.kamera);
      stralen.setFromCamera(v, m.kamera);
      let traff = stralen.intersectObjects([...alla.values()].filter((g) => g.visible), true)[0]?.object;
      while (traff && !traff.userData.nyckel) traff = traff.parent;
      if (traff !== o) continue;
      start = { nyckel, ...px(v), fran: o.position.clone() };
      break;
    }
    if (!start) throw new Error("ingen möbel att dra");
    pekare("pointerdown", start.x, start.y);
    let forra = -Infinity, flyttad = 0;
    const o = alla.get(start.nyckel);
    await varjeRuta(ms, (t) => {
      if (t - forra < mellan) return;
      forra = t;
      pekare("pointermove", start.x + 170 * Math.sin(t / 700), start.y + 70 * Math.sin(t / 450) + 8);
      flyttad = Math.max(flyttad, o.position.distanceTo(start.fran));
    });
    pekare("pointercancel", start.x, start.y); // tillbaka där den stod: varje mätning har samma rum
    if (flyttad < 0.4) throw new Error(`möbeln ${start.nyckel} följde inte med`);
    return start.nyckel;
  };

  /** Hållet kameran tittar åt. Det är figurens håll när den inte svänger. */
  const hall = () => {
    const v = m.kamera.getWorldDirection(new m.T.Vector3());
    return Math.atan2(v.z, v.x);
  };
  function figuren() {
    let p = null;
    m.scen.traverse((o) => {
      if (o.name.startsWith("figur:")) p = o.position; // i 3D (src/figur3d/figur3d.js)
      else if (o.isMesh && o.renderOrder === 4) p ??= o.parent.position; // platt
    });
    if (!p) throw new Error("ingen figur i rummet att styra");
    return p;
  }

  /** Håller ner pilarna så som guiden säger, en bildruta i taget. Slutar när `medan()` blir falskt. */
  async function folj(guide, ms, medan = () => true) {
    const figur = figuren();
    let forra = null;
    await varjeRuta(ms, (t) => {
      if (!medan()) return false;
      const { upp, sida } = guide.steg(figur, hall(), forra === null ? 0 : Math.min(0.1, (t - forra) / 1000));
      forra = t;
      tangent("ArrowUp", upp);
      tangent("ArrowRight", sida > 0);
      tangent("ArrowLeft", sida < 0);
    });
    slapp();
  }

  /** Går rutten runt, och fortsätter där den slutade förra gången. @returns {{meter, framme, fast}} */
  let rutten = null;
  m.ga = async (ms) => {
    if (!m.rutt?.length) throw new Error("figuren har ingen rutt att gå: golvet är fullt");
    rutten ??= window.__guide(m.rutt);
    rutten.borja();
    await folj(rutten, ms);
    const { meter, framme, fast } = rutten;
    return { meter, framme, fast };
  };

  /** Går in i rummet medan kameran snurrar, och går sedan `ms`. Allt från klicket är med. */
  m.gaIn = async (ms) => {
    setTimeout(() => document.querySelector(".rum3d-gain").click(), 700);
    await m.snurra(20000, () => !!document.querySelector(".rum3d-inne"));
    return m.ga(ms);
  };
  /** Trycker på Kväll efter en sekund, medan rummet rör sig. */
  m.kvall = (spel, ms) => {
    setTimeout(() => document.querySelector(".rum3d-vy [aria-label='Kväll']").click(), 1000);
    return m[spel](ms);
  };

  /** Webbläsaren tappar WebGL. @returns {boolean} går eleven i samma rum igen inom fem sekunder? */
  m.tappa = async () => {
    const fore = m.r, antal = m.lage().saker;
    fore.getContext().getExtension("WEBGL_lose_context").loseContext();
    await varjeRuta(5000, () => {});
    return m.r !== fore && m.lage().saker === antal && !!document.querySelector(".rum3d-inne");
  };

  /** Ett kort steg i taget, som en försiktig elev. */
  m.trippa = (ms) => varjeRuta(ms, (t) => {
    const nu = t % 420;
    tangent(t % 8000 < 4000 ? "ArrowUp" : "ArrowDown", nu < 60);
    tangent(t % 8000 < 4000 ? "ArrowDown" : "ArrowUp", false);
  }).then(slapp);

  const rummet = () => [...document.querySelectorAll(".rum3d-rum")].findIndex((k) => k.getAttribute("aria-pressed") === "true");

  /**
   * Går genom dörren `antal` gånger, fram och tillbaka mellan rum 1 och rum 2. `stopp` = ms som datorn hänger sig i varje
   * byte. Figuren vänder eller går hela tiden, så det finns inga pauser och samma gränser gäller som i de andra momenten.
   */
  m.dorrar = async (antal, stopp = 0) => {
    let gjorda = 0;
    if (rummet() === 0) document.querySelectorAll(".rum3d-rum")[1].click(); // in i rum 2, precis innanför dörren mellan rummen
    await varjeRuta(100, () => {});
    for (; gjorda < antal; gjorda++) {
      const fran = rummet(), { x, z } = saker().get(fran === 0 ? "dorr-nasta" : "dorr").position;
      await folj(window.__guide([{ x, z }]), 15000, () => rummet() === fran);
      if (rummet() === fran || document.querySelector(".rum3d-reserv")) return gjorda;
      await varjeRuta(17, () => {}); // tangenterna är uppe en bildruta: annars räknar rummet dem som samma steg genom dörren
      if (stopp) hack(stopp);
    }
    return gjorda;
  };
})();

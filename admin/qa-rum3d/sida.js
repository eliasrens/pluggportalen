// Körs i sidan före appen (#1013): räknar ritanrop och bildrutor, och spelar rummet som en elev. Rör inget i src/.
// Scenen hittas genom att three säger till före varje bild (Scene.onBeforeRender).
//   __m.start(), __m.stopp()       spela in, och svaret i siffror
//   __m.snurra(ms) dra(ms, var) ryck(ms, var) ga(ms) trippa(ms) tappa() dorrar(n, stopp) hacka(n, ms) vila(ms)   Promise. Ett steg per bildruta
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
    const alla = rutor.slice(1), tider = alla.map((r) => r.t), ritat = alla.flatMap((r) => r.bilder);
    rutor = null;
    const slut = tider.at(-1), ms = slut - tider[0], storst = (tal) => tal.reduce((a, b) => Math.max(a, b), 0);
    // Sämsta sekund: den sekund, var den än börjar, som har minst antal bildrutor.
    let samst = Infinity, j = 0;
    for (let i = 0; i < tider.length && tider[i] + 1000 <= slut + 1; i++) {
      while (j < tider.length && tider[j] < tider[i] + 999.5) j++;
      samst = Math.min(samst, j - i);
    }
    const luckor = tider.slice(1).map((t, i) => t - tider[i]);
    return {
      sek: ms / 1000, medel: ((tider.length - 1) * 1000) / ms, samst: samst === Infinity ? null : samst, langst: storst(luckor),
      over40: luckor.filter((l) => l > 40).length, ritade: (alla.filter((r) => r.bilder.length).length * 1000) / ms,
      anrop: storst(ritat.map((b) => b[0])), totalt: storst(ritat.map((b) => b[0] + b[1])),
      kod: alla.reduce((summa, r) => summa + r.arbete, 0) / alla.length, kodMax: storst(alla.map((r) => r.arbete)),
    };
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

  m.snurra = async (ms) => {
    pekare("pointerdown", 20, 120); // himlen uppe till vänster
    await varjeRuta(ms, (t) => { pekare("pointermove", 20 + t * 0.12, 120 + 40 * Math.sin(t / 900)); });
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
    m.scen.traverse((o) => { if (o.isMesh && o.renderOrder === 4) p = o.parent.position; });
    return p;
  }

  /** Går runt hela tiden: framåt, en sväng då och då, och runt när något är i vägen. Stannar i rummet. */
  m.ga = async (ms) => {
    let forra = null, senast = 0, svang = 0, sida = "ArrowLeft", stracka = 0, motDorr = false;
    await varjeRuta(ms, (t) => {
      if (t - senast > (motDorr ? 100 : 250)) {
        const p = figuren(), nu = { x: p.x, z: p.z }, langd = forra ? Math.hypot(nu.x - forra.x, nu.z - forra.z) : 1;
        stracka += forra ? langd : 0;
        [forra, senast] = [nu, t];
        // Vänder i god tid före en dörr: annars mäts ett annat rum.
        motDorr = ["dorr", "dorr-nasta"].some((n) => {
          const d = saker().get(n)?.position, bort = d ? Math.hypot(d.x - p.x, d.z - p.z) : Infinity;
          return d?.lengthSq() > 0 && bort < 2 && Math.cos(Math.atan2(d.z - p.z, d.x - p.x) - hall()) > 0.2;
        });
        if (langd < 0.2 || motDorr) svang = t + 700;
        else if (Math.floor(t / 250) % 11 === 0) {
          svang = t + 350;
          sida = sida === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
        }
      }
      tangent("ArrowUp", !motDorr);
      tangent(sida, t < svang);
      tangent(sida === "ArrowLeft" ? "ArrowRight" : "ArrowLeft", false);
    });
    slapp();
    return Math.round(stracka);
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

  /** Går genom dörren `antal` gånger, fram och tillbaka mellan rum 1 och rum 2. `stopp` = ms som datorn hänger sig i varje byte. */
  m.dorrar = async (antal, stopp = 0) => {
    let gjorda = 0;
    if (rummet() === 0) document.querySelectorAll(".rum3d-rum")[1].click(); // in i rum 2, precis innanför dörren mellan rummen
    await varjeRuta(500, () => {});
    for (; gjorda < antal; gjorda++) {
      const fran = rummet(), namn = fran === 0 ? "dorr-nasta" : "dorr";
      for (let forsok = 0; rummet() === fran; forsok++) {
        if (forsok > 12 || document.querySelector(".rum3d-reserv")) return gjorda;
        const dorr = saker().get(namn).position, p = figuren();
        const fel = Math.atan2(dorr.z - p.z, dorr.x - p.x) - hall(), snett = Math.atan2(Math.sin(fel), Math.cos(fel));
        if (Math.abs(snett) > 0.12) {
          const k = snett > 0 ? "ArrowRight" : "ArrowLeft";
          tangent(k, true);
          await varjeRuta((Math.abs(snett) / 2.4) * 1000, () => {});
          tangent(k, false);
          await varjeRuta(750, () => {}); // kameran hinner ikapp
          continue;
        }
        tangent("ArrowUp", true);
        await varjeRuta(1500, () => rummet() === fran);
        slapp();
        if (stopp && rummet() !== fran) hack(stopp);
      }
      await varjeRuta(200, () => {});
    }
    return gjorda;
  };
})();

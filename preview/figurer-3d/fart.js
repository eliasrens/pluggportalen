// Fartprovet och minnesprovet (#1039), på provsidans egen WebGL-duk. Resultatet står i docs/FIGURER-3D.md.
//
//   await window.matFart({ antal, figur, enkel, klader, sekunder })   klader = "tunga", "blandat" eller en lista. Är figurerna flera väljs de som i blandning()
//   await window.matMinne(50)                                skapar och tar bort figurer i rad
//   window.grafikkort()                                      kortet, eller SwiftShader när processorn ritar
//   window.blandning(nr)                                     en figur med fem plagg, samma för samma nummer

/** Det tyngsta på varje plats. */
export const TUNGA = ["jul-luciakrona", "jul-tomteskagg", "fjaderboa", "blomma", "cape"];

/** Slumptal 0–1 som blir likadana varje gång. */
function slump(fro) {
  let s = fro * 7919 + 13;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}

export function byggProv({ T, renderer, scen, skapaFigur, FIGURER, plats }) {
  const gl = renderer.getContext(), ids = Object.keys(FIGURER), perPlats = Object.groupBy(Object.keys(plats), (id) => plats[id]);
  const nu = () => performance.now(), ram = () => new Promise((klar) => requestAnimationFrame(klar));
  /** Väntar tills kortet har ritat klart: en bildpunkt måste läsas tillbaka. */
  const vanta = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const andel = (tal, a) => Number([...tal].sort((x, y) => x - y)[Math.min(tal.length - 1, Math.floor(a * tal.length))].toFixed(2));

  function blandning(nr) {
    const r = slump(nr);
    r();
    const ur = (lista) => lista[Math.floor(r() * lista.length)];
    return { figur: ur(ids), klader: Object.values(perPlats).map(ur) };
  }

  function grafikkort() {
    const i = gl.getExtension("WEBGL_debug_renderer_info");
    return i ? gl.getParameter(i.UNMASKED_RENDERER_WEBGL) : "okänt";
  }

  /** Alla figurer går samtidigt, i rader. Bildens tid är processorns arbete och kortets, uppmätt utan skärmens takt. `samstaSekunden` = medeltiden under den sämsta sekunden. */
  async function matFart({ antal = 1, figur = "fox", enkel = false, klader = "tunga", sekunder = 2, bredd = 1280, hojd = 720 } = {}) {
    const varld = new T.Scene(), sida = Math.ceil(Math.sqrt(antal)), kamera = new T.PerspectiveCamera(35, bredd / hojd, 0.5, 60);
    varld.add(...scen.children.filter((o) => o.isLight).map((l) => l.clone()));
    kamera.position.set(0, 1.4 + sida * 0.7, 3.2 + sida * 1.7);
    kamera.lookAt(0, 0.6, 0);
    const figurer = [], skapa = [];
    for (let i = 0; i < antal; i++) {
      const b = blandning(i + 1), start = nu();
      const f = skapaFigur(T, { ...FIGURER[antal === 1 ? figur : b.figur], avatarItems: klader === "tunga" ? TUNGA : klader === "blandat" ? b.klader : klader, rorelse: "ga", enkel });
      const { visas, saknas } = await f.klar;
      if (!visas) throw new Error(`saknas: ${saknas}`);
      skapa.push(nu() - start);
      f.grupp.position.set(((i % sida) - (sida - 1) / 2) * 1.3, 0, (Math.floor(i / sida) - (sida - 1) / 2) * 1.3);
      varld.add(f.grupp);
      figurer.push(f);
    }
    renderer.setSize(bredd, hojd, false);
    const hela = [], processor = [], perSekund = [];
    for (let i = -10, sekund = [], tid = 0; perSekund.length < sekunder; i++) { // de tio första värmer upp
      if (i % 20 === 0) await ram();
      const start = nu();
      for (const f of figurer) f.stega(1 / 60);
      renderer.render(varld, kamera);
      const skickat = nu();
      vanta();
      if (i < 0) continue;
      const ms = nu() - start;
      hela.push(ms);
      processor.push(skickat - start);
      sekund.push(ms);
      tid += ms;
      if (tid < 1000) continue;
      perSekund.push(tid / sekund.length);
      sekund = [];
      tid = 0;
    }
    const { calls, triangles } = renderer.info.render;
    const ut = {
      antal, enkel, bilder: hela.length, medel: Number((hela.reduce((a, b) => a + b) / hela.length).toFixed(2)), samstaSekunden: andel(perSekund, 1),
      ms: andel(hela, 0.5), ms95: andel(hela, 0.95), processor: andel(processor, 0.5), ritanrop: calls, trianglar: triangles,
      skapaForsta: andel(skapa.slice(0, 1), 0), skapa: antal > 1 ? andel(skapa.slice(1), 0.5) : null,
    };
    for (const f of figurer) f.slapp();
    return ut;
  }

  /** Före, som mest och efter: antal geometrier och bilder som renderer.info räknar till. */
  async function matMinne(antal = 50) {
    const varld = new T.Scene(), kamera = new T.PerspectiveCamera(35, 1, 0.5, 60), lage = () => ({ geometrier: renderer.info.memory.geometries, bilder: renderer.info.memory.textures });
    varld.add(...scen.children.filter((o) => o.isLight).map((l) => l.clone()));
    kamera.position.set(0, 1, 5);
    renderer.setSize(200, 200, false);
    const fore = lage();
    let mest = fore, program = 0;
    for (let i = 1; i <= antal; i++) {
      const { figur, klader } = blandning(i), f = skapaFigur(T, { ...FIGURER[figur], avatarItems: klader, enkel: i % 2 === 0 });
      varld.add(f.grupp);
      await f.klar;
      f.stega(0.1);
      renderer.render(varld, kamera);
      if (lage().geometrier > mest.geometrier) mest = lage();
      program = Math.max(program, renderer.info.programs.length);
      f.slapp();
    }
    return { antal, fore, mest, efter: lage(), program, kvarIScenen: varld.children.filter((o) => !o.isLight).length };
  }

  return { blandning, grafikkort, matFart, matMinne };
}

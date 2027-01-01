// Vad mätningen kom fram till (#1013), ur talen från qa-rum3d-matning.mjs. Ren: ingen webbläsare, inga filer.
//   rapport({ laster, rader, minne, brister }) → { text, kod }   kod: 0 = allt mätt och nått, 1 = något missat, 3 = ofullständig
// Bara fall som mättes klart medan datorn var lugn räknas. "KLARAT" står först när alla fall är med.
export const MAL = { medel: 40, samst: 25, anrop: 120 }; // anrop med skuggan
// Gången: syns = så stor del av möbleringens ritanrop ska den komma upp i, annars såg figuren bara en vägg. Rutten ger över 95 %.
// vanlig, litet och rad = meter i sekunden. Längs raden vänder figuren på stället i var ände. I det lilla rummet med 40 saker finns bara 0,8 kvadratmeter golv att gå på.
export const GANG = { syns: 0.7, vanlig: 1.2, litet: 0.35, rad: 1 };
export const ALLA = ["40", "rad", "besok", "vakt", "stilla", "60", "litet", "litet60", "lag", "hog", "seg", "minne"];
export const HOG_LAST = 15; // procent av datorn
export const tal = (v, d = 0) => (v == null ? "–" : v.toFixed(d).replace(".", ","));

const stord = (l) => Math.max(l.upptaget, l.under) > HOG_LAST;
const visaLast = (l) => `${tal(l.upptaget, 1)} % före${l.mest.length ? ` (${l.mest.join(", ")})` : ""}, som mest ${tal(l.under, 1)} % från andra program under tiden, ${tal(l.minuter, 1)} min${stord(l) ? ". HÖG LAST, räknas inte" : ""}${l.klar ? "" : ". AVBRUTET"}`;

export function rapport({ laster, rader, minne, brister }) {
  const ut = [], godkanda = new Set(laster.filter((l) => l.klar && !stord(l)).map((l) => l.nyckel)), saknas = ALLA.filter((f) => !godkanda.has(f));
  ut.push(`\nDatorns last enligt top, i procent av ${laster.find((l) => l.karnor)?.karnor ?? "?"} kärnor:`, ...laster.map((l) => `- ${l.nyckel}: ${visaLast(l)}`));
  ut.push("\nTid att rita en bild, vänta på kortet (25 ms är 40 bilder/s):");
  for (const r of rader) if (r.kostarDag) ut.push(`- ${r.fall}: ${tal(r.kostarDag, 1)} ms i möbleringen på dagen, ${tal(r.kostarKvall, 1)} ms på kvällen`);
  const stilla = rader.find((r) => r.moment === "stilla");
  if (stilla?.arbete) ut.push(`Stilla: ${tal(stilla.medel, 1)} bilder ritas per sekund, sidan arbetar ${tal(stilla.arbete * 100, 1)} % av tiden`);
  if (minne.length) ut.push(`\nMinne, öppning 1 till ${minne.length}:`, ...minne.map((x, i) => `- ${i + 1}: ${x.saker} saker, ${x.former} former, ${x.bilder} bilder, ${x.oppnaKort} WebGL-yta, ${tal(x.mb, 1)} MB`));

  const mal = rader.filter((r) => r.mal && godkanda.has(r.nyckel));
  if (mal.length) {
    const minst = (n) => mal.reduce((a, b) => (b[n] < a[n] ? b : a)), mest = (n) => mal.reduce((a, b) => (b[n] > a[n] ? b : a));
    const rad = (text, r, v, ok) => ut.push(`- ${ok ? (saknas.length ? "inte avgjort" : "KLARAT") : "MISSAT"}: ${text}: ${v} (${r.fall}, ${r.moment})`);
    ut.push("\nMålen med 40 saker, sämsta värdet av alla moment som räknas:");
    rad(`medel minst ${MAL.medel} bilder/s`, minst("medel"), tal(minst("medel").medel, 1), minst("medel").medel >= MAL.medel);
    rad(`aldrig under ${MAL.samst}, sämsta sekund`, minst("samst"), minst("samst").samst, minst("samst").samst >= MAL.samst);
    rad(`högst ${MAL.anrop} ritanrop, med skuggan`, mest("totalt"), mest("totalt").totalt, mest("totalt").totalt <= MAL.anrop);
    ut.push(`- Längsta uppehåll: ${tal(mest("langst").langst)} ms (${mest("langst").fall}, ${mest("langst").moment})`);
  }

  // Ett avbrutet fall är alltid en brist. Annars räknas bristerna bara när datorn var lugn.
  const stort = (b) => laster.some((l) => l.nyckel === b.nyckel && l.klar && stord(l)), raknas = brister.filter((b) => !stort(b)), stords = brister.filter(stort);
  const lista = (rubrik, vilka) => { if (vilka.length) ut.push(`\n${rubrik}:`, ...vilka.map((b) => `- ${b.text}`)); };
  lista("BRISTER", raknas);
  lista("Brister vid hög last, räknas inte", stords);
  if (!raknas.length) ut.push("\nInga brister i de fall som räknas.");
  if (saknas.length) ut.push(`\nOFULLSTÄNDIG: ${godkanda.size} av ${ALLA.length} fall mättes klart vid låg last. Saknas: ${saknas.join(", ")}`);
  return { text: ut.join("\n"), kod: raknas.length ? 1 : saknas.length ? 3 : 0 };
}

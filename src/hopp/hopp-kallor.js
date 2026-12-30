// ============================================================================
// Havshoppet (#967): frågekällorna. Ingen DOM, ingen Firebase; testas i Node
// (test/hopp-kallor.test.js). Samma form varifrån frågorna än kommer:
//
//   next()        → { text, alternativ: [{ text, ratt }], forklaring? }
//                   alternativ = 2–4 st i blandad ordning, exakt ett rätt
//   missad(fraga) eleven svarade fel på frågan
//   flest         så många alternativ har den fråga som har flest
//   lika          sant när alla frågor är lika höga på skärmen och har lika många alternativ
//
// ORDNINGEN: dra nästa fråga med next() FÖRST och anropa missad(fraga) sedan,
// som fast-answer.js gör. Då kommer talet tillbaka med två frågor emellan.
//
//   tabellFragor({ tabeller, division }, { rng? })  gångertabeller (tabellKalla)
//   quizFragor(quiz, { rng? })  ett områdes quizfrågor, eller null om inga går
//     att använda. Varje fråga har också `kategori` (till tallyCategory).
//     Alla används innan någon upprepas, så missad() gör ingenting här.
//   divisionsAlternativ(q, rng?) → { options, answerIndex } som multChoices
//
// Quizfrågor med lästext tas inte med, texten får inte plats. hasPassage hämtas
// ur quiz-passage.js: game-shared.js (plainQuizPool) drar in Firebase, och
// plainQuizPool ger tillbaka lästextfrågorna när området bara har sådana.
// ============================================================================

import { multChoices } from "../mult/generator.js";
import { tabellKalla } from "../laxor/elev/lxe-tabell-logik.js";
import { hasPassage, normalizeOptionText } from "../live/modes/quiz-passage.js";

const MAX_ALTERNATIV = 4;

function blanda(lista, rng) {
  const ut = lista.slice();
  for (let i = ut.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ut[i], ut[j]] = [ut[j], ut[i]];
  }
  return ut;
}

/**
 * Fyra alternativ till en divisionsfråga: fyra tal i följd där kvoten ingår,
 * t.ex. 6 7 8 9 till 14 ÷ 2. Var i följden kvoten hamnar slumpas, annars vore
 * det alltid ett av talen i mitten. (multDistractors ger 14, 26, 30 – för lätt.)
 */
export function divisionsAlternativ(q, rng = Math.random) {
  const under = Math.min(q.answer, Math.floor(rng() * MAX_ALTERNATIV));
  const foljd = Array.from({ length: MAX_ALTERNATIV }, (_, i) => q.answer - under + i);
  const options = blanda(foljd, rng);
  return { options, answerIndex: options.indexOf(q.answer) };
}

export function tabellFragor({ tabeller, division = false }, { rng = Math.random } = {}) {
  const kalla = tabellKalla({ tabeller, division }, { rng });
  const talen = new WeakMap(); // frågan → generatorns tal, som missad() behöver
  return {
    flest: MAX_ALTERNATIV,
    lika: true,
    next() {
      const q = kalla.next();
      const { options, answerIndex } = (q.op === "div" ? divisionsAlternativ : multChoices)(q, rng);
      const fraga = {
        text: q.text,
        alternativ: options.map((n, i) => ({ text: String(n), ratt: i === answerIndex })),
        forklaring: `${q.text} = ${q.answer}`,
      };
      talen.set(fraga, q);
      return fraga;
    },
    missad(fraga) {
      kalla.missad(talen.get(fraga));
    },
  };
}

/** Quizfrågan med rätt svar och unika fel, eller null om den inte går att ställa. */
function tolka(q) {
  if (!q || hasPassage(q) || !Array.isArray(q.options)) return null;
  const text = normalizeOptionText(q.question);
  const svar = q.options.map(normalizeOptionText);
  const ratt = svar[q.answerIndex];
  const fel = [...new Set(svar)].filter((s) => s && s !== ratt);
  if (!text || !ratt || !fel.length) return null;
  return { text, ratt, fel, forklaring: normalizeOptionText(q.explanation), kategori: q.category };
}

export function quizFragor(quiz, { rng = Math.random } = {}) {
  const pool = (Array.isArray(quiz) ? quiz : []).map(tolka).filter(Boolean);
  if (!pool.length) return null;
  let ko = [];
  let forra = null;
  return {
    flest: Math.min(MAX_ALTERNATIV, 1 + Math.max(...pool.map((q) => q.fel.length))),
    next() {
      if (!ko.length) {
        ko = blanda(pool, rng);
        // Nytt varv: börja inte med frågan som nyss visades.
        if (ko.length > 1 && ko[0] === forra) ko.push(ko.shift());
      }
      const q = (forra = ko.shift());
      const fel = blanda(q.fel, rng).slice(0, MAX_ALTERNATIV - 1);
      return {
        text: q.text,
        alternativ: blanda([{ text: q.ratt, ratt: true }, ...fel.map((text) => ({ text, ratt: false }))], rng),
        ...(q.forklaring ? { forklaring: q.forklaring } : {}),
        ...(q.kategori ? { kategori: q.kategori } : {}),
      };
    },
    missad() {},
  };
}

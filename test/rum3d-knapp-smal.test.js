// ============================================================================
// Knappen "Tryck E: sätt dig" i smala fönster (#1044): 20-varld-ui.css döljer texten i alla .varld-knapp när fönstret är
// högst 700 px brett, och 65-rum-3d.css tar tillbaka den. Kör: node --test test/rum3d-knapp-smal.test.js
// ============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const plats = (regel) => css.search(regel);

test("knappen för E har kvar sin text i smala fönster, och bara det den gör med finger", () => {
  const dold = plats(/^\s*\.varld-knapp span \{ display: none; \}/m);
  const synlig = plats(/^\.rum3d-anvand span \{ display: inline; \}/m); // längst till vänster: utanför alla mediafrågor
  assert.ok(dold >= 0, "regeln som döljer texten finns inte längre: då behövs inte heller raden för .rum3d-anvand");
  assert.ok(synlig >= 0, ".rum3d-anvand span saknas: knappen blir tom i fönster under 700 px");
  assert.ok(synlig > dold, "reglerna väger lika, så raden som visar texten måste komma sist");
  assert.ok(plats(/^\.rum3d-finger \.rum3d-tryck \{ display: none; \}/m) >= 0, "med finger ska \"Tryck E: \" vara dold");
});

test("knappen för E centreras utan transform: .varld-knapp:hover byter transform, och då hoppar knappen undan för musen", () => {
  assert.match(css, /\.varld-knapp:hover \{ transform:/);
  const [regel] = css.match(/^\.rum3d-anvand \{[^}]*\}/m);
  assert.doesNotMatch(regel, /transform/);
  assert.match(regel, /max-width: calc\(100% - 16px\)/, "ett djur med ett långt namn gör knappen bredare än skärmen");
});

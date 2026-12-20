// ============================================================================
// Läxor (#938): text-bilagans enkla formatering (src/laxor/laxtext.js) –
// fetstil, listor, stycken, och att HTML alltid escapas.
// Ren Node: node --test test/laxor-laxtext.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { laxTextHtml, laxTextKort } from "../src/laxor/laxtext.js";

describe("laxTextHtml", () => {
  it("stycken och radbrytningar", () => {
    assert.equal(laxTextHtml("Läs sidorna.\nSvara på frågorna.\n\nKlart!"), "<p>Läs sidorna.<br>Svara på frågorna.</p><p>Klart!</p>");
    assert.equal(laxTextHtml("a\r\nb"), "<p>a<br>b</p>");
    assert.equal(laxTextHtml(""), "");
    assert.equal(laxTextHtml(null), "");
  });
  it("**fetstil**", () => {
    assert.equal(laxTextHtml("Läs **sidorna 12–14** idag"), "<p>Läs <b>sidorna 12–14</b> idag</p>");
    assert.equal(laxTextHtml("2 ** 3 ** 4"), "<p>2 ** 3 ** 4</p>", "inte fetstil med mellanslag direkt efter **");
  });
  it("punktlistor och numrerade listor", () => {
    assert.equal(laxTextHtml("Gör så här:\n- läs\n* svara\n• rätta"), "<p>Gör så här:</p><ul><li>läs</li><li>svara</li><li>rätta</li></ul>");
    assert.equal(laxTextHtml("1. ett\n2) två\n- punkt"), "<ol><li>ett</li><li>två</li></ol><ul><li>punkt</li></ul>");
    assert.equal(laxTextHtml("- a\n\n- b"), "<ul><li>a</li></ul><ul><li>b</li></ul>", "tom rad avslutar listan");
    assert.equal(laxTextHtml("- **viktigt**"), "<ul><li><b>viktigt</b></li></ul>");
  });
  it("HTML escapas alltid", () => {
    const html = laxTextHtml(`<script>alert(1)</script>\n- <img src=x onerror="y">\n**<i>**`);
    assert.doesNotMatch(html, /<script|<img|<i>/);
    assert.match(html, /&lt;script&gt;/);
    assert.match(html, /&quot;y&quot;/);
  });
});

describe("laxTextKort", () => {
  it("utan formatering, på en rad", () => {
    assert.equal(laxTextKort("Läs **sidorna**\n- a\n- b"), "Läs sidorna · a · b");
  });
  it("kortas med …", () => {
    assert.equal(laxTextKort("abcdefghij", 5), "abcd…");
    assert.equal(laxTextKort("abc", 5), "abc");
  });
});

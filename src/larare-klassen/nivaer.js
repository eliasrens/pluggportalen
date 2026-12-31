// ============================================================================
// Pluggporten – Klassen → Elever: elevens nivåer i resorna (#995)
// ----------------------------------------------------------------------------
// Läsresan 1–10 och Ekvationsresan, flyttade hit från Hur går det?. Att välja en nivå
// sparar den direkt. En påbörjad text i Läsresan läses klart först: då visas "4 → 6",
// och raden under säger varför. Samma bryggor och texter som i statistikens tabeller
// (teacher-lasresan-niva.js, teacher-ekvationsresan.js). Ett dokument per spel läses när
// elevens detaljer öppnas, och en gång till efter en sparning, som förut.
// ============================================================================

import { h } from "../larare-ui/index.js";
import { errText } from "../teacher-shared.js";
import { normalizeEnabledModules, normalizeHiddenModules } from "../gamemode-visibility.js";
import { LEVELS, levelCell, studentLevelStatus, studentSavedText } from "../lasresan/teacher-niva.js";
import { classStartLevelOf } from "../lasresan/level-control.js";
import { teacherClassRows } from "../lasresan/teacher-rows.js";
import { NIVAER, elevSparadText, nivaStatus } from "../ekvationsresan/larare.js";
import { direktval } from "./direktval.js";

const namnPa = (s) => s.namn || s.username || s.id;

/** Spelen med en nivå per elev: vad som läses, visas och sparas. */
const SPEL = (cls, s) => [
  {
    namn: "Läsresan", av: normalizeHiddenModules(cls.hiddenModules).includes("lasresan"),
    val: LEVELS.map((n) => [n, `Nivå ${n}`]),
    async las() {
      const [e] = await (await import("../data-lasresan.js")).getClassLasresa([s.id]);
      const [rad] = teacherClassRows([{ studentId: s.id, namn: namnPa(s), lasresa: e?.lasresa || null, amnesTotals: e?.amnesTotals || null }],
        undefined, { startLevel: classStartLevelOf(cls) });
      const cell = levelCell(rad);
      return { niva: cell.pending ?? rad.level, vantar: cell.pending !== null && cell.text, status: studentLevelStatus(rad, e?.lasresa) };
    },
    spara: async (niva) => (await import("../teacher-lasresan-niva.js")).DEFAULT_LEVEL_API.setStudentLevel(s.id, niva),
    kvitto: (niva, svar) => studentSavedText(namnPa(s), svar || { level: niva }),
  },
  {
    namn: "Ekvationsresan", av: !normalizeEnabledModules(cls.enabledModules).includes("ekvationsresan"),
    val: NIVAER.map((n) => [n.level, `Nivå ${n.level} – ${n.name}`]),
    async las() {
      const [e] = await (await import("../teacher-ekvationsresan.js")).DEFAULT_EKV_API.loadClass([s.id]);
      return { niva: e?.progress?.level || 1, status: nivaStatus(e?.progress || null) };
    },
    spara: async (niva) => (await import("../teacher-ekvationsresan.js")).DEFAULT_EKV_API.setStudentLevel(s.id, niva),
    kvitto: (niva) => elevSparadText(namnPa(s), niva),
  },
];

/** Delen "Nivåer". Svarar { el, stada }: stada() sparar ett val som väntar. */
export function nivaer(cls, s) {
  const kvar = [];
  const rader = SPEL(cls, s).map((spel) => {
    const val = h("select", { class: "lu-inmatning", "aria-label": `Nivå i ${spel.namn} för ${namnPa(s)}`, disabled: true }, h("option", {}, "Laddar…"));
    const vantar = h("span", { class: "lu-pagar" }), status = h("p", { class: "lu-hjalp kl-niva-status", role: "status" });
    const rad = h("div", { class: "kl-niva" },
      h("div", { class: "kl-valrad" }, h("span", { class: "lu-vaxer" }, spel.namn, spel.av && h("span", { class: "lu-svag" }, " · av för klassen")), vantar, val), status);
    const visa = (d) => {
      vantar.textContent = d.vantar ? `Väntar: ${d.vantar}` : "";
      status.textContent = d.status;
    };
    spel.las().then((d) => {
      val.replaceChildren(...spel.val.map(([v, text]) => h("option", { value: v }, text)));
      val.value = d.niva;
      val.disabled = false;
      visa(d);
      const v = direktval(val, {
        cls, vad: (niva) => `nivå ${niva} i ${spel.namn} för ${namnPa(s)}`,
        las: () => Number(val.value), satt: (n) => (val.value = n),
        async spara(niva) {
          const svar = await spel.spara(niva);
          const ny = await spel.las().catch(() => null);
          if (ny) visa(ny);
          status.textContent = spel.kvitto(niva, svar).replace(/^✓ Sparat\. /, "");
        },
      });
      rad.firstElementChild.insertBefore(v.kvitto, val);
      rad.append(v.fel);
      kvar.push(v.spola);
    }).catch((err) => {
      val.replaceChildren(h("option", {}, "–"));
      status.textContent = `Nivån kunde inte läsas: ${errText(err)}`;
    });
    return rad;
  });
  return { el: h("div", {}, rader), stada: () => kvar.forEach((spola) => spola()) };
}

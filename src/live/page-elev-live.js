// ============================================================================
// Live – elevens sida #/elev/live[?id=<sid>] (#460)
// ----------------------------------------------------------------------------
// Extremt enkel: lobby ("4B MOT 5E – Väntar på start…") → gemensam 3-2-1-KÖR
// (server-tid) → bara fråga + svarsfält + snabb feedback → "Matchen är slut".
// Ingen timer och ingen stor statistik på elevskärmen (spec). Allt tillstånd
// kommer från Firestore, så omladdning/avbrott = samma session igen.
// Sen anslutning: är matchen redan LIVE går eleven direkt in i spelet.
// Mynt-pris (#526): visas i lobbyn och på slutskärmen.
// Rubrik, lobbyrad och slutskärm kommer från sessionens FORMAT (#547):
// sessionTitle(s) + studentView() (laddas latt; Klassmatchen =
// formats/klassmatch/klassmatch-student.js). Format saknas = Klassmatchen.
// Svarskomponenten väljs ur sessionens answerKind (#551, answer-kinds.js):
// "free" = skriv själv (fast-answer), "choice" = flerval. Saknas = "free".
// Format med egen spelyta (#558, Snilleblixten: läraren styr fråga för fråga)
// ger studentView().createStage – då äger formatet "play"-delen och kärnan
// behåller lobby, 3-2-1-KÖR!, närvaro, sen anslutning och slutskärmens ram.
// Laddas DYNAMISKT från app.js (#271).
// ============================================================================

import { app, el, go, renderTopbar, loading, getParams, escHtml } from "../ui.js";
import * as data from "../data.js";
import { requireGameMode } from "./modes/index.js";
import { hasAnswerComponent, loadAnswerComponent } from "./answer-kinds.js";
import { watchMyActiveSessions, watchMyPlayer, joinLiveSession, heartbeat, submitLiveAnswer, getSession } from "./live-data.js";
import { subscribeLiveSession } from "./live-feed.js";
import { serverNow, syncLiveClock } from "./live-clock.js";
import { sessionTimes } from "./live-core.js";
import { formatOf, answerKindOf } from "./formats/index.js";
import { relevantSessions } from "./live-watch.js";
import { ensureLiveCss, onLeaveRoute } from "./live-css.js";

const HEARTBEAT_MS = 25_000;
let activeCleanup = null;

export async function pageElevLive() {
  activeCleanup?.();
  activeCleanup = null;
  const uid = data.currentStudentId();
  if (!uid) return go("#/");
  renderTopbar();
  ensureLiveCss();
  loading("Letar efter Live-matcher…");
  syncLiveClock(uid);

  const myClassIds = (await data.getClasses().catch(() => []))
    .filter((c) => Array.isArray(c.studentIds) && c.studentIds.includes(uid))
    .map((c) => c.id);
  const cleanups = [];
  const cleanup = () => cleanups.splice(0).forEach((fn) => { try { fn(); } catch {} });
  activeCleanup = cleanup;
  cleanups.push(onLeaveRoute("/elev/live", () => { cleanup(); activeCleanup = null; }));

  const wantId = getParams().id;
  if (wantId) {
    if (!myClassIds.length) return renderNotFound();
    let s;
    try {
      s = await getSession(wantId);
    } catch (err) {
      // Nekad: en annan klass match, eller en avslutad som inte längre visas.
      return err?.code === "permission-denied" ? renderNotFound() : renderReadError();
    }
    if (!s) return renderCancelled();
    if (!s.participatingClassIds?.some((id) => myClassIds.includes(id))) return renderNotFound();
    return mountSession(s, { uid, myClassIds, cleanups });
  }

  // Ingen vald: välj automatiskt om det bara finns en för elevens klasser.
  let chosen = false;
  const unsub = watchMyActiveSessions(myClassIds, (all) => {
    if (chosen) return;
    const mine = relevantSessions(all, myClassIds, serverNow());
    if (mine.length === 1) {
      chosen = true;
      history.replaceState(history.state, "", `#/elev/live?id=${mine[0].id}`);
      return mountSession(mine[0], { uid, myClassIds, cleanups });
    }
    if (!mine.length) return renderMessage("⚡", "Ingen Live-match just nu", "När din lärare startar en Live-match dyker den upp här.");
    renderList(mine);
  }, renderReadError);
  cleanups.push(() => unsub());
}

function renderMessage(emoji, title, text) {
  app.replaceChildren(el(`<div class="panel center live-elev-msg">
    <div class="big-emoji">${emoji}</div><h2>${escHtml(title)}</h2><p class="hint">${escHtml(text)}</p>
    <button class="btn" id="live-hem">Till Hem</button></div>`));
  app.querySelector("#live-hem").addEventListener("click", () => go("#/elev/hus"));
}

const renderReadError = () => renderMessage("😕", "Kunde inte läsa Live-matcher", "Prova att ladda om sidan.");
const renderNotFound = () => renderMessage("🤔", "Den här Live-matchen hittades inte", "Den går inte att öppna nu. Nya matcher i din klass visas under Live.");

// Läraren raderade matchen innan den startade (#543).
function renderCancelled() {
  renderMessage("🛑", "Matchen har ställts in", "Din lärare tog bort matchen innan den startade. Du kan gå tillbaka hem.");
}

function renderList(list) {
  app.replaceChildren(el(`<div class="panel live-elev-list"><h2>⚡ Live-matcher</h2>
    ${list.map((s) => `<button class="btn stor live-elev-pick" data-id="${escHtml(s.id)}">${escHtml(titleOf(s))}
      <small>${s.status === "live" ? "Pågår – hoppa in!" : "Väntar på start"}</small></button>`).join("")}</div>`));
  app.querySelectorAll(".live-elev-pick").forEach((b) => b.addEventListener("click", () => go(`#/elev/live?id=${b.dataset.id}`)));
}

// Rubrik ur formatet ("4B MOT 5E"); okänt format → matchnamnet.
const titleOf = (s) => formatOf(s)?.sessionTitle(s) ?? s.name ?? "";

/** Själva matchvyn för en session. */
async function mountSession(initial, { uid, myClassIds, cleanups }) {
  const classId = initial.participatingClassIds.find((id) => myClassIds.includes(id));
  let mode;
  try {
    mode = requireGameMode(initial.gameMode);
  } catch {
    return renderMessage("🧩", "Okänt spelläge", "Den här matchen använder ett spelläge som inte finns i din version – ladda om sidan.");
  }
  const fmt = formatOf(initial);
  if (!fmt) return renderMessage("🧩", "Okänt Live-format", "Den här matchen använder ett format som inte finns i din version – ladda om sidan.");
  // Svarssättet är låst efter start (reglerna) – läses en gång.
  const answerKind = answerKindOf(initial);
  const modeKinds = mode.answerKinds || ["free"];
  if (!modeKinds.includes(answerKind) || !hasAnswerComponent(answerKind)) {
    return renderMessage("🧩", "Okänt svarssätt", "Den här matchen använder ett svarssätt som inte finns i din version – ladda om sidan.");
  }
  // Sidan kan lämnas medan formatets elevdel laddas – rita då ingenting.
  let left = false;
  cleanups.push(() => { left = true; });
  let fv, mountAnswer;
  try {
    fv = await fmt.studentView();
    // Egen spelyta → kärnans svarskomponent behövs inte.
    if (!fv.createStage) mountAnswer = await loadAnswerComponent(answerKind);
  } catch {
    return left ? undefined : renderMessage("😕", "Kunde inte ladda matchen", "Prova att ladda om sidan.");
  }
  if (left) return;
  const view = el(`<div class="live-elev">
    <header class="live-elev-head"><span class="live-elev-badge">⚡ LIVE</span>
      <h1 class="live-elev-title">${escHtml(fmt.sessionTitle(initial))}</h1>
      <span class="live-elev-me"></span></header>
    <div class="live-elev-stage">
      <div class="live-elev-lobby" hidden>
        <p class="live-elev-wait">Väntar på start…</p>
        ${fv.lobbyHtml(initial)}
        <button class="btn stor gron live-elev-join" hidden>Gå med i Live-match</button>
        <p class="live-elev-ready hint" hidden>✅ Du är redo! Matchen startar automatiskt.</p>
      </div>
      <div class="live-elev-count" hidden aria-live="assertive"></div>
      <div class="live-elev-play" hidden><div class="live-elev-fa"></div></div>
      <div class="live-elev-end" hidden></div>
    </div></div>`);
  app.replaceChildren(view);
  const $ = (s) => view.querySelector(s);
  const stage = fv.createStage?.({ view, host: $(".live-elev-play"), uid, classId, session: initial, mode, answerKind, nekad: () => stangVyn() }) || null;
  if (stage) cleanups.push(() => stage.destroy());

  let player = null;
  let joining = null;
  let st = null;
  let lastAnswerAt = 0;
  let fa = null;
  let gone = false;
  let hb = 0;

  const join = () => {
    joining ||= joinLiveSession(initial.id, { uid, classId })
      .catch((err) => {
        joining = null;
        console.warn("Live: kunde inte gå med", err);
        $(".live-elev-wait").textContent = "Kunde inte gå med – försöker igen…";
        setTimeout(render, 3000);
      });
    return joining;
  };
  $(".live-elev-join").addEventListener("click", () => join());

  function ensureFa() {
    if (fa) return fa;
    fa = mountAnswer($(".live-elev-fa"), {
      source: mode.createSource(),
      check: mode.checkAnswer,
      choices: mode.choices,
      inputMode: mode.inputMode,
      enabled: false,
      idleText: "Väntar…",
      onAnswer: (attempt) => {
        const { endMs } = sessionTimes(st?.session);
        // Svar efter officiell sluttid räknas inte (reglerna nekar också).
        if (endMs == null || serverNow() >= endMs) return;
        lastAnswerAt = Date.now();
        return submitLiveAnswer({ session: st.session, uid, classId, mode, attempt });
      },
    });
    cleanups.push(() => fa?.destroy());
    return fa;
  }

  function show(part) {
    for (const k of ["lobby", "count", "play", "end"]) $(`.live-elev-${k}`).hidden = k !== part;
  }

  function render() {
    if (!st || gone) return;
    renderPart();
    // Formatets spelyta (#558) uppdateras i ALLA faser (lobbyavatar, slutskärm).
    if (!gone) stage?.update(st, player);
  }

  // Eleven läser inte längre matchen: den tog slut medan eleven var frånkopplad,
  // eller så går eleven inte i matchens klasser. Ett resultat som visas ligger kvar.
  function stangVyn() {
    if (gone || st?.result) return;
    gone = true;
    cleanups.splice(0).forEach((fn) => fn());
    if (data.currentStudentId() !== uid) return;
    renderMessage("⏰", "Matchen visas inte längre", "Nya matcher i din klass visas under Live.");
  }

  function renderPart() {
    const s = st.session;
    if (!s) {
      // Raderad (#543): visa beskedet EN gång och sluta lyssna/pulsa.
      gone = true;
      fa?.destroy();
      fa = null;
      clearInterval(hb);
      return renderCancelled();
    }
    if (st.stangd && !st.result) return stangVyn();
    if (!stage) $(".live-elev-me").textContent = player && st.phase !== "lobby" ? `${player.correct || 0} rätt` : "";
    // Sen anslutning: matchen har startat → gå med automatiskt.
    if (!player && (st.phase === "countdown" || st.phase === "live")) join();
    if (st.phase === "lobby") {
      show("lobby");
      $(".live-elev-join").hidden = !!player;
      // fv.joinedText (valfri): formatets egen rad när eleven är med.
      $(".live-elev-ready").hidden = !player || !!fv.joinedText;
      $(".live-elev-wait").textContent = player && fv.joinedText ? fv.joinedText : "Väntar på start…";
      return;
    }
    if (st.phase === "countdown") {
      show("count");
      const c = $(".live-elev-count");
      const txt = st.countdown > 0 ? String(st.countdown) : "KÖR!";
      if (c.textContent !== txt) {
        c.textContent = txt;
        c.classList.remove("pop");
        void c.offsetWidth;
        c.classList.add("pop");
      }
      if (!stage) ensureFa().setEnabled(false, "Snart…");
      return;
    }
    if (st.phase === "live") {
      show("play");
      if (!stage) ensureFa().setEnabled(!!player, player ? undefined : "Ansluter…");
      return;
    }
    fa?.setEnabled(false, "Matchen är slut!");
    show("end");
    $(".live-elev-end").innerHTML = fv.endHtml(st, player, classId);
  }

  cleanups.push(subscribeLiveSession(initial.id, (next) => { st = next; render(); }, { teacher: false, uid }));
  cleanups.push(watchMyPlayer(initial.id, uid, (p) => {
    player = p;
    if (p) joining = null;
    render();
  }, (e) => console.warn("Live: spelardokumentet", e)));
  hb = setInterval(() => {
    if (!player || !st) return;
    const lobbyish = st.phase === "lobby" || st.phase === "countdown";
    const idle = st.phase === "live" && Date.now() - lastAnswerAt > HEARTBEAT_MS;
    if (lobbyish || idle) heartbeat(initial.id, uid).catch(() => {});
  }, HEARTBEAT_MS);
  cleanups.push(() => clearInterval(hb));
}

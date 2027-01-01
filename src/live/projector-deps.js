// ============================================================================
// Pluggporten Live – projektorns riktiga data (projector-deps.js)
// ----------------------------------------------------------------------------
// Det som projector.js läser och skriver. Förhandsvisningar och demolägen skickar
// egna deps till mountProjector(), och då laddas de här modulerna aldrig.
// ============================================================================

export async function realDeps() {
  const [feed, data, clock] = await Promise.all([import("./live-feed.js"), import("./live-data.js"), import("./live-clock.js")]);
  return {
    subscribe: feed.subscribeLiveSession,
    now: clock.serverNow,
    start: data.startLiveSession,
    finish: data.finishLiveSession,
    setDivisor: data.setClassDivisor,
    setWizards: data.setLiveWizards,
    remove: data.deleteLiveSession,
  };
}

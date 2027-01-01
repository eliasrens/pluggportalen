// ============================================================================
// Rummet i 3D (#1012): vad som står mellan kameran och figuren. Ren geometri.
//
//   const skymt = skapaSkymt()
//   skymt.uppdatera(lador, oga, fot)   lador = [{ nyckel, x0, x1, z0, z1, y1 }] från golvet och upp
//   skymt.dold(nyckel)                 ska saken vara osynlig just nu?
//
// Tre siktlinjer räcker: till fötterna, magen och huvudet. En låg pall mitt emellan skymmer inget och syns.
// ============================================================================

const HOJDER = [0.1, 0.75, 1.4];
const FRAMFOR = 0.3; // så nära figuren räknas saken inte som i vägen: då står figuren intill den
const KVAR = 0.12; // en dold sak är lite större, så att den inte blinkar när figuren går längs kanten

function traffar(l, oga, mal, luft) {
  let in_ = 0, ut = 1;
  for (const [a, b, lagst, hogst] of [
    [oga.x, mal.x, l.x0 - luft, l.x1 + luft], [oga.y, mal.y, 0, l.y1 + luft], [oga.z, mal.z, l.z0 - luft, l.z1 + luft],
  ]) {
    const d = b - a;
    if (Math.abs(d) < 1e-9) {
      if (a < lagst || a > hogst) return false;
      continue;
    }
    const [t0, t1] = d > 0 ? [(lagst - a) / d, (hogst - a) / d] : [(hogst - a) / d, (lagst - a) / d];
    in_ = Math.max(in_, t0);
    ut = Math.min(ut, t1);
    if (in_ > ut) return false;
  }
  const langd = Math.hypot(mal.x - oga.x, mal.y - oga.y, mal.z - oga.z);
  return in_ * langd < langd - FRAMFOR;
}

export function skapaSkymt() {
  let dolda = new Set();
  return {
    dold: (nyckel) => dolda.has(nyckel),
    uppdatera(lador, oga, { x, y = 0, z }) {
      const nu = new Set();
      for (const l of lador) {
        const luft = dolda.has(l.nyckel) ? KVAR : 0;
        if (HOJDER.some((h) => traffar(l, oga, { x, y: y + h, z }, luft))) nu.add(l.nyckel);
      }
      dolda = nu;
    },
  };
}

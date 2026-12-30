// ============================================================================
// Geometrihjälpare för 3D-spelen: geometri.js  (#957, utbrutna ur Gruvan i #966)
// ----------------------------------------------------------------------------
// Slår ihop enkla former till EN geometri med färg per hörn → ett ritanrop per
// sak i stället för ett per del. T = three-modulen (laddas av tre/tre-ladda.js).
// ============================================================================

/**
 * @param {object} T  three
 * @param {Array<{geo:object, farg:number, pos?:number[], vrid?:number[], skala?:number[]}>} delar
 *   geo förbrukas (dispose). pos/vrid/skala är [x, y, z].
 */
export function slaIhop(T, delar) {
  const pos = [], norm = [], farger = [];
  const farg = new T.Color();
  for (const d of delar) {
    const g = d.geo.index ? d.geo.toNonIndexed() : d.geo;
    const m = new T.Matrix4().compose(
      new T.Vector3(...(d.pos || [0, 0, 0])),
      new T.Quaternion().setFromEuler(new T.Euler(...(d.vrid || [0, 0, 0]))),
      new T.Vector3(...(d.skala || [1, 1, 1])),
    );
    g.applyMatrix4(m);
    for (const v of g.attributes.position.array) pos.push(v);
    for (const v of g.attributes.normal.array) norm.push(v);
    farg.setHex(d.farg);
    for (let i = 0; i < g.attributes.position.count; i++) farger.push(farg.r, farg.g, farg.b);
    d.geo.dispose();
  }
  const ut = new T.BufferGeometry();
  ut.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  ut.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
  ut.setAttribute("color", new T.Float32BufferAttribute(farger, 3));
  return ut;
}

/** InstancedMesh ur en lista {pos, vrid?, skala?, farg?} (vrid = runt lodrät axel). */
export function instanser(T, geo, mat, lista) {
  const mesh = new T.InstancedMesh(geo, mat, lista.length);
  const m = new T.Matrix4(), q = new T.Quaternion(), upp = new T.Vector3(0, 1, 0), farg = new T.Color();
  lista.forEach((o, i) => {
    q.setFromAxisAngle(upp, o.vrid || 0);
    m.compose(new T.Vector3(...o.pos), q, new T.Vector3(...(o.skala || [1, 1, 1])));
    mesh.setMatrixAt(i, m);
    if (o.farg) mesh.setColorAt(i, farg.setRGB(...o.farg));
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

/** Släpp allt i en grupp: geometri, material, texturer och instansbuffertar. */
export function slappAllt(rot) {
  rot.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    for (const mat of [].concat(o.material || [])) {
      if (mat.map) mat.map.dispose();
      mat.dispose();
    }
    if (o.isInstancedMesh) o.dispose();
  });
  rot.removeFromParent();
}

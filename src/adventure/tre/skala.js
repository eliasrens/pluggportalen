// ============================================================================
// Pluggporten – äventyret i 3D: skala.js  (#957)
// ----------------------------------------------------------------------------
// Omräkningen mellan spelets VÄRLDSPIXLAR (all spellogik) och 3D-enheter:
// 40 px = 1 enhet, x → x och y → z. Höjden (3D:s y) finns bara i 3D. Ren matte.
// ============================================================================

export const PX_PER_ENHET = 40;

/** Längd i px → enheter. */
export const enheter = (px) => px / PX_PER_ENHET;

/** Världspunkt {x,y} i px → punkt på golvet {x,z} i 3D. */
export const till3d = (p) => ({ x: p.x / PX_PER_ENHET, z: p.y / PX_PER_ENHET });

/** Punkt {x,z} i 3D → världspunkt {x,y} i px. */
export const tillVarld = (p) => ({ x: p.x * PX_PER_ENHET, y: p.z * PX_PER_ENHET });

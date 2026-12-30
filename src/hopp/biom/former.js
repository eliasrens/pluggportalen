// Havshoppet (#968): enkla former som biomen bygger sina block och öar av.

/**
 * En platt skiva med oregelbunden kant.
 * @param {Array<[number, number]>} kant  hörnen [x, z] uppifrån
 */
export function skiva(T, kant, botten, topp) {
  const form = new T.Shape(kant.map(([x, z]) => new T.Vector2(x, -z)));
  return new T.ExtrudeGeometry(form, { depth: topp - botten, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, botten, 0);
}

export const skala = (kant, k, kz = k) => kant.map(([x, z]) => [x * k, z * kz]);

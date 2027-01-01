// ============================================================================
// Pluggporten – lärarsidans sökning: eleverna, och när de läses (#998)
// ----------------------------------------------------------------------------
// Inget läses förrän las(klass) anropas, och då bara den klassens elever:
//   1. Alla redan kända (sidan Klassen har läst dem, eller en tidigare sökning)? Ingen läsning.
//   2. Klassens projektion: EN läsning för hela klassen, ingen om Hem nyss har läst den.
//   3. Elever som saknas i projektionen (de har aldrig loggat in): en läsning var.
// Eleverna finns kvar så länge läraren är inloggad, så samma klass läses inte en gång till.
// Namnen visas bara för klasser läraren har: ur() går alltid efter klassens egen elevlista.
// ============================================================================

const OM_MS = 60_000; // en elev som inte gick att läsa får ett nytt försök efter en minut

const SKARPA = {
  projektion: async (id) => (await (await import("../data.js")).getClassProjection(id))?.members || {},
  elever: async (ids) => (await import("../data.js")).getStudentsByIds(ids),
};

/** `hamta` och `nu` byts i testerna. */
export function elevkalla({ hamta = SKARPA, nu = () => Date.now() } = {}) {
  const kanda = new Map(); // id → { id, namn, username }
  const borta = new Map(); // id → när den inte gick att läsa
  const pagar = new Map(); // klassens id → läsningen som pågår

  const idn = (klass) => [...new Set((klass?.studentIds || []).filter(Boolean))];
  const saknas = (klass) => idn(klass).filter((id) => !kanda.has(id) && !(nu() - borta.get(id) < OM_MS));
  const lar = (elever) => { for (const e of elever || []) if (e?.id && e.namn) kanda.set(e.id, { id: e.id, namn: e.namn, username: e.username || "" }); };

  async function lasKlassen(klass) {
    const medlemmar = await hamta.projektion(klass.id);
    lar(idn(klass).map((id) => ({ id, ...medlemmar[id] })));
    const kvar = saknas(klass);
    if (!kvar.length) return;
    lar(await hamta.elever(kvar));
    for (const id of kvar) if (!kanda.has(id)) borta.set(id, nu());
  }
  return {
    lar,
    /** Är klassens alla elever redan lästa? */
    klar: (klass) => !saknas(klass).length,
    /** Läs klassens elever om de inte redan är lästa. Samma klass läses aldrig två gånger samtidigt. */
    async las(klass) {
      if (!saknas(klass).length) return;
      if (!pagar.has(klass.id)) pagar.set(klass.id, lasKlassen(klass).finally(() => pagar.delete(klass.id)));
      await pagar.get(klass.id);
    },
    /** De lästa eleverna i klasserna, med klassen de hittas i. En elev i två klasser står i den första. */
    ur(klasser) {
      const ut = new Map();
      for (const klass of klasser) for (const id of idn(klass)) if (kanda.has(id) && !ut.has(id)) ut.set(id, { ...kanda.get(id), klass });
      return [...ut.values()];
    },
  };
}

// ============================================================================
// QA-skriptens vakt (#999, admin/qa-vakt.mjs): bara demo-projekt och lokala adresser.
//   * reglerna, med påhittade värden
//   * de två skripten stannar före firebase när något är fel
//   * med rätt värden går skriptet vidare: provat mot en stängd lokal port
// Ingen emulator behövs. Körs med: node --test
// ============================================================================

import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { miljoFel } from "../admin/qa-vakt.mjs";

const RATT = { GCLOUD_PROJECT: "demo-vakt", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080", FIREBASE_AUTH_EMULATOR_HOST: "localhost:9099", FUNCTIONS_EMULATOR_HOST: "[::1]:5001" };
const ALLA = ["firestore", "auth", "functions"];
const fel = (andrat, behover = ALLA) => miljoFel({ ...RATT, ...andrat }, behover);

describe("vaktens regler", () => {
  it("demo-projekt och lokala adresser: inget fel", () => assert.deepEqual(fel({}), []));
  it("projektet ska börja på demo-", () => {
    for (const v of [undefined, "", "demo-", "annat", "min-demo-x", "demo", "demo-x/annat"]) assert.match(fel({ GCLOUD_PROJECT: v }).join(), /^GCLOUD_PROJECT/, String(v));
  });
  it("varje adress som behövs ska vara satt, lokal och ha en port", () => {
    for (const namn of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST", "FUNCTIONS_EMULATOR_HOST"]) {
      for (const v of [undefined, "", "127.0.0.1", "example.invalid:80", "127.0.0.1.example.invalid:80", "http://127.0.0.1:80", "127.0.0.1:80@example.invalid", "0.0.0.0:80", "localhost:80/x"]) {
        const f = fel({ [namn]: v });
        assert.equal(f.length, 1, `${namn}=${v}`);
        assert.ok(f[0].startsWith(namn));
      }
    }
  });
  it("en adress som inte behövs får saknas, men ska vara lokal när den är satt", () => {
    assert.deepEqual(fel({ FUNCTIONS_EMULATOR_HOST: undefined }, ["firestore", "auth"]), []);
    assert.match(fel({ FIREBASE_STORAGE_EMULATOR_HOST: "example.invalid:80" }).join(), /^FIREBASE_STORAGE_EMULATOR_HOST/);
  });
  it("ett okänt namn eller inget alls är ett fel", () => {
    assert.match(fel({}, ["auht"]).join(), /Okänd emulator: auht/);
    assert.equal(fel({}, []).length, 1);
  });
});

describe("skripten", () => {
  const hem = mkdtempSync(join(tmpdir(), "qa-vakt-"));
  after(() => rmSync(hem, { recursive: true, force: true }));
  const fil = (namn) => fileURLToPath(new URL(`../admin/${namn}`, import.meta.url));
  /** Ren miljö: inget från datorn följer med. */
  const kor = (namn, env) => spawnSync(process.execPath, [fil(namn)], { env: { HOME: hem, XDG_CONFIG_HOME: hem, ...env }, encoding: "utf8", timeout: 30_000 });
  const SKRIPT = { "qa-live-seed.mjs": ["firestore", "auth"], "qa-lararkonton-callables.mjs": ALLA };
  const VAR = { firestore: "FIRESTORE_EMULATOR_HOST", auth: "FIREBASE_AUTH_EMULATOR_HOST", functions: "FUNCTIONS_EMULATOR_HOST" };

  for (const [namn, behover] of Object.entries(SKRIPT)) {
    it(`${namn}: vakten är den första importen, och skriptet har inga reservvärden`, () => {
      const kod = readFileSync(fil(namn), "utf8");
      assert.equal(/^import .*$/m.exec(kod)[0].split(";")[0], `import "./qa-vakt.mjs?${behover.join()}"`);
      assert.doesNotMatch(kod, /process\.env\.\w+ *(\|\||\?\?)/);
    });
    it(`${namn}: stannar utan projekt, med fel projekt och utan varje adress`, () => {
      const prov = [{}, { ...RATT, GCLOUD_PROJECT: "annat" }, ...behover.map((b) => ({ ...RATT, [VAR[b]]: "" }))];
      for (const env of prov) {
        const r = kor(namn, env);
        assert.equal(r.status, 1);
        assert.match(r.stderr, /^Avbryter: skriptet körs bara mot emulatorn\./);
        assert.equal(r.stdout, "");
      }
    });
  }
  it("rätt värden: skriptet går vidare till den lokala adressen", async () => {
    const s = createServer();
    await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
    const adress = `127.0.0.1:${s.address().port}`;
    await new Promise((ok) => s.close(ok)); // stängd: inget svarar
    const r = kor("qa-live-seed.mjs", { GCLOUD_PROJECT: "demo-vakt", FIRESTORE_EMULATOR_HOST: adress, FIREBASE_AUTH_EMULATOR_HOST: adress });
    assert.equal(r.status, 1);
    assert.doesNotMatch(r.stderr, /Avbryter/);
    assert.ok(r.stderr.includes(`ECONNREFUSED ${adress}`), r.stderr.slice(0, 400));
  });
});

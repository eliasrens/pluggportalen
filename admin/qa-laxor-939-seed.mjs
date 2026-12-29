// ============================================================================
// QA-seed för elevens läxsida (#939, Läxor C) – BARA mot emulatorn. Körs EFTER
// admin/qa-larkonton-seed.mjs + qa-larkonton-roller-seed.mjs (klasser 4a/4b,
// eleverna 4a01 Alva … 4a04, lilla123). Lägger in läxor för 4A (och en för 4B)
// direkt i Firestore och laddar upp en PDF och en PNG till Storage-emulatorn
// (FIREBASE_STORAGE_EMULATOR_HOST, REST med "Bearer owner" – förbi reglerna).
//   aktuella:  Läsläxa (PDF + text), Glosor (glosor + länk), Gångertabell
//              (tabell + Plugga, försenad igår), Vikingatiden (Plugga, KLAR för 4a01)
//   tidigare:  Läsläxa förra veckan (bild)
//   osynliga:  arkiverad, schemalagd (synligFran om en timme), 4B:s läxa
// Används av admin/qa-laxor-939-preview.sh.
// ============================================================================

import { deflateSync } from "node:zlib";
import { Timestamp } from "firebase-admin/firestore";
import { db, isEmulator } from "./_shared.mjs";

const STORAGE = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
if (!isEmulator || !STORAGE) {
  console.error("✗ Bara mot emulatorn (FIRESTORE_EMULATOR_HOST, FIREBASE_AUTH_EMULATOR_HOST och FIREBASE_STORAGE_EMULATOR_HOST).");
  process.exit(1);
}
const BUCKET = "pluggportalen-so-2026.firebasestorage.app";
const DAG = 24 * 60 * 60 * 1000;
const NU = Date.now();
const slut = (ms) => { const d = new Date(ms); d.setHours(23, 59, 59, 999); return d.getTime(); };
const ts = (ms) => Timestamp.fromMillis(ms);

/** En liten PDF med två sidor text (handskriven, inga beroenden). */
function pdf(rader) {
  const sidor = rader.map((text) => `BT /F1 26 Tf 60 760 Td (${text}) Tj ET\nBT /F1 14 Tf 60 720 Td (Las sidan hogt for nagon hemma.) Tj ET`);
  const obj = ["<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${sidor.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}] /Count ${sidor.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  sidor.forEach((s, i) => {
    obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`);
    obj.push(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
  });
  let ut = "%PDF-1.4\n";
  const pos = [];
  obj.forEach((o, i) => { pos.push(ut.length); ut += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = ut.length;
  ut += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}`;
  ut += `trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(ut, "latin1");
}

/** En enkel PNG (randig, 320×200) – bara för att bildvägen syns. */
function png(b = 320, h = 200) {
  const crcTab = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcTab[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (typ, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(typ), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(b, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const rad = Buffer.alloc(1 + b * 3);
  const rader = [];
  for (let y = 0; y < h; y++) {
    const r = Buffer.from(rad);
    for (let x = 0; x < b; x++) {
      const rand = Math.floor(y / 25) % 2;
      r.set(rand ? [255, 214, 120] : [120, 180, 255], 1 + x * 3);
    }
    rader.push(r);
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.concat(rader))), chunk("IEND", Buffer.alloc(0))]);
}

async function ladda(sokvag, data, mime) {
  const url = `http://${STORAGE}/v0/b/${BUCKET}/o?name=${encodeURIComponent(sokvag)}&uploadType=media`;
  const r = await fetch(url, { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": mime }, body: data });
  if (!r.ok) throw new Error(`uppladdning ${sokvag}: ${r.status} ${await r.text()}`);
  return data.length;
}

const uid = async (username) => {
  const id = (await db.collection("students").where("username", "==", username).get()).docs[0]?.id;
  if (!id) throw new Error(`${username} saknas – kör qa-larkonton-roller-seed.mjs först`);
  return id;
};
const alva = await uid("4a01");

async function laxa(id, classId, falt) {
  await db.doc(`laxor/${id}`).set({
    classId, createdBy: "qa-seed", amne: null, beskrivning: "", arkiverad: false, myntPa: true,
    skapad: ts(NU - DAG), andrad: ts(NU - DAG), synligFran: ts(NU - 60 * 60 * 1000), ...falt,
  });
}

const pdfSokvag = "laxor/4a/qa-lasning/f1.pdf";
const pdfStorlek = await ladda(pdfSokvag, pdf(["Veckans lasning - vecka 51", "Kapitel 4: Snostormen"]), "application/pdf");
const bildSokvag = "laxor/4a/qa-forra/f1.png";
const bildStorlek = await ladda(bildSokvag, png(), "image/png");

await laxa("qa-lasning", "4a", {
  titel: "Läsläxa v. 51", amne: "Svenska", klarTill: ts(slut(NU + 3 * DAG)),
  beskrivning: "Läs kapitel 4 i boken.\nLäs högt för någon hemma!",
  bilagor: [
    { id: "b1", typ: "pdf", filId: "f1", filnamn: "Läsläxa v51.pdf", storlek: pdfStorlek, mime: "application/pdf", sokvag: pdfSokvag },
    { id: "b2", typ: "text", text: "Tänk på:\n- Läs **långsamt**\n- Fråga om ord du inte kan\n\n1. Läs\n2. Berätta vad som hände" },
  ],
});
await laxa("qa-glosor", "4a", {
  titel: "Glosor: djur", amne: "Engelska", klarTill: ts(slut(NU + 5 * DAG)),
  bilagor: [
    { id: "b1", typ: "glosor", fran: "Svenska", till: "Engelska", par: [{ a: "hund", b: "dog" }, { a: "katt", b: "cat" }, { a: "häst", b: "horse" }, { a: "ko", b: "cow" }] },
    { id: "b2", typ: "lank", url: "https://www.example.com/djur", rubrik: "Lyssna på orden" },
  ],
});
// #943 (glosövningen): en längre lista på spanska – två Para ihop-bräden, ñ/á i Skriv.
await laxa("qa-glosor-es", "4a", {
  titel: "Spanska: mat", amne: "Spanska", klarTill: ts(slut(NU + 4 * DAG)),
  bilagor: [{
    id: "b1", typ: "glosor", fran: "Svenska", till: "Spanska", par: [
      { a: "äpple", b: "la manzana" }, { a: "bröd", b: "el pan" }, { a: "ost", b: "el queso" },
      { a: "mjölk", b: "la leche" }, { a: "vatten", b: "el agua" }, { a: "kaka", b: "el pastel" },
      { a: "frukost", b: "el desayuno" }, { a: "år", b: "el año" }, { a: "kyckling", b: "el pollo" },
    ],
  }],
});
await laxa("qa-tabell", "4a", {
  titel: "2:ans och 5:ans tabell", amne: "Matte", klarTill: ts(slut(NU - DAG)),
  bilagor: [
    { id: "b1", typ: "tabell", tabeller: [2, 5], division: false, mal: 20 },
    { id: "b2", typ: "plugga", subjectId: "matte", areaId: "talsorter", mode: null },
  ],
});
await laxa("qa-vikingar", "4a", {
  titel: "Repetera vikingatiden", amne: "SO", klarTill: ts(slut(NU + DAG)),
  bilagor: [{ id: "b1", typ: "plugga", subjectId: "so", areaId: "vikingatiden", mode: null }],
});
await db.doc(`laxor/qa-vikingar/elev/${alva}`).set({ classId: "4a", klar: true, klarNar: ts(NU - 60_000), uppdaterad: ts(NU - 60_000) });
await laxa("qa-forra", "4a", {
  titel: "Läsläxa v. 50", amne: "Svenska", klarTill: ts(slut(NU - 9 * DAG)), synligFran: ts(NU - 14 * DAG),
  bilagor: [{ id: "b1", typ: "pdf", filId: "f1", filnamn: "Sidan 12.png", storlek: bildStorlek, mime: "image/png", sokvag: bildSokvag }],
});
await laxa("qa-arkiv", "4a", { titel: "ARKIVERAD (ska inte synas)", klarTill: ts(slut(NU + 2 * DAG)), arkiverad: true,
  bilagor: [{ id: "b1", typ: "text", text: "x" }] });
await laxa("qa-snart", "4a", { titel: "SCHEMALAGD (syns om en timme)", klarTill: ts(slut(NU + 4 * DAG)), synligFran: ts(NU + 60 * 60 * 1000),
  bilagor: [{ id: "b1", typ: "text", text: "x" }] });
await laxa("qa-4b", "4b", { titel: "4B:S LÄXA (ska inte synas för 4A)", klarTill: ts(slut(NU + 2 * DAG)),
  bilagor: [{ id: "b1", typ: "text", text: "x" }] });

console.log(`✓ Läxor för 4A (+1 för 4B), PDF ${pdfStorlek} B och PNG ${bildStorlek} B i Storage. Logga in som 4a01 / lilla123.`);
process.exit(0);

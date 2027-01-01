// Stub för Firebase Storage i preview-hem.html (#996): en ritad bild och en liten PDF finns, och allt som
// läxorna anropar svarar, så att Spara och Radera går att prova. Laddar aldrig upp något.
export const getStorage = () => ({});
export const connectStorageEmulator = () => {};
export const ref = (_s, sokvag) => ({ fullPath: sokvag });
export const deleteObject = async () => {};
export const listAll = async () => ({ items: [], prefixes: [] });
const BILD = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#dbe7f5"/>${[60, 200, 340, 480, 620, 760].map((x, i) => `<rect x="${x}" y="${120 + 20 * (i % 3)}" width="80" height="${360 - 20 * (i % 3)}" fill="${["#2f6db3", "#b3562f", "#3c8c5a"][i % 3]}"/>`).join("")}<rect y="480" width="900" height="24" fill="#6b4a2f"/></svg>`;
const PDF = ["%PDF-1.4", "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj", "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj",
  "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj",
  "4 0 obj<</Length 44>>stream", "BT /F1 28 Tf 60 760 Td (Rakna uppgift 1-12) Tj ET", "endstream endobj", "5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj", "trailer<</Root 1 0 R>>", "%%EOF"].join("\n");
export const getDownloadURL = async (r) => (/\.pdf$/.test(r?.fullPath)
  ? `data:application/pdf;base64,${btoa(PDF)}` : `data:image/svg+xml,${encodeURIComponent(BILD)}`);
export function uploadBytesResumable(r) {
  const svar = { bytesTransferred: 1, totalBytes: 1, ref: r, state: "success" };
  return { snapshot: svar, cancel() {}, on(_typ, steg, _fel, klar) { steg?.(svar); setTimeout(() => klar?.()); }, then: (ok) => Promise.resolve(svar).then(ok), catch: () => {} };
}

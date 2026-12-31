// Stub för Firebase Storage i preview-hem.html (#996): inga filer finns, men allt som
// läxorna anropar svarar, så att Spara och Radera går att prova. Laddar aldrig upp något.
export const getStorage = () => ({});
export const connectStorageEmulator = () => {};
export const ref = (_s, sokvag) => ({ fullPath: sokvag });
export const deleteObject = async () => {};
export const listAll = async () => ({ items: [], prefixes: [] });
export const getDownloadURL = async () => "about:blank";
export function uploadBytesResumable(r) {
  const svar = { bytesTransferred: 1, totalBytes: 1, ref: r, state: "success" };
  return { snapshot: svar, cancel() {}, on(_typ, steg, _fel, klar) { steg?.(svar); setTimeout(() => klar?.()); }, then: (ok) => Promise.resolve(svar).then(ok), catch: () => {} };
}

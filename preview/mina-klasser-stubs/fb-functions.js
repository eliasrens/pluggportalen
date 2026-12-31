// Förhandsvisnings-STUB av firebase-functions (#804): ingen server – varje callable
// svarar med ett vänligt fel (t.ex. Schackets "Avsluta parti" i previewn), om inte
// window.__ppFunktioner[namn](data) finns: så provas skapa elevkonton (#995).
export const getFunctions = () => ({});
export const connectFunctionsEmulator = () => {};
export const httpsCallable = (_f, namn) => async (data) => {
  const egen = globalThis.__ppFunktioner?.[namn];
  if (egen) return { data: await egen(data) };
  throw Object.assign(new Error("Det finns ingen server i förhandsvisningen."), { code: "unavailable" });
};

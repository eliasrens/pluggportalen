// Slår på gården för hela testfilen (#1027). Se gard-lage.js.
process.env.GARD_SYNS = "1";
await import("./gard-lage.js");

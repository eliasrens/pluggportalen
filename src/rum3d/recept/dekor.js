// Recept i 3D: dekor, och värmelampan. Så skrivs ett recept: delar.js.

import { lada, cyl, kula, TRA, GRON, ROSA, ROD, GRA, INK } from "./delar.js";

export const DEKOR = {
  varmelampa: { yta: [0.5, 0.5], hojd: 0.8, sort: "smasak" },
  krukvaxt: {
    yta: [0.5, 0.5], hojd: 1.1,
    delar: [
      cyl([0.2, 0.14, 0.32], "#e8875c", [0, 0.17, 0]),
      cyl([0.17, 0.17, 0.02], "#6b4a35", [0, 0.335, 0], { kant: 0 }),
      kula(0.17, "#6cc877", [0, 0.6, 0.15], { vrid: [0.45, 0, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, "#4fae62", [0.1175, 0.73, 0.0932], { vrid: [0.45, 0.9, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, "#6cc877", [0.1461, 0.86, -0.0341], { vrid: [0.45, 1.8, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, "#4fae62", [0.0641, 0.99, -0.1356], { vrid: [0.45, 2.7, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, "#6cc877", [-0.0664, 0.6, -0.1345], { vrid: [0.45, 3.6, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, "#4fae62", [-0.1466, 0.73, -0.0316], { vrid: [0.45, 4.5, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, "#6cc877", [-0.1159, 0.86, 0.0952], { vrid: [0.45, 5.4, 0], skala: [0.6, 1.25, 0.35] }),
    ],
  },
  "poster-varld": {
    yta: [1.5, 0], hojd: 1, sort: "vagg",
    delar: [
      lada([1.45, 0.9, 0.05], "#8fd0ea", [0, 0, 0.03], { runda: 0.02 }),
      kula(0.2, "#7cc46b", [-0.42, 0.18, 0.058], { skala: [1, 1.1, 0.06], kant: 0 }),
      kula(0.12, "#7cc46b", [-0.32, -0.2, 0.058], { skala: [1, 1.7, 0.06], kant: 0 }),
      kula(0.13, "#7cc46b", [0.02, 0.2, 0.058], { skala: [1, 0.9, 0.06], kant: 0 }),
      kula(0.15, "#7cc46b", [0.06, -0.12, 0.058], { skala: [1, 1.3, 0.06], kant: 0 }),
      kula(0.27, "#7cc46b", [0.4, 0.17, 0.058], { skala: [1, 0.75, 0.06], kant: 0 }),
      kula(0.1, "#7cc46b", [0.5, -0.24, 0.058], { skala: [1, 0.8, 0.06], kant: 0 }),
    ],
  },
  tavla: {
    yta: [1, 0], hojd: 1, sort: "vagg",
    delar: [
      lada([0.9, 0.75, 0.07], TRA, [0, 0, 0.04], { runda: 0.03 }),
      lada([0.72, 0.57, 0.02], "#ffd9a8", [0, 0, 0.08], { runda: 0.008, kant: 0 }),
      kula(0.13, ROD, [0.12, 0.06, 0.09], { skala: [1, 1, 0.08], kant: 0 }),
      lada([0.72, 0.17, 0.01], "#5b8fc7", [0, -0.2, 0.092], { runda: 0.004, kant: 0 }),
    ],
  },
  stjarnor: { yta: [1.5, 0], hojd: 1, sort: "vagg" },
  regnbage: { yta: [1.5, 0], hojd: 1, sort: "vagg" },
  akvarium: {
    yta: [1, 0.5], hojd: 0.5, sort: "smasak",
    delar: [
      lada([0.85, 0.06, 0.4], INK, [0, 0.03, 0], { runda: 0.02 }),
      lada([0.8, 0.42, 0.36], "#7fd3f0", [0, 0.27, 0], { runda: 0.03, glod: true }),
      lada([0.78, 0.05, 0.02], "#f3dca0", [0, 0.09, 0.185], { runda: 0.008, kant: 0, glod: true }),
      kula(0.06, "#ff9d3c", [-0.15, 0.3, 0.19], { skala: [1.3, 0.8, 0.3], kant: 0, glod: true }),
      kula(0.045, ROSA, [0.2, 0.22, 0.19], { skala: [1.3, 0.8, 0.3], kant: 0, glod: true }),
      lada([0.85, 0.05, 0.4], INK, [0, 0.5, 0], { runda: 0.02 }),
    ],
  },
  girlang: { yta: [2, 0], hojd: 0.5, sort: "vagg" },
  ballonger: { yta: [0.5, 0.5], hojd: 1.6 },
  kaktus: { yta: [0.5, 0.5], hojd: 0.6, sort: "smasak" },
  vaggklocka: {
    yta: [0.5, 0], hojd: 0.5, sort: "vagg",
    delar: [
      cyl([0.24, 0.24, 0.07], GRON, [0, 0, 0.04], { vrid: [Math.PI / 2, 0, 0] }),
      cyl([0.19, 0.19, 0.02], "#ffffff", [0, 0, 0.075], { vrid: [Math.PI / 2, 0, 0], kant: 0 }),
      lada([0.025, 0.13, 0.01], INK, [0, 0.055, 0.092], { runda: 0.004, kant: 0 }),
      lada([0.1, 0.025, 0.01], INK, [0.045, 0, 0.092], { runda: 0.004, kant: 0 }),
    ],
  },
  nallebjorn: {
    yta: [0.5, 0.5], hojd: 0.6, sort: "smasak",
    delar: [
      kula(0.17, TRA, [0, 0.17, 0], { skala: [1, 1.05, 0.9] }),
      kula(0.14, TRA, [0, 0.42, 0.02]),
      kula(0.07, "#f0d2ac", [0, 0.39, 0.13], { skala: [1, 0.8, 0.7], kant: 0.01 }),
      kula(0.022, INK, [0, 0.41, 0.18], { kant: 0 }),
      kula(0.05, TRA, [-0.11, 0.53, 0], { kant: 0.018 }),
      kula(0.02, INK, [-0.055, 0.46, 0.145], { kant: 0 }),
      kula(0.065, TRA, [-0.17, 0.22, 0.06], { kant: 0.018 }),
      kula(0.075, "#f0d2ac", [-0.1, 0.06, 0.14], { kant: 0.018 }),
      kula(0.05, TRA, [0.11, 0.53, 0], { kant: 0.018 }),
      kula(0.02, INK, [0.055, 0.46, 0.145], { kant: 0 }),
      kula(0.065, TRA, [0.17, 0.22, 0.06], { kant: 0.018 }),
      kula(0.075, "#f0d2ac", [0.1, 0.06, 0.14], { kant: 0.018 }),
    ],
  },
  lavalampa: {
    yta: [0.5, 0.5], hojd: 0.5, sort: "smasak", lyser: 0.35,
    delar: [
      cyl([0.08, 0.12, 0.14], GRA, [0, 0.07, 0]),
      cyl([0.07, 0.1, 0.34], "#ff9ac0", [0, 0.31, 0], { glod: true }),
      kula(0.045, "#ffe08a", [0.02, 0.27, 0.07], { kant: 0, glod: true }),
      kula(0.035, "#ffe08a", [-0.02, 0.39, 0.055], { kant: 0, glod: true }),
      cyl([0.03, 0.07, 0.1], GRA, [0, 0.53, 0]),
    ],
  },
  discokula: { yta: [0.5, 0.5], hojd: 0.5, sort: "vagg" },
  spegel: { yta: [1, 0.5], hojd: 1.8 },
  pokal: { yta: [0.5, 0.5], hojd: 0.5, sort: "smasak" },
  teleskop: { yta: [1, 1], hojd: 1.5 },
};

// Isbjörnen i 3D. Måtten kommer ur isbjornArt (src/jul/jul-avatarer.js).

import { hogst, kulYta, oval } from "../bildform.js";
import { slinga } from "../nat.js";
import { BLACK, kinder, ogon, ritat } from "../delar.js";
import { huvud, kropp, leende, nos, nosmatt, nosparti, prick, rundaOron, rundaSticker, stdHuvud, stdKropp, stdMatt } from "../standard.js";
import { farglinje } from "../runtom.js";

// Isen på magen är halvt genomskinlig i bilden. Här är den färgen den får där.
const PALS = "#F7F9FC", MAGE = "#E6F1F8", IS = "#D4EBF5", INNE = "#F3C6D2", SKUGGA = "#C9D7E6", VIT = "#ffffff";
const NOS = nosmatt(45, 8.6, 6.4, 24), ansikte = hogst(huvud, kulYta(...NOS));

const flinga = (x, y) => [[[x, y - 2.5], [x, y], [x, y + 2.5]], [[x - 2.5, y], [x, y], [x + 2.5, y]]].map((p) => farglinje("bal", p, kropp, 1.6, SKUGGA));

export const recept = {
  matt: stdMatt({ ansikte, mun: 47.5, sticker: rundaSticker() }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE),
    prick("bal", 50, 87, 9, (x, y) => kropp(x, y) + 0.4, IS, 10),
    ...flinga(35, 77.5), ...flinga(65.5, 94),
    ...rundaOron(PALS, INNE),
    stdHuvud(PALS),
    nosparti(NOS, VIT),
    ritat("huvud", slinga(oval(50, 45, 9.4, 7, 28).map(([x, y]) => [x, y, huvud(x, y) + 0.3]), 0.8), SKUGGA, { glod: 0.6 }), // nospartiets ljusa kant
    nos(ansikte, 42.5, BLACK, 3.8, 2.8), leende(ansikte, 47.5, 4.2),
    ...ogon(huvud), ...kinder(huvud, 44, 16.5),
  ],
};

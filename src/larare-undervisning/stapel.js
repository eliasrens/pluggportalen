import { h } from "../larare-ui/index.js";

/** En stapel: hur stor del av klassen. Talet står alltid som text bredvid. */
export const stapel = (n, av) => h("span", { class: "uv-stapel", "aria-hidden": "true" },
  h("span", { style: `width:${av ? Math.round((100 * n) / av) : 0}%` }));

// ============================================================================
// Git i testerna (#999). Är GIT_DIR eller GIT_WORK_TREE satt i terminalen skriver
// ett git-kommando i det repot, var det än körs. Därför:
//   utanGit()       miljön utan GIT_*, för alla processer som själva kör git
//   git(cwd, …arg)  ett git-kommando med den miljön
//   egetRepo(rot)   git init och en tom commit i en egen temporär mapp, aldrig någon annanstans
// Skriv aldrig i ett repo på något annat sätt i testerna (fraga-karna-sync.test.js vaktar det).
// ============================================================================

import { execFileSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";

export const utanGit = (env = process.env) => Object.fromEntries(Object.entries(env).filter(([k]) => !k.startsWith("GIT_")));

export const git = (cwd, ...arg) => execFileSync("git", arg, { cwd, env: utanGit(), encoding: "utf8" }).trim();

export function egetRepo(rot) {
  const mapp = realpathSync(rot);
  if (!mapp.startsWith(realpathSync(tmpdir()) + sep)) throw new Error(`egetRepo: ${rot} är ingen temporär mapp`);
  if (existsSync(join(mapp, ".git"))) throw new Error(`egetRepo: ${rot} är redan ett repo`);
  git(mapp, "init", "-q");
  const dit = realpathSync(git(mapp, "rev-parse", "--absolute-git-dir"));
  if (dit !== join(mapp, ".git")) throw new Error(`egetRepo: git skriver i ${dit}`);
  git(mapp, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "commit", "-q", "--allow-empty", "-m", "t");
}

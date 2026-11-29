#!/usr/bin/env bash
# ============================================================================
# QA-förhandsvisning #919 (Tester): som admin/qa-matchdagen-867-preview.sh, plus 4B-seeden
# (admin/qa-matchdagen-919-seed.mjs) och en kommandokö i worktree:n – en teammate-Bash når
# inte sandlådans emulatorportar, men delar filsystemet:
#   echo "--skarpt" > .qa-919-cmd   → kör admin/md-namne-spelare-4b.mjs --skarpt mot emulatorn
#   (tom rad = torrkörning); utskriften hamnar i .qa-919-ut.txt. Riggen skrivs till
#   admin/.qa-919-rigg.sh – checka inte in den eller .qa-919-*; ta bort dem efteråt.
#   PORT=8919 bash admin/qa-matchdagen-919-preview.sh
# ============================================================================
set -euo pipefail
REPO=$(cd "$(dirname "$0")/.." && pwd)
cd "$REPO"
rm -f .qa-919-cmd .qa-919-ut.txt
# Haka på 867-riggen: kör dess seeds, sedan vår seed och kön, sedan proxyn.
sed -e 's#^PORT=\$APP_PORT node admin/qa-emulator-proxy.mjs#node admin/qa-matchdagen-919-seed.mjs \&\& (while true; do if [ -f .qa-919-cmd ]; then A=$(cat .qa-919-cmd); rm -f .qa-919-cmd; node admin/md-namne-spelare-4b.mjs $A > .qa-919-ut.tmp 2>\&1; mv .qa-919-ut.tmp .qa-919-ut.txt; fi; sleep 1; done) \& \nPORT=$APP_PORT node admin/qa-emulator-proxy.mjs#' \
  admin/qa-matchdagen-867-preview.sh > "$REPO/admin/.qa-919-rigg.sh"
exec bash "$REPO/admin/.qa-919-rigg.sh"

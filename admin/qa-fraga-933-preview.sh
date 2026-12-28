#!/usr/bin/env bash
# ============================================================================
# QA-förhandsvisning (#933): Fråga klassen – resultatvyn (live + CSV-export)
# mot EMULATORERNA auth,firestore med grenens regler. Slumpportar och en privat
# firebase-konfig (aldrig 8080/9099); starta bara när ingen annan emulator kör
# (`pgrep -af 'emulators:(start|exec)'` tomt). Proxyn i FÖRGRUNDEN på $PORT.
#
#   PORT=8933 bash admin/qa-fraga-933-preview.sh
#
# Konton (lösenord lilla123, bara emulatorn): årskurskontot qaarskurs4 (4A, 4B),
# admin qaadmin; elever 4a01–4a04 = Alva, Bilal, Cleo, Dante (admin/qa-larkonton-*-seed.mjs).
# Seed: admin/qa-fraga-933-seed.mjs – två ÖPPNA i 4A med svar från Alva och Bilal:
# qa-fs-anon (anonym) och qa-fs-namn (med namn). Logga in som qaarskurs4 →
# #/larare/fraga/resultat?id=qa-fs-namn. Ändra svar live (portarna i $DIR/portar.txt,
# kopia i /tmp/fraga-933-portar.txt):
#   source /tmp/fraga-933-portar.txt && node admin/qa-fraga-933-seed.mjs svara qa-fs-namn 4a03 2 "Rymden,Djur" 5
# ============================================================================
set -euo pipefail
PORT=${PORT:-8933}
REPO=$(cd "$(dirname "$0")/.." && pwd)
cd "$REPO"
port() { node -e 's=require("net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})'; }
FS=$(port); AUTH=$(port); HUB=$(port); LG=$(port)
DIR=$(mktemp -d /tmp/fraga-933-XXXX)
[ -n "${JAVA_BIN:-}" ] && export PATH="$JAVA_BIN:$PATH"
[ -d "$HOME/.cache/pp-rig/jre/bin" ] && export PATH="$HOME/.cache/pp-rig/jre/bin:$PATH"
export JAVA_TOOL_OPTIONS=${JAVA_TOOL_OPTIONS:--Xmx700m}
export FIRESTORE_EMULATOR_HOST=127.0.0.1:$FS FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:$AUTH GCLOUD_PROJECT=pluggportalen-so-2026
if [ -n "${FIREBASE_JS:-}" ]; then FB=(node "$FIREBASE_JS");
elif command -v firebase >/dev/null; then FB=(firebase);
else FB=(node /var/lib/barista/auth/claude/natt-pluggportalen/cli/node_modules/firebase-tools/lib/bin/firebase.js); fi

# Privat konfig i repo-roten (.qa-*.firebase.json är gitignorerad).
CFG=$(mktemp -p "$REPO" .qa-933-XXXX.firebase.json)
node -e '
const c = JSON.parse(require("fs").readFileSync("firebase.json", "utf8"));
const [fs, au, hub, lg] = process.argv.slice(1).map(Number);
c.emulators = { auth: { host: "127.0.0.1", port: au }, firestore: { host: "127.0.0.1", port: fs, websocketPort: 0 },
  hub: { host: "127.0.0.1", port: hub }, logging: { host: "127.0.0.1", port: lg },
  ui: { enabled: false }, singleProjectMode: true };
require("fs").writeFileSync(process.argv[5], JSON.stringify(c));' $FS $AUTH $HUB $LG "$CFG"

echo "▶ emulator (Firestore $FS, Auth $AUTH), logg $DIR/emu.log …"
setsid "${FB[@]}" emulators:start --config "$CFG" \
  --project pluggportalen-so-2026 --only auth,firestore > "$DIR/emu.log" 2>&1 < /dev/null &
EMU=$!
stoppa() { echo "▪ stoppar emulatorn"; kill -- -"$EMU" 2>/dev/null || true; rm -f "$CFG"; }
trap stoppa EXIT INT TERM
for _ in $(seq 1 150); do grep -q "All emulators ready" "$DIR/emu.log" 2>/dev/null && break; sleep 2; done
grep -q "All emulators ready" "$DIR/emu.log" || { echo "Emulatorn startade inte – se $DIR/emu.log"; tail -20 "$DIR/emu.log"; exit 1; }

echo "▶ seed…"
node admin/qa-larkonton-seed.mjs
node admin/qa-larkonton-roller-seed.mjs
node admin/qa-fraga-933-seed.mjs
echo "▶ proxy på http://127.0.0.1:$PORT/ (Ctrl-C stoppar allt; loggar i $DIR)"
echo "export FIRESTORE_EMULATOR_HOST=$FIRESTORE_EMULATOR_HOST FIREBASE_AUTH_EMULATOR_HOST=$FIREBASE_AUTH_EMULATOR_HOST GCLOUD_PROJECT=$GCLOUD_PROJECT" | tee "$DIR/portar.txt" /tmp/fraga-933-portar.txt
PORT=$PORT node admin/qa-emulator-proxy.mjs

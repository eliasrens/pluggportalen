#!/usr/bin/env bash
# ============================================================================
# QA-förhandsvisning (#939, Läxor C – elevens läxsida) mot EMULATORERNA
# auth,firestore,storage. Slumpportar, grenens regler (firestore.rules +
# storage.rules), EN emulator åt gången (flock /tmp/pp-emulator.lock). Proxyn i
# FÖRGRUNDEN på $PORT (default 8939) – Storage via proxyns /v0/-väg (#938).
#
#   PORT=8939 bash admin/qa-laxor-939-preview.sh
#
# Elev 4a01 / lilla123 (Alva, 4A) ser läxorna ur admin/qa-laxor-939-seed.mjs.
# Lärare qaadmin / lilla123. Kopia av qa-koket-927-preview.sh (utan functions).
# ============================================================================
set -euo pipefail
PORT=${PORT:-8939}
REPO=$(cd "$(dirname "$0")/.." && pwd)
cd "$REPO"
port() { node -e 's=require("net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})'; }
FS=$(port); AUTH=$(port); ST=$(port); HUB=$(port); LG=$(port)
DIR=$(mktemp -d /tmp/laxor-939-XXXX)
[ -n "${JAVA_BIN:-}" ] && export PATH="$JAVA_BIN:$PATH"
[ -d "$HOME/.cache/pp-rig/jre/bin" ] && export PATH="$HOME/.cache/pp-rig/jre/bin:$PATH"
export JAVA_TOOL_OPTIONS=${JAVA_TOOL_OPTIONS:--Xmx700m}
export FIRESTORE_EMULATOR_HOST=127.0.0.1:$FS FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:$AUTH FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:$ST GCLOUD_PROJECT=pluggportalen-so-2026
if [ -n "${FIREBASE_JS:-}" ]; then FB=(node "$FIREBASE_JS");
elif command -v firebase >/dev/null; then FB=(firebase);
else FB=(node /var/lib/barista/auth/claude/natt-pluggportalen/cli/node_modules/firebase-tools/lib/bin/firebase.js); fi

# Konfigen i repo-roten (regelfilerna är relativa); .qa-*.firebase.json är gitignorerad.
CFG=$(mktemp -p "$REPO" .qa-939-XXXX.firebase.json)
node -e '
const c = JSON.parse(require("fs").readFileSync("firebase.json", "utf8"));
const [fs, au, st, hub, lg] = process.argv.slice(1).map(Number);
c.emulators = { auth: { host: "127.0.0.1", port: au }, firestore: { host: "127.0.0.1", port: fs, websocketPort: 0 },
  storage: { host: "127.0.0.1", port: st }, hub: { host: "127.0.0.1", port: hub }, logging: { host: "127.0.0.1", port: lg },
  ui: { enabled: false }, singleProjectMode: true };
delete c.hosting;
require("fs").writeFileSync(process.argv[6], JSON.stringify(c));' $FS $AUTH $ST $HUB $LG "$CFG"

exec 9>/tmp/pp-emulator.lock
flock -w 1200 9 || { echo "En annan emulator kör redan (lås /tmp/pp-emulator.lock)"; rm -f "$CFG"; exit 1; }
echo "▶ emulator (Firestore $FS, Auth $AUTH, Storage $ST), logg $DIR/emu.log …"
setsid "${FB[@]}" emulators:start --config "$CFG" \
  --project pluggportalen-so-2026 --only auth,firestore,storage > "$DIR/emu.log" 2>&1 < /dev/null &
EMU=$!
stoppa() { echo "▪ stoppar emulatorn"; kill -- -"$EMU" 2>/dev/null || true; rm -f "$CFG"; }
trap stoppa EXIT INT TERM
for _ in $(seq 1 150); do grep -q "All emulators ready" "$DIR/emu.log" 2>/dev/null && break; sleep 2; done
grep -q "All emulators ready" "$DIR/emu.log" || { echo "Emulatorn startade inte – se $DIR/emu.log"; tail -20 "$DIR/emu.log"; exit 1; }

echo "▶ seed…"
node admin/qa-larkonton-seed.mjs
node admin/qa-larkonton-roller-seed.mjs
node admin/qa-laxor-939-seed.mjs
node admin/qa-laxor-941-seed.mjs   # lärarens översikt (#941)
echo "▶ proxy på http://127.0.0.1:$PORT/ (Ctrl-C stoppar allt; loggar i $DIR)"
echo "FS=$FIRESTORE_EMULATOR_HOST AUTH=$FIREBASE_AUTH_EMULATOR_HOST STORAGE=$FIREBASE_STORAGE_EMULATOR_HOST" | tee "$DIR/portar.txt"
PORT=$PORT node admin/qa-emulator-proxy.mjs

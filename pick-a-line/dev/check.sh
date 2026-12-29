#!/bin/bash
# Tests a commit on a copy of it, in the background, so you can keep working:
#   dev/check.sh NAME "lab.mjs;room.mjs;career.mjs . posted" [commit]
# What each one said ends up in /tmp/check-NAME.txt. Nothing gets painted on the screen (dev/quick.mjs), which makes a robot drive two or three times faster. The few that read the screen or time a frame get painted. PAINT=1 paints all of them.
cd "$(dirname "$0")/../.."; S=$(git rev-parse "${3:-HEAD}") || exit 1; H=$PWD/pick-a-line/dev; D=/tmp/check/$1; rm -rf "$D"; mkdir -p "$D"; git archive "$S" pick-a-line | tar -x -C "$D"
cat > "$D/run.sh" <<R
cd $D/pick-a-line
while read -r t; do [ -z "\$t" ] && continue; echo "== \$t \$(date +%T)"; if [ -n "$PAINT" ] || [[ "\$t" =~ ^(upclose|edge|fast|cost)\. ]]; then unset NODE_OPTIONS; else export NODE_OPTIONS="--import $D/pick-a-line/dev/quick.mjs"; fi; $H/turn.sh timeout ${LONG:-2400} node dev/\$t 2>&1 | tail -170; done <<T
$(echo "$2" | tr ';' '\n')
T
echo "== finished \$(date +%T)"
R
nohup setsid bash "$D/run.sh" > "/tmp/check-$1.txt" 2>&1 < /dev/null & echo "$S, results in /tmp/check-$1.txt"

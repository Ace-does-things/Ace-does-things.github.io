#!/bin/bash
# Runs one test or picture tool when there's room for it:  dev/turn.sh node dev/lab.mjs
# A test opens a whole browser with no graphics chip, and a small machine can only stand about three of those at once. Any more and they all start giving up on each other.
# Pictures and short checks go two at a time. The long tests share a lane of their own, one at a time, and give way to the short ones.
if [[ "$*" =~ dev/(app|odd|start|garage|cab|drive|drive2|roads|keep|sheets|under|career|room|lab|which|fuzz|world|inclaude|pipes|engine|box|tire|brake|cool|steer|bare|frame|axle|revs|fell|voices|score|open|foot|tree|camp|fast|high|country)\.mjs ]]; then
  exec 7>/tmp/line-long; flock 7; exec nice -n 8 "$@"
fi
exec 8>/tmp/line-a 9>/tmp/line-b
while :; do if flock -n 8; then exec 9>&-; break; elif flock -n 9; then exec 8>&-; break; fi; sleep 1; done
exec "$@"

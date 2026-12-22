#!/usr/bin/env bash
# Waits, at most 25 minutes, until the data commit this run just made is the live site (Vercel's GitHub commit status on it says
# "Deployment has completed"). Exits 1 when it is not: no release this run, a failed or skipped build, or a slow one. The IndexNow step
# after it then sends nothing and records nothing, so what changed is still due next time. Needs GH_TOKEN and REPO (statuses: read).
set -uo pipefail
git log -1 --format=%s | grep -qF '[deploy]' || { echo "[wait-release] no release this run."; exit 1; }
sha=$(git rev-parse HEAD)
for _ in $(seq 1 50); do
  read -r state words <<< "$(gh api "repos/$REPO/commits/$sha/statuses" --jq '[.[] | select(.context | startswith("Vercel"))][0] | "\(.state) \(.description)"' 2>/dev/null)"
  case "$state $words" in
    success*"Deployment has completed"*) echo "[wait-release] ${sha:0:7} is live."; exit 0 ;;
    success* | failure* | error*) echo "[wait-release] ${sha:0:7} is not going live: $words"; exit 1 ;;
  esac
  sleep "${WAIT_STEP:-30}"
done
echo "[wait-release] ${sha:0:7} is still building."
exit 1

#!/usr/bin/env bash
# Single-card data for /singles (owner, 2026-12-07: "I wanted the singles to be all in tcgprices.app using its own design … a full
# import from tcgsinglesdb"). The singles import still runs in Specifxx/tcgsinglesdb (GitHub Actions, daily) and commits its
# public files there; every build here copies the ones the pages read into the git-ignored singles-data/: the catalogue
# (cards/), store rows (offers/), store names and the totals. Price history and TCGplayer's card details stay in that repository
# and are read from its raw files at request time (lib/singles/store.ts), as the singles app did. Never fatal to a build that
# already has a copy; a build with none fails, so a deploy never ships /singles empty.
set -euo pipefail
DEST="${SINGLES_DATA_DIR:-singles-data}"
REPO="https://github.com/Specifxx/tcgsinglesdb.git"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
ok=0
for i in 1 2 3; do
  rm -rf "$TMP/r"
  if git clone -q --depth 1 --filter=blob:none --sparse "$REPO" "$TMP/r" \
    && git -C "$TMP/r" sparse-checkout set --no-cone /data/meta.json /data/cards/ /data/offers/ /data/stores/meta.json /data/buylist/; then
    ok=1; break
  fi
  sleep $((i * 5))
done
if [ "$ok" != 1 ]; then
  if [ -f "$DEST/meta.json" ]; then echo "fetch-singles: clone failed, keeping the copy already here"; exit 0; fi
  echo "fetch-singles: could not read $REPO" >&2; exit 1
fi
rm -rf "$DEST"; mkdir -p "$DEST"
cp -r "$TMP/r/data/." "$DEST/"
git -C "$TMP/r" rev-parse HEAD > "$DEST/commit.txt"
echo "fetch-singles: $(cat "$DEST/commit.txt") -> $DEST ($(du -sh "$DEST" | cut -f1))"

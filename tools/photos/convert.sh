#!/bin/zsh
# Convert phone photos in raw-art/photos/ to PNG in raw-art/photos/converted/.
# Originals are never changed. Files already converted are skipped,
# so it's safe to run again after adding more photos.
# Usage: tools/photos/convert.sh
setopt null_glob nocaseglob
cd "${0:A:h}/../.." || exit 1
src=raw-art/photos; out=raw-art/photos/converted
mkdir -p "$out"
n=0; skipped=0; failed=0
for f in $src/*.(heic|heif|tif|tiff|webp|dng|jpg|jpeg|png); do
  name="${f:t:r}"; dest="$out/$name.png"
  if [[ -e "$dest" ]]; then ((skipped++)); continue; fi
  if sips -s format png "$f" --out "$dest" >/dev/null 2>&1; then
    ((n++)); echo "ok   ${f:t}"
  else
    ((failed++)); echo "FAIL ${f:t}"
  fi
done
echo "Converted $n, already done $skipped, failed $failed. Output: $out/"

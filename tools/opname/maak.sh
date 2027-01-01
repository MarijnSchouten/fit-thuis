#!/bin/bash
# Maakt de opnames uit lijst.tsv (naam, variant, tekst, context) voor beide stemmen. Sleutel: ELEVENLABS_API_KEY in de omgeving.
# variant a/c: eleven_multilingual_v2 met Nederlandse context; variant b: eleven_turbo_v2_5 met taal vast op Nederlands.
cd "$(dirname "$0")" || exit 1
: "${ELEVENLABS_API_KEY:?geen sleutel}"
one() {
  IFS=$'\t' read -r f v t prev <<<"$2"; o="uit/$1/$f.$v.mp3"; [ -s "$o" ] && exit 0; mkdir -p "uit/$1"
  [ "$1" = man ] && id=5vUb5iqJ5i530g2iaGbH || id=MDB5TTttFQpqUo9sJd2G
  if [ "$v" = b ] || [ "$v" = e ]; then extra=',"model_id":"eleven_turbo_v2_5","language_code":"nl"'; else extra=',"model_id":"eleven_multilingual_v2"'; fi
  [ -n "$prev" ] && extra="$extra,\"previous_text\":\"$prev\""
  for n in 1 2 3; do
    c=$(curl -s -o "$o" -w '%{http_code}' -X POST "https://api.elevenlabs.io/v1/text-to-speech/$id?output_format=mp3_44100_128" -H "xi-api-key: $ELEVENLABS_API_KEY" -H 'Content-Type: application/json' \
      -d "{\"text\":\"$t\"$extra,\"voice_settings\":{\"stability\":0.5,\"similarity_boost\":0.75,\"style\":0,\"speed\":0.95}}")
    [ "$c" = 200 ] && exit 0; sleep $((n * 2))
  done
  echo "FOUT $c $1 $f.$v: $(head -c 200 "$o")"; rm -f "$o"
}
export -f one
for s in man vrouw; do tr '\n' '\0' < "${1:-lijst.tsv}" | xargs -0 -P 4 -n 1 bash -c 'one "$0" "$1"' "$s"; done
echo "klaar: $(ls uit/*/*.mp3 | wc -l) van $(( $(grep -c . "${1:-lijst.tsv}") * 2 ))"

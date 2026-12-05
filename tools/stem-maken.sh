#!/bin/bash
# Fit Thuis: maakt alle stemopnames met ElevenLabs en zet ze in één zip.
# Je API-sleutel blijft op je eigen Mac; hij wordt nergens opgeslagen.
# Gebruik: open Terminal en typ:  bash ~/Downloads/stem-maken.sh
set -u
echo "Fit Thuis - stemopnames maken met ElevenLabs"
KEY="${ELEVENLABS_API_KEY:-}"; VOICE="${VOICE:-}"
[ -z "$KEY" ] && { read -r -s -p "Plak je ElevenLabs API-sleutel en druk op Enter (je ziet niets verschijnen): " KEY; echo; }
[ -z "$VOICE" ] && read -r -p "Plak de Voice ID van de stem en druk op Enter: " VOICE
MODEL="${MODEL:-eleven_multilingual_v2}"
OUT="${OUT:-$HOME/Downloads/fit-thuis-stem}"; mkdir -p "$OUT"; cd "$OUT" || exit 1
ok=0; fail=0
while IFS=$'\t' read -r f t; do
  if [ -s "$f.mp3" ]; then ok=$((ok+1)); continue; fi
  printf '%-28s ' "$f"
  code=$(curl -s -o "$f.mp3" -w '%{http_code}' -X POST \
    "https://api.elevenlabs.io/v1/text-to-speech/$VOICE?output_format=mp3_44100_128" \
    -H "xi-api-key: $KEY" -H "Content-Type: application/json" \
    -d "{\"text\":\"$t\",\"model_id\":\"$MODEL\",\"voice_settings\":{\"stability\":0.5,\"similarity_boost\":0.75,\"style\":0,\"speed\":0.95}}")
  if [ "$code" = "200" ]; then echo "ok"; ok=$((ok+1))
  else echo "FOUT ($code): $(head -c 300 "$f.mp3")"; rm -f "$f.mp3"; fail=$((fail+1))
    if [ "$code" = "401" ] || [ "$code" = "404" ]; then echo "Controleer de sleutel en de Voice ID en probeer opnieuw."; exit 1; fi
  fi
done <<'LIJST'
vast-spraak-aan	Spraak staat aan.
vast-maak-klaar	Maak je klaar. De eerste oefening:
vast-rust	Rust.
vast-hierna	Hierna:
vast-pauze-water	Even pauze. Drink wat water.
vast-nog-tien	Nog tien seconden.
vast-wissel	Wissel van kant.
vast-verder	Verder.
vast-klaar	Goed gedaan! De training is klaar.
aanm-1	Goed bezig!
aanm-2	Halverwege. Hou vol!
aanm-3	Mooi zo, ga zo door.
aanm-4	Je doet het hartstikke goed.
sec-30	Dertig seconden.
sec-35	Vijfendertig seconden.
sec-40	Veertig seconden.
sec-45	Vijfenveertig seconden.
sec-50	Vijftig seconden.
sec-55	Vijfenvijftig seconden.
sec-60	Zestig seconden.
sec-65	Vijfenzestig seconden.
sec-70	Zeventig seconden.
sec-75	Vijfenzeventig seconden.
sec-80	Tachtig seconden.
sec-85	Vijfentachtig seconden.
sec-90	Negentig seconden.
deel-warming-up	Warming-up.
deel-kern	Kern.
deel-rustige-beweging	Rustige beweging.
deel-cooling-down	Cooling-down.
deel-kern-1-van-2	Kern, ronde één van twee.
deel-kern-2-van-2	Kern, ronde twee van twee.
deel-kern-1-van-3	Kern, ronde één van drie.
deel-kern-2-van-3	Kern, ronde twee van drie.
deel-kern-3-van-3	Kern, ronde drie van drie.
deel-kern-1-van-4	Kern, ronde één van vier.
deel-kern-2-van-4	Kern, ronde twee van vier.
deel-kern-3-van-4	Kern, ronde drie van vier.
deel-kern-4-van-4	Kern, ronde vier van vier.
oef-stoel	Opstaan uit stoel.
oef-squat	Squat.
oef-kuit	Kuitheffen.
oef-zijbeen	Zijwaarts been heffen.
oef-achterbeen	Been naar achter.
oef-uitval	Uitvalspas.
oef-step	Step-up op traptree.
oef-brug	Bruggetje.
oef-muurzit	Muurzit.
oef-pushup	Push-up.
oef-armheffen	Armen heffen met flessen.
oef-curl	Bicepscurl.
oef-roei	Roeien met flessen.
oef-druk	Boven het hoofd drukken.
oef-dip	Triceps dip op stoel.
oef-schouderblad	Schouderbladen knijpen.
oef-knieheffen	Knie heffen.
oef-draaien	Romp draaien.
oef-plank	Plank.
oef-kever	Dode kever.
oef-vogelhond	Vogelhond.
oef-zijbuig	Zijwaarts buigen.
oef-beenheffen	Benen heffen liggend.
oef-marcheren	Marcheren op de plaats.
oef-staptik	Stap-tik opzij.
oef-hielen	Hielen naar billen.
oef-boksen	Schaduwboksen.
oef-jack	Jumping jack.
oef-knieelleboog	Knie naar elleboog.
oef-schaats	Schaatspas.
oef-wandelen	Snelwandelen in huis.
oef-trap	Traplopen.
oef-mountain	Mountain climbers.
oef-burpee	Burpee.
oef-eenbeen	Op één been staan.
oef-koord	Koorddansen.
oef-tandem	Tandemstand.
oef-verplaatsen	Gewicht verplaatsen.
oef-klok	Klok-reiken.
oef-opstalopen	Opstaan en lopen.
oef-schouderrol	Schouderrollen.
oef-nek	Nekdraaien.
oef-armcirkel	Armcirkels.
oef-heup	Heupcirkels.
oef-hamstring	Hamstringrek.
oef-kuitrek	Kuitrek tegen muur.
oef-bovenbeen	Bovenbeenrek staand.
oef-borst	Borst openen.
oef-katkoe	Kat-koe.
oef-adem	Rustige buikademhaling.
LIJST
echo
echo "$ok opnames klaar, $fail mislukt."
[ -z "${NOZIP:-}" ] && cd "$HOME/Downloads" && rm -f fit-thuis-stem.zip && zip -qr fit-thuis-stem.zip fit-thuis-stem -x '.*' && open -R fit-thuis-stem.zip
echo "Klaar: stuur ~/Downloads/fit-thuis-stem.zip in de Fit Thuis-thread."
[ "$fail" -gt 0 ] && echo "Draai het script nog een keer om alleen de mislukte opnames opnieuw te proberen."

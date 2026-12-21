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
# Optionele derde kolom: tekst die ervoor komt (previous_text). Die geeft het model Nederlandse context,
# zodat korte zinnen als 'Dertig seconden.' niet als een andere taal worden uitgesproken.
while IFS=$'\t' read -r f t prev; do
  ctx=""; [ -n "${prev:-}" ] && ctx=",\"previous_text\":\"$prev\""
  if [ -s "$f.mp3" ]; then ok=$((ok+1)); continue; fi
  printf '%-28s ' "$f"
  code=$(curl -s -o "$f.mp3" -w '%{http_code}' -X POST \
    "https://api.elevenlabs.io/v1/text-to-speech/$VOICE?output_format=mp3_44100_128" \
    -H "xi-api-key: $KEY" -H "Content-Type: application/json" \
    -d "{\"text\":\"$t\",\"model_id\":\"$MODEL\"$ctx,\"voice_settings\":{\"stability\":0.5,\"similarity_boost\":0.75,\"style\":0,\"speed\":0.95}}")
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
vast-nog-tien	Nog tien seconden.	Je bent goed bezig, blijf rustig doorademen.
vast-wissel	Wissel van kant.
vast-verder	Verder.
vast-klaar	Goed gedaan! De training is klaar.
aanm-1	Goed bezig!
aanm-2	Halverwege. Hou vol!
aanm-3	Mooi zo, ga zo door.
aanm-4	Je doet het hartstikke goed.
sec-30	Dertig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-35	Vijfendertig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-40	Veertig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-45	Vijfenveertig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-50	Vijftig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-55	Vijfenvijftig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-60	Zestig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-65	Vijfenzestig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-70	Zeventig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-75	Vijfenzeventig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-80	Tachtig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-85	Vijfentachtig seconden.	Dit is de volgende oefening in je training. De oefening duurt
sec-90	Negentig seconden.	Dit is de volgende oefening in je training. De oefening duurt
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
oef-wandelen	Stappen heen en terug.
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
oef-katkoe	Kat koe.
oef-adem	Rustige buikademhaling.
oef-zijplank	Zijplank.
oef-rugstrek	Rugstrekken.
oef-binnenbeen	Binnenkant been heffen.
oef-heupbuiger	Heupbuigerrek.
oef-billen	Billenrek.
oef-rugdraai	Rug draaien zittend.
oef-binnenbeenrek	Binnenbeenrek.
oef-enkelpols	Enkels en polsen draaien.
uitleg-stoel	Zit voor op een stevige stoel, voeten op heupbreedte. Sta op en ga gecontroleerd weer zitten.
uitleg-squat	Voeten op heupbreedte. Duw je billen naar achter alsof je gaat zitten, knieën in de richting van je tenen.
uitleg-kuit	Ga op je tenen staan en zak langzaam terug. Houd je romp recht.
uitleg-zijbeen	Til je gestrekte been opzij en zet het rustig terug. Romp blijft recht.
uitleg-achterbeen	Til je gestrekte been naar achter en span je bil aan. Niet hol trekken.
uitleg-uitval	Stap naar voren en laat je achterste knie zakken. Duw terug naar de start.
uitleg-step	Stap op een traptree en weer af. Wissel van voorste been.
uitleg-brug	Lig op je rug met gebogen knieën. Til je billen op tot je lichaam een rechte lijn is.
uitleg-muurzit	Rug tegen de muur, zak tot je knieën ongeveer haaks staan en blijf zitten. Rustig doorademen.
uitleg-binnenbeen	Lig op je zij, bovenste been gebogen voor je lichaam. Til het onderste, gestrekte been op en laat het rustig zakken. Halverwege wissel je van kant.
uitleg-pushup	Handen iets breder dan je schouders, lichaam in één lijn. Buig je ellebogen en breng je borst omlaag.
uitleg-armheffen	Hef je armen gestrekt naar voren tot schouderhoogte en laat ze rustig zakken.
uitleg-curl	Ellebogen langs je lichaam. Breng de flessen naar je schouders en laat ze rustig zakken.
uitleg-roei	Buig voorover met rechte rug. Trek je ellebogen naar achter.
uitleg-druk	Start met de flessen bij je schouders en druk ze omhoog tot je armen gestrekt zijn.
uitleg-dip	Handen op de zitting naast je billen. Buig je ellebogen en duw je weer omhoog.
uitleg-schouderblad	Trek je schouderbladen naar elkaar toe, houd drie tellen vast en ontspan.
uitleg-knieheffen	Zit rechtop zonder tegen de leuning te hangen. Til je knie richting borst.
uitleg-draaien	Zit rechtop, handen gevouwen voor je borst. Draai je romp rustig naar links en rechts.
uitleg-plank	Steun op je onderarmen en houd je lichaam in een rechte lijn. Blijf rustig ademen.
uitleg-kever	Lig op je rug, armen omhoog, knieën gebogen boven je heupen. Strek tegengestelde arm en been.
uitleg-vogelhond	Op handen en knieën. Strek tegengestelde arm en been, rug blijft recht.
uitleg-zijbuig	Laat je hand langs je been omlaag glijden en kom rustig terug. Wissel van kant.
uitleg-beenheffen	Lig op je rug, handen naast je billen. Til je benen op en laat ze langzaam zakken, onderrug blijft op de grond.
uitleg-zijplank	Lig op je zij en steun op je onderarm, elleboog onder je schouder. Til je heup op tot je lichaam een rechte lijn is. Halverwege wissel je van kant.
uitleg-rugstrek	Lig op je buik, armen gestrekt boven je hoofd. Til je borst, armen en benen een klein stukje op en zak rustig terug. Blijf naar de grond kijken.
uitleg-marcheren	Til afwisselend je knieën op en zwaai je armen mee.
uitleg-staptik	Stap opzij, tik je andere voet bij en ga de andere kant op. Houd een ritme aan.
uitleg-hielen	Breng afwisselend je hiel naar je bil.
uitleg-boksen	Stoot afwisselend je armen naar voren, licht verend in je knieën.
uitleg-jack	Spreid je benen en breng tegelijk je armen omhoog. Terug naar het midden en herhaal.
uitleg-knieelleboog	Breng je knie omhoog naar de tegenovergestelde elleboog.
uitleg-schaats	Stap of spring zijwaarts over, licht voorovergebogen, alsof je schaatst.
uitleg-wandelen	Stap stevig drie passen naar voren en drie passen terug, met actieve armzwaai. Een meter ruimte is genoeg.
uitleg-trap	Loop de trap op en af, met de leuning binnen bereik.
uitleg-mountain	Handen onder je schouders, lichaam in één lijn. Trek afwisselend je knieën naar je borst.
uitleg-burpee	Zak door je knieën, handen op de grond, stap of spring naar een plank en kom weer omhoog.
uitleg-eenbeen	Til één voet net van de grond. Kijk naar een vast punt. Halverwege wissel je van been.
uitleg-koord	Loop in een rechte lijn en zet je hiel steeds direct voor je tenen.
uitleg-tandem	Zet je voeten precies achter elkaar en sta stil. Halverwege wissel je de voorste voet.
uitleg-verplaatsen	Verplaats je gewicht rustig van voet naar voet, en daarna van voor naar achter.
uitleg-klok	Sta op één been en tik met je andere voet rondom op de grond, als de cijfers van een klok.
uitleg-opstalopen	Sta op uit de stoel, loop drie meter, draai om en ga weer zitten.
uitleg-schouderrol	Draai je schouders in grote cirkels naar achter.
uitleg-nek	Draai je hoofd langzaam naar links en naar rechts. Niet forceren.
uitleg-armcirkel	Strek je armen opzij en maak cirkels. Halverwege draai je om.
uitleg-heup	Handen op je heupen. Draai rustige cirkels met je bekken.
uitleg-hamstring	Zit voor op de stoel, één been gestrekt met de hiel op de grond. Buig voorover met rechte rug.
uitleg-kuitrek	Handen tegen de muur, één been naar achter met de hiel op de grond. Leun naar voren.
uitleg-bovenbeen	Houd je vast en breng je hiel naar je bil. Knieën naast elkaar.
uitleg-borst	Vouw je handen achter je rug en duw je borst naar voren.
uitleg-katkoe	Maak je rug afwisselend bol en hol, rustig op je ademhaling.
uitleg-heupbuiger	Zet een grote stap, achterste hiel los van de grond. Span je billen aan en schuif je heup naar voren tot je rek voelt aan de voorkant van je achterste heup.
uitleg-billen	Zit rechtop op een stoel en leg je enkel op je andere knie. Buig met rechte rug voorover tot je rek voelt in je bil.
uitleg-rugdraai	Zit rechtop, armen gekruist voor je borst. Draai je bovenlichaam rustig naar één kant, houd even vast en draai dan naar de andere kant. Je bekken blijft recht.
uitleg-binnenbeenrek	Sta wijdbeens, tenen iets naar buiten. Buig één knie en schuif je gewicht naar die kant tot je rek voelt aan de binnenkant van je andere been. Wissel van kant.
uitleg-enkelpols	Zit rechtop. Til één voet iets op en draai rondjes met je enkel, en draai tegelijk rondjes met je polsen. Halverwege neem je de andere voet.
uitleg-adem	Adem vier tellen in door je neus en zes tellen uit door je mond.
LIJST
echo
echo "$ok opnames klaar, $fail mislukt."
[ -z "${NOZIP:-}" ] && cd "$HOME/Downloads" && rm -f fit-thuis-stem.zip && zip -qr fit-thuis-stem.zip fit-thuis-stem -x '.*' && open -R fit-thuis-stem.zip
echo "Klaar: stuur ~/Downloads/fit-thuis-stem.zip in de Fit Thuis-thread."
[ "$fail" -gt 0 ] && echo "Draai het script nog een keer om alleen de mislukte opnames opnieuw te proberen."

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
oef-stoel	Opstaan uit stoel.	We gaan verder met de training. De volgende oefening is:
oef-squat	Squat.	We gaan verder met de training. De volgende oefening is:
oef-kuit	Kuitheffen.	We gaan verder met de training. De volgende oefening is:
oef-zijbeen	Zijwaarts been heffen.	We gaan verder met de training. De volgende oefening is:
oef-achterbeen	Been naar achter.	We gaan verder met de training. De volgende oefening is:
oef-uitval	Uitvalspas.	We gaan verder met de training. De volgende oefening is:
oef-step	Step-up op traptree.	We gaan verder met de training. De volgende oefening is:
oef-brug	Bruggetje.	We gaan verder met de training. De volgende oefening is:
oef-muurzit	Muurzit.	We gaan verder met de training. De volgende oefening is:
oef-pushup	Push-up.	We gaan verder met de training. De volgende oefening is:
oef-armheffen	Armen heffen met flessen.	We gaan verder met de training. De volgende oefening is:
oef-curl	Bicepscurl.	We gaan verder met de training. De volgende oefening is:
oef-roei	Roeien met flessen.	We gaan verder met de training. De volgende oefening is:
oef-druk	Boven het hoofd drukken.	We gaan verder met de training. De volgende oefening is:
oef-dip	Triceps dip op stoel.	We gaan verder met de training. De volgende oefening is:
oef-schouderblad	Schouderbladen knijpen.	We gaan verder met de training. De volgende oefening is:
oef-knieheffen	Knie heffen.	We gaan verder met de training. De volgende oefening is:
oef-draaien	Romp draaien.	We gaan verder met de training. De volgende oefening is:
oef-plank	Plank.	We gaan verder met de training. De volgende oefening is:
oef-kever	Dode kever.	We gaan verder met de training. De volgende oefening is:
oef-vogelhond	Vogel-hond.	We gaan verder met de training. De volgende oefening is:
oef-zijbuig	Zijwaarts buigen.	We gaan verder met de training. De volgende oefening is:
oef-beenheffen	Benen heffen liggend.	We gaan verder met de training. De volgende oefening is:
oef-marcheren	Marcheren op de plaats.	We gaan verder met de training. De volgende oefening is:
oef-staptik	Stap-tik opzij.	We gaan verder met de training. De volgende oefening is:
oef-hielen	Hielen naar billen.	We gaan verder met de training. De volgende oefening is:
oef-boksen	Schaduwboksen.	We gaan verder met de training. De volgende oefening is:
oef-jack	Jumping jack.	We gaan verder met de training. De volgende oefening is:
oef-knieelleboog	Knie naar elleboog.	We gaan verder met de training. De volgende oefening is:
oef-schaats	Schaatspas.	We gaan verder met de training. De volgende oefening is:
oef-wandelen	Stappen heen en terug.	We gaan verder met de training. De volgende oefening is:
oef-trap	Traplopen.	We gaan verder met de training. De volgende oefening is:
oef-mountain	Mountain climbers.	We gaan verder met de training. De volgende oefening is:
oef-burpee	Burpee.	We gaan verder met de training. De volgende oefening is:
oef-eenbeen	Op één been staan.	We gaan verder met de training. De volgende oefening is:
oef-koord	Koorddansen.	We gaan verder met de training. De volgende oefening is:
oef-tandem	Tandemstand.	We gaan verder met de training. De volgende oefening is:
oef-verplaatsen	Gewicht verplaatsen.	We gaan verder met de training. De volgende oefening is:
oef-klok	Klok-reiken.	We gaan verder met de training. De volgende oefening is:
oef-opstalopen	Opstaan en lopen.	We gaan verder met de training. De volgende oefening is:
oef-schouderrol	Schouderrollen.	We gaan verder met de training. De volgende oefening is:
oef-nek	Nekdraaien.	We gaan verder met de training. De volgende oefening is:
oef-armcirkel	Armcirkels.	We gaan verder met de training. De volgende oefening is:
oef-heup	Heupcirkels.	We gaan verder met de training. De volgende oefening is:
oef-hamstring	Hamstringrek.	We gaan verder met de training. De volgende oefening is:
oef-kuitrek	Kuitrek tegen muur.	We gaan verder met de training. De volgende oefening is:
oef-bovenbeen	Bovenbeenrek staand.	We gaan verder met de training. De volgende oefening is:
oef-borst	Borst openen.	We gaan verder met de training. De volgende oefening is:
oef-katkoe	Kat-koe.	We gaan verder met de training. De volgende oefening is:
oef-adem	Rustige buikademhaling.	We gaan verder met de training. De volgende oefening is:
oef-zijplank	Zijplank.	We gaan verder met de training. De volgende oefening is:
oef-rugstrek	Rugstrekken.	We gaan verder met de training. De volgende oefening is:
oef-binnenbeen	Binnenkant been heffen.	We gaan verder met de training. De volgende oefening is:
oef-heupbuiger	Heupbuigerrek.	We gaan verder met de training. De volgende oefening is:
oef-billen	Billenrek.	We gaan verder met de training. De volgende oefening is:
oef-rugdraai	Rug draaien zittend.	We gaan verder met de training. De volgende oefening is:
oef-binnenbeenrek	Binnenbeenrek.	We gaan verder met de training. De volgende oefening is:
oef-enkelpols	Enkels en polsen draaien.	We gaan verder met de training. De volgende oefening is:
uitleg-stoel	Zit voor op een stevige stoel, voeten op heupbreedte. Sta op en ga gecontroleerd weer zitten.
uitleg-squat	Voeten op heupbreedte. Duw je billen naar achter alsof je gaat zitten, knieën in de richting van je tenen.
uitleg-kuit	Ga op je tenen staan en zak langzaam terug. Houd je romp recht.
uitleg-zijbeen	Til één gestrekt been opzij en zet het rustig terug. Je romp blijft recht. Halverwege wissel je van been.
uitleg-achterbeen	Til één gestrekt been naar achter en span je bil aan. Trek je rug niet hol. Halverwege wissel je van been.
uitleg-uitval	Stap naar voren en laat je achterste knie zakken. Duw terug naar de start en wissel steeds van been.
uitleg-step	Stap met één been op een traptree, zet het andere been bij en stap weer af. Halverwege wissel je van voorste been.
uitleg-brug	Lig op je rug met gebogen knieën. Til je billen op tot je lichaam een rechte lijn is.
uitleg-muurzit	Rug tegen de muur, zak tot je knieën ongeveer haaks staan en blijf zitten. Rustig doorademen.
uitleg-binnenbeen	Lig op je zij, bovenste been gebogen voor je lichaam. Til het onderste, gestrekte been op en laat het rustig zakken. Halverwege wissel je van kant.
uitleg-binnenbeen-1	Zit rechtop met een kussen tussen je knieën. Knijp je knieën drie tellen stevig samen en ontspan weer.
uitleg-pushup	Handen iets breder dan je schouders, lichaam in één lijn. Buig je ellebogen en breng je borst omlaag.
uitleg-armheffen	Hef je armen gestrekt naar voren tot schouderhoogte en laat ze rustig zakken.
uitleg-curl	Ellebogen langs je lichaam. Breng de flessen naar je schouders en laat ze rustig zakken.
uitleg-roei	Sta rechtop met een fles in elke hand. Maak een rustige roeibeweging: van laag naar voren, omhoog en weer naar je toe.
uitleg-druk	Start met de flessen bij je schouders en druk ze omhoog tot je armen gestrekt zijn.
uitleg-dip	Handen op de zitting naast je billen. Buig je ellebogen en duw je weer omhoog.
uitleg-schouderblad	Trek je schouderbladen naar elkaar toe, houd drie tellen vast en ontspan.
uitleg-knieheffen	Zit rechtop zonder tegen de leuning te hangen. Til je knie richting je borst en zet je voet rustig terug.
uitleg-draaien	Zit rechtop met je handen voor je borst. Draai je romp rustig om en om naar links en naar rechts.
uitleg-plank	Houd je lichaam in een rechte lijn, van je hoofd tot je hielen. Span je buik aan en blijf rustig ademen.
uitleg-kever	Lig op je rug, armen omhoog, knieën gebogen boven je heupen. Strek tegengestelde arm en been.
uitleg-vogelhond	Steun op je handen en knieën. Strek om en om één arm en het been aan de andere kant. Je rug blijft recht.
uitleg-vogelhond-1	Steun op je handen en knieën. Strek om en om één been naar achter. Je rug blijft recht.
uitleg-zijbuig	Sta rechtop. Laat je hand langs je been omlaag glijden, kom rustig terug en buig dan naar de andere kant.
uitleg-beenheffen	Lig op je rug, handen naast je billen. Til je benen op en laat ze langzaam zakken, onderrug blijft op de grond.
uitleg-zijplank	Lig op je zij en steun op je onderarm, elleboog onder je schouder. Til je heup op tot je lichaam een rechte lijn is. Halverwege wissel je van kant.
uitleg-zijplank-1	Ga met je zij naar de muur staan en leun er schuin tegenaan met je onderarm. Houd je lichaam in een rechte lijn. Halverwege wissel je van kant.
uitleg-rugstrek	Lig op je buik. Til je borst een klein stukje op en zak rustig terug. Blijf naar de grond kijken.
uitleg-marcheren	Til om en om je knieën op en zwaai je armen mee.
uitleg-staptik	Stap opzij, tik je andere voet bij en ga dan de andere kant op. Houd een rustig ritme aan.
uitleg-hielen	Breng om en om je hiel naar je bil.
uitleg-boksen	Stoot om en om je armen naar voren en trek ze meteen weer terug.
uitleg-jack	Spreid je benen en breng tegelijk je armen omhoog. Terug naar het midden en herhaal.
uitleg-knieelleboog	Breng je knie omhoog naar de elleboog van de andere kant. Wissel steeds van kant.
uitleg-schaats	Stap of spring zijwaarts over, licht voorovergebogen, alsof je schaatst.
uitleg-wandelen	Stap stevig drie passen naar voren en drie passen terug, met actieve armzwaai. Een meter ruimte is genoeg.
uitleg-trap	Loop de trap op en af, met de leuning binnen bereik.
uitleg-mountain	Handen onder je schouders, lichaam in één lijn. Trek afwisselend je knieën naar je borst.
uitleg-burpee	Zak door je knieën, handen op de grond, stap of spring naar een plank en kom weer omhoog.
uitleg-eenbeen	Til één voet net van de grond. Kijk naar een vast punt. Halverwege wissel je van been.
uitleg-koord	Loop in een rechte lijn en zet je hiel steeds direct voor je tenen.
uitleg-tandem	Zet je voeten precies achter elkaar en sta stil. Halverwege wissel je de voorste voet.
uitleg-verplaatsen	Verplaats je gewicht rustig van voet naar voet, en daarna van voor naar achter.
uitleg-klok	Sta op één been en tik met je andere voet rondom op de grond, als de cijfers van een klok. Halverwege wissel je van been.
uitleg-opstalopen	Sta op uit de stoel, loop drie meter, draai om en ga weer zitten.
uitleg-schouderrol	Draai je schouders in grote cirkels naar achter.
uitleg-nek	Draai je hoofd langzaam om en om naar links en naar rechts. Forceer niets.
uitleg-armcirkel	Strek je armen opzij en maak cirkels. Halverwege draai je om.
uitleg-heup	Handen op je heupen. Draai rustige cirkels met je bekken.
uitleg-hamstring	Zit voor op de stoel, één been gestrekt met de hiel op de grond. Buig voorover met een rechte rug. Halverwege wissel je van been.
uitleg-kuitrek	Zet je handen tegen de muur en één been naar achter, met de hiel op de grond. Leun naar voren. Halverwege wissel je van been.
uitleg-bovenbeen	Breng één hiel naar je bil en houd je enkel vast. Houd je knieën naast elkaar. Halverwege wissel je van been.
uitleg-borst	Vouw je handen achter je rug en duw je borst naar voren.
uitleg-katkoe	Maak je rug afwisselend bol en hol, rustig op je ademhaling.
uitleg-heupbuiger	Zet een grote stap, achterste hiel los van de grond. Span je billen aan en schuif je heup naar voren tot je rek voelt aan de voorkant van je achterste heup.
uitleg-billen	Zit rechtop op een stoel en leg één enkel op je andere knie. Buig met een rechte rug voorover tot je rek voelt in je bil. Halverwege wissel je van been.
uitleg-rugdraai	Zit rechtop, armen gekruist voor je borst. Draai je bovenlichaam rustig naar één kant, houd even vast en draai dan naar de andere kant. Je bekken blijft recht.
uitleg-binnenbeenrek	Sta wijdbeens, tenen iets naar buiten. Buig één knie en schuif je gewicht naar die kant tot je rek voelt aan de binnenkant van je andere been. Ga daarna rustig naar de andere kant.
uitleg-enkelpols	Zit rechtop. Til één voet iets op en draai rondjes met je enkel, en draai tegelijk rondjes met je polsen. Halverwege neem je de andere voet.
uitleg-adem	Adem vier tellen in door je neus en zes tellen uit door je mond.
LIJST
echo
echo "$ok opnames klaar, $fail mislukt."
[ -z "${NOZIP:-}" ] && cd "$HOME/Downloads" && rm -f fit-thuis-stem.zip && zip -qr fit-thuis-stem.zip fit-thuis-stem -x '.*' && open -R fit-thuis-stem.zip
echo "Klaar: stuur ~/Downloads/fit-thuis-stem.zip in de Fit Thuis-thread."
[ "$fail" -gt 0 ] && echo "Draai het script nog een keer om alleen de mislukte opnames opnieuw te proberen."

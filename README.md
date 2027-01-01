# Fit Thuis

Dagelijkse thuistraining voor iedere volwassene, van starter tot goed getrainde sporter:
kracht, conditie, balans en souplesse.
De app stelt elke dag een gevarieerde training samen op basis van je profiel en doelen,
telt af met gesproken aanwijzingen en laat bij elke oefening een getekende animatie zien.

- De opbouw (3 dagen kracht, 3 dagen balans en matige conditie) volgt de internationale beweegadviezen voor ouderen (ICFSR, Izquierdo e.a. 2021); zie het blok 'Trainingsprogramma' in `index.html`.
- Vijf niveaus per onderdeel (1 = starter, 5 = atletisch), die zich aanpassen aan hoe zwaar je de training vindt.
- Werkt in elke moderne browser op pc, laptop, tablet en smartphone.
- Gegevens (profiel, gezondheidsantwoorden, trainingen) staan lokaal in de browser. Alleen wie inlogt om te synchroniseren, bewaart ze ook in de cloud (Supabase, tabel in `tools/supabase.sql`). Inloggen kan alleen op uitnodiging: Supabase > Authentication > Users > Invite user. Via Voortgang maak je een back-up die je op een ander apparaat kunt inlezen (samenvoegen).
- Voortgang: grafieken, trainingskalender, niveaugeschiedenis, gewicht, mijlpalen, CSV-export.
- Live hartslag tijdens de training via Web Bluetooth (Chrome of Edge), met een waarschuwing na 3 s en een pauze na 30 s boven de grens (zelf in te stellen, anders volgens leeftijd). Metingen worden niet bewaard.
- Een dagelijkse herinnering als agenda-afspraak.
- Installeerbaar op het beginscherm en offline bruikbaar (`manifest.webmanifest`, `sw.js`). Zet bij elke release een regel met versie, datum en tijd bovenaan `RELEASES` in `index.html` en geef het cachenummer in `sw.js` hetzelfde getal.
- De animaties worden in de app zelf getekend (SVG); er zijn geen video's of externe diensten nodig.
- In je profiel kies je of je een man of een vrouw ziet voordoen.
- Tijdens de training speelt eigen muziek (map `muziek/`) die past bij het trainingsdeel; aan of uit te zetten bovenin of in het profiel.

Heb je hart- of longklachten of een blessure? Overleg dan eerst met je huisarts.

## Tests

De tests openen de app in een echte browser en controleren veiligheidsregels, inloggen, samenvoegen en opslaan. Synchroniseren gebeurt met een nagebootste server.

```
npm install
npx playwright install chromium
npm test
```

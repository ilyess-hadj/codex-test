# Moteur motion — « IL A VRAIMENT DIT ÇA ? »

Blocs réutilisables codés (Three.js + Canvas, rendu image par image, déterministe) :
1. **Accroche (0–3 s)** — 5 plans coupés sur la grille 120 BPM : macro « MAL (push-in en rampe de vitesse), travelling hollandais sur NOMMER avec balayage de lumière et bascule de point, plongée diagonale + surligneur sur LES CHOSES, dérive puis whip pan, impact sur DU MONDE » et crash zoom arrière. Flash + aberration chromatique à chaque coupe, pièce noire jusqu'à l'impact de 2.0 s.
2. **Revue de presse** — journaux inventés qui tombent sur le bureau, surligneur sur les mots visés, « ELLE EST PARTOUT. ».
3. **Bascule enquête** — lampe, loupe qui brouille les mots, stylo rouge qui entoure, « SAUF QUE… ».
4. **Titre de série** — lettres frappées une à une + « ? » rouge.
5. **Interstitiel** — « … 60 SECONDES PLUS TARD ».
6. **Verdict** — fiche d'archive, phrase virale barrée, vraie phrase, tampon (DÉFORMÉ), source.

7. **Personnages (prototype, `chars.html`)** — le trio en blocs arrondis codés (Three.js) dans une rue-jouet de Marseille avec Notre-Dame-de-la-Garde : visages dessinés en canvas (yeux, sourcils, bouche synchronisée sur les mots), course / parole / gestes procéduraux, sous-titres mot par mot, étiquettes de nom, onomatopées.

Storyboard et options : `STORYBOARD.md`. Les impacts de la musique tombent sur 0 / 2 / 6 / 10 / 12 / 14 / 18 s (`musicOffset` = 0.2 s) : les coupes et les gros événements sont posés dessus. Timeline image + son partagée : `events.json`.

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | Charge les polices (OFL, @fontsource) puis `src/main.js` |
| `src/main.js` | Scène 3D, caméra (keyframes Hermite), lumière, physique papier, loupe, stylo, tampon, flou de mouvement (sous-échantillons), profondeur de champ, étalonnage |
| `src/pages.js` | Textures procédurales : journaux, surligneur, cercle rouge, fiche verdict, tampon |
| `src/overlay.js` | Typographie écran animée lettre par lettre |
| `events.json` | Toutes les dates clés (image ET son lisent ce fichier) |
| `src/blocky.js` | Fabrique des personnages (Massi, Moh, Nanna Ouardia) : géométrie, visages, accessoires, poses |
| `src/street.js` | Décor rue de Marseille + Notre-Dame-de-la-Garde |
| `src/chars.js` + `chars-events.json` | Scène prototype du trio (plans, répliques minutées, sous-titres) |
| `chars_mix.py` | Son du prototype (lit `chars-events.json`) |
| `render.js` | Rend les PNG via Chromium headless : `node render.js <dossier> [de] [à] [pas]` |
| `mix.py` | Mix réel : musique générée + bruitages de bibliothèque (Epidemic Sound, vidIQ) posés sur `events.json` → `mix.wav` (fichiers dans `assets/`, voir `assets/SOURCES.md`) |
| `audio.py` | Repli 100 % synthétisé si `assets/` est vide |
| `build.sh` | Tout enchaîner → MP4 |

## Produire la vidéo
```bash
npm install            # three + polices
pip install numpy scipy
./build.sh out.mp4     # ~60–80 min de rendu logiciel sur 4 cœurs (SwiftShader) ; bien plus rapide avec un vrai GPU
# prototype personnages (~5 min) :
PAGE=chars.html EVENTS=chars-events.json node render.js frames_chars
```

## Adapter à un nouvel épisode (état actuel)
Le texte est encore codé en dur ; à changer :
- `src/pages.js` → `QUOTE_WORDS` (phrase virale + mots visés `target`/`target2`), lignes du gros titre dans `drawMainPage`, phrase réelle + mots rouges + source + mot du tampon dans `drawCard`/`drawStampInk`, noms de journaux dans `OTHER`.
- `src/overlay.js` → textes « ELLE EST PARTOUT. », « SAUF QUE… », titre, interstitiel.
- `events.json` → décaler les temps si besoin (le son suit automatiquement).

Prochaine étape prévue : sortir tout le texte dans un `episode.json` pour qu'un nouvel épisode = un fichier.

## Règles intégrées
Journaux = noms inventés (aucun logo réel). Source réelle affichée sur la fiche verdict et à mettre en description.

## Cast v2 (fiche personnages)
- `src/cast.js` : Nanna Ouardia, Moh, Massi — silhouette propre à chacun, nez 3D, accessoires 3D, idle de personnalité (`makeCast()`, `pose(ch, t, overrides)`).
- `sheet.html` + `src/sheet.js` : fiche casting (frame 0 = lineup, 1 = expressions, 2 = dos).
  `PAGE=sheet.html EVENTS=sheet-events.json node render.js <out> 0 2`

## Style « LANTERNE » (cast v3)
- `src/family.js` : Nanna, Tino, Taz (designs de l'auteur, sans logos).
- `src/look.js` : toon + contours + post (bloom, streak, halftone, grade, mode rêve).
- `src/salon.js` : salon de nuit + coin flashback 1944.
- `style.html` / `src/style.js` : 3 style frames. `PAGE=style.html EVENTS=style-events.json node render.js <out> 0 2`

## Scène-signature (LANTERNE, 16,5 s)
- `scene.html` + `src/scene.js` + `scene-events.json` : « J'étais là, wlidi » → plongée rêve → reconstitution 1944 → « t'étais aussi vieille ?! » → « Skout wlidi » (claquette) → retour rêve.
- `scene_mix.py` : musique sèche au salon, filtrée + écho dans le rêve, silence comique sur l'interruption, SFX.
  `PAGE=scene.html EVENTS=scene-events.json node render.js <out>` puis `python3 scene_mix.py out.wav`.

## Épisode 02 — complet (`ep02.html`, 103 s)
- Décors : `src/ep02sets.js` — hall du tribunal en ombres anonymes (x = -60), train du rêve 1999 conduit par la Nanna (x = -700). Chaque plan n'affiche que son décor (lumières comprises).
- Timeline : `ep02-events.json` — `shots`, `lines` (réplique = extrait exact d'une prise + texte), `voice` (extraits audio longs, sans texte), `caps` (sous-titres seuls). Sous-titres et bouche calculés depuis `lines` + `caps`.
- Carte 3D : `src/map3d.js`, visite A (1999, `MAPK`) et visite B (argent, 2014, « sans eux », `MAPB`).
- Son : `python3 ep02_mix.py out.wav` (lit les mp3 de `assets/voices/ep02/`, hors git).
- Rendu : `PAGE=ep02.html EVENTS=ep02-events.json node render.js frames 0 6191 2` (30 i/s) puis ffmpeg avec `alimiter=limit=0.8:level=disabled`.
- Banc d'essai des décors : `ep02test.html`.

- Images-test : `TIMES=18.5,55,74 PAGE=ep02.html EVENTS=ep02-events.json node render.js dir` rend seulement ces instants (secondes).

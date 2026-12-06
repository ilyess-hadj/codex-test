# Moteur motion — « IL A VRAIMENT DIT ÇA ? »

Blocs réutilisables codés (Three.js + Canvas, rendu image par image, déterministe) :
1. **Accroche** — macro sur le gros titre imprimé.
2. **Revue de presse** — journaux inventés qui tombent sur le bureau, surligneur sur les mots visés, « ELLE EST PARTOUT. ».
3. **Bascule enquête** — lampe, loupe qui brouille les mots, stylo rouge qui entoure, « SAUF QUE… ».
4. **Titre de série** — lettres frappées une à une + « ? » rouge.
5. **Interstitiel** — « … 60 SECONDES PLUS TARD ».
6. **Verdict** — fiche d'archive, phrase virale barrée, vraie phrase, tampon (DÉFORMÉ), source.

Storyboard et options : `STORYBOARD.md`. Timeline image + son partagée : `events.json`.

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | Charge les polices (OFL, @fontsource) puis `src/main.js` |
| `src/main.js` | Scène 3D, caméra (keyframes Hermite), lumière, physique papier, loupe, stylo, tampon, flou de mouvement (sous-échantillons), profondeur de champ, étalonnage |
| `src/pages.js` | Textures procédurales : journaux, surligneur, cercle rouge, fiche verdict, tampon |
| `src/overlay.js` | Typographie écran animée lettre par lettre |
| `events.json` | Toutes les dates clés (image ET son lisent ce fichier) |
| `render.js` | Rend les PNG via Chromium headless : `node render.js <dossier> [de] [à] [pas]` |
| `audio.py` | Musique + bruitages synthétisés, calés sur `events.json` → `mix.wav` |
| `build.sh` | Tout enchaîner → MP4 |

## Produire la vidéo
```bash
npm install            # three + polices
pip install numpy scipy
./build.sh out.mp4     # ~60–80 min de rendu logiciel sur 4 cœurs (SwiftShader) ; bien plus rapide avec un vrai GPU
```

## Adapter à un nouvel épisode (état actuel)
Le texte est encore codé en dur ; à changer :
- `src/pages.js` → `QUOTE_WORDS` (phrase virale + mots visés `target`/`target2`), lignes du gros titre dans `drawMainPage`, phrase réelle + mots rouges + source + mot du tampon dans `drawCard`/`drawStampInk`, noms de journaux dans `OTHER`.
- `src/overlay.js` → textes « ELLE EST PARTOUT. », « SAUF QUE… », titre, interstitiel.
- `events.json` → décaler les temps si besoin (le son suit automatiquement).

Prochaine étape prévue : sortir tout le texte dans un `episode.json` pour qu'un nouvel épisode = un fichier.

## Règles intégrées
Journaux = noms inventés (aucun logo réel). Source réelle affichée sur la fiche verdict et à mettre en description.

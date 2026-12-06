# Storyboard — blocs moteur « IL A VRAIMENT DIT ÇA ? » (démo épisode 01)

Format : 1080×1920 vertical (TikTok — prime sur le défaut 16:9), 60 fps, 19 s, H.264 + AAC.
Fil conducteur : **une phrase imprimée se multiplie, puis la loupe la dérègle, puis le tampon la corrige.** Le papier est le héros : il tombe, glisse, se fait surligner, entourer, tamponner.
Tempo musical : 120 BPM (1 temps = 0,5 s, 1 mesure = 2 s), ré mineur, ambiance enquête.

## Options par scène (pick en gras)

### S1 — Accroche (0–3 s)
1. Machine à écrire tape la phrase sur fond noir.
2. Écran de télé dans un salon sombre, la caméra traverse l'écran.
3. Notification sur téléphone fissuré, plongée dans l'écran.
4. **Caméra macro qui rase les lettres géantes du gros titre imprimé (typo = paysage), puis s'élève et révèle que c'est la une d'un journal.** ← la typo est l'acteur, et le mouvement amorce S2 sans coupe.
5. Mots qui tombent un à un comme des blocs de plomb typographique.

### S2 — « Elle est partout » (3–7 s)
1. Mur de coupures punaisées, travelling latéral.
2. Fil de captures d'écran qui défile.
3. Rotative d'imprimerie qui crache des exemplaires.
4. **Des journaux différents tombent sur le bureau, un par temps (physique : chute, flottement, contact, glissade) ; chaque fois le surligneur jaune balaie la même phrase. La caméra continue de monter en orbite pour révéler la collection.**
5. Pages qui s'empilent en accéléré.

### S3 — Bascule enquête (7–10,5 s)
1. Fils rouges tendus entre les coupures.
2. Lumière qui clignote puis lampe de bureau.
3. **Clic de lampe : la pièce tombe dans le noir, cône de lumière. Une loupe glisse en avant-plan sur la une : sous la verre, les lettres de « LES CHOSES » se brouillent. Le stylo rouge entoure les mots.** ← un objet d'enquête cause le doute.
4. Zoom numérique pixelisé sur le texte.
5. Encre qui coule et efface les mots.

### S4 — Titre de série (10,5–13 s)
1. Titre en néon qui s'allume.
2. **Lettres « IL A VRAIMENT DIT ÇA » frappées une à une comme des tampons de plomb ; le « ? » rouge tombe en dernier sur le temps fort (12,0 s). La page derrière passe en flou (mise au point vers l'avant).**
3. Titre gravé dans le papier.
4. Bandeau type JT.

### Interstitiel (13–14 s)
« … 60 SECONDES PLUS TARD » tapé à la machine sur noir — clin d'œil au code des références (« 3 HEURES PLUS TARD »).

### S5 — Verdict (14–19 s)
1. Grand panneau VRAI/FAUX qui tourne.
2. Balance de justice.
3. **Fiche d'archive sur dossier kraft : « ON DIT : » (phrase virale barrée) / « IL A ÉCRIT : » (vraie phrase, mots différents en rouge). Un tampon encreur descend du haut, frappe « DÉFORMÉ » sur le temps fort (16,0 s) — caméra secouée, encre qui reste. Source tapée dessous.**
4. Hologramme de vérification.

## Carte des événements (image + son partagent cette liste — `events.json`)
| t (s) | Événement image | Son |
|---|---|---|
| 0.00 | Macro sur les lettres | Drone + pizz motif |
| 2.50 | Révélation de la une | Riser |
| 3.0/3.5/4.0/4.5/5.0/5.5 | Journal qui touche le bureau | Claque papier (+ groove démarre à 3.0) |
| +0.25 après chaque | Surligneur | Crissement feutre |
| 7.00 | Clic lampe, noir | Clic + coupe du groove |
| 7.6 | Loupe entre | Glissement verre |
| 8.00 | « SAUF QUE… » | Basse tenue |
| 9.0–9.6 | Cercle stylo rouge | Gribouillis |
| 10.5–11.9 | Lettres du titre | Clacs plomb |
| 12.00 | « ? » rouge | Hit principal |
| 13.00 | Coupe noir, machine à écrire | Frappe + clochette |
| 14.00 | Fiche verdict | Retour musique douce |
| 16.00 | TAMPON | Thud + groove complet |
| 18.00 | Accord final | Accord + queue |

## Risques & tests
- Rendu WebGL logiciel (SwiftShader) lent → test de vitesse sur 1 image avant le rendu complet.
- Lisibilité du texte sur papier en 3D en vertical → test images fixes S1/S5.
- Flou de mouvement par sous-échantillons : nombre adaptatif selon la vitesse caméra.

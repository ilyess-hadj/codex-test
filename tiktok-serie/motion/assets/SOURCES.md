# Sons de l'épisode 01 (non versionnés)

Les fichiers audio ne sont pas dans le dépôt (licences des bibliothèques). `mix.py` les attend ici, en WAV.
Les récupérer de nouveau avec les mêmes identifiants, puis convertir en WAV 48 kHz stéréo
(`ffmpeg -i x.mp3 -ar 48000 -ac 2 x.wav`).

| Fichier | Source | Identifiant / titre |
|---|---|---|
| music.wav | vidIQ `generate_music` (piste générée, 20 s, 120 BPM, ré mineur) | job_d311ac44-519f-4859-a9b1-ce777e05f678 |
| highlighter.wav | Epidemic Sound (via Higgsfield) | f26907ce-119c-4de5-b8c1-4c8171f800e2 « Highlight Drag, Marker Highlighter » |
| stamp.wav | Epidemic Sound | edfbe8a5-c4b4-4af0-879f-cddd7bea480c « Stamp Hand, Press, Mark, Short » |
| paper_slap_med.wav | Epidemic Sound | 8c36b7c6-4218-45be-93c5-91ecced50a6d « Newspaper Slap medium variations » |
| slap_hard.wav | Epidemic Sound | « Paper, Impact, Hard, Newspaper, Slap, Variations » |
| pen_circle.wav | Epidemic Sound | abd2e6a5-8a04-473e-a1d1-7b442ffd33d5 « Pen On Paper, Circle » |
| riser_hit.wav | Epidemic Sound | 8446778c-da29-4d1b-a5e8-53c5ccd81588 « Riser Stinger Hit » |
| passby.wav | Epidemic Sound | c36576a8-64a0-4596-bca2-24986e848295 « Transition Riser Fast Pass By » |
| swish.wav | Epidemic Sound | 93505bfe-e95d-4b5f-96aa-508d405b7013 « Swish Short Bright Fast Flyby » |
| boom-*, whoosh-*, click-switch-01, horror-*, typewriter-* | bibliothèque vidIQ (`sound_effect_search`) | nom du fichier = soundEffectId |

Avant publication : vérifier que la licence Epidemic Sound / vidIQ du compte couvre TikTok.

## Épisode 02 (usage privé, projection entre amis)
- `ref_gifle_CLPRESS.mp4` : vidéo de la gifle (CLPRESS), filigrane conservé. Extrait 1,5–9,9 s → `assets/gifle/` (hors git).
- `assets/real/` (Epidemic Sound via Higgsfield, hors git) : « Trains, Steam, Train, Pass By, Desert, Close » · « Trains, Horn, Train Whistle, Old » · « Water, Wave, Ocean, Waves On Shore, Beach, Close » · « Swooshes, Whoosh, Organic, Wind, Strong » · « Trains, Steam, Locomotive, Departure » (steam_departure.mp3, le tchiki-tchou) · « Trains, Steam, Engine, Loop » (chug_loop.mp3). · « Gavel Hit, Courtroom, Single 01 » (gavel.mp3) · « Coins, Handful, Drop Onto Wood » (coins.mp3).
- `assets/real/` (bibliothèque vidIQ, hors git) : sad_trombone.wav, record_scratch.wav, cha_ching.wav.

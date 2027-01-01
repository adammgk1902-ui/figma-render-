# CREATIVE BRIEF — fed to huashu-art-motion workflow
## Subject
Quran Al-Hadid 57:16-17, Adam's own recitation (42.3s, as-is, no stretch).
Vertical 1080x1920. Arabic caption in figma blue selection box + English
(Sahih International) under, phrase-synced. No depiction of Allah or
prophets, no faces, no emojis, no progress bar.

## The failure to avoid (Adam, verbatim intent)
v1-v3 were the same hand-improvised icons: a heart, after a heart, after
a book, after a plant. BANNED objects as heroes: heart, book, sprout/plant,
clock, cards, counters. Do not generate object-per-phrase icons.

## Tool workflow followed (huashu-art-motion SKILL.md, literal)
1. Style lock first (three lines, below) — one style whole film.
2. Shot table before code (镜头表 format): each row a concrete thing in
   frame doing a verb, camera move chosen per director rules (hold when
   readable, slow moves for transitions, fast only on accents, push/pull
   with return, adjacent shots different composition).
3. Style chosen from references/风格配方/INDEX.md by subject fit:
   **51_persian_miniature** — layered space, raised viewpoint, architecture
   unfolded so many events read at once, mineral colour, gold material
   layer, geometric tile pattern following surfaces, water channel motif.
   Its generated object vocabulary (from the card, not from Muse's habits):
   layered city terraces, domes/minarets as architecture, star-tile
   pattern fields, octagonal pool,折线 water channel with gold edge,
   tree canopies as dotted-leaf masses, gold border frame, text block
   integrated into the painting.
4. One concrete world贯穿: the same layered city from first to last frame;
   meaning = the environment transforms, camera journeys through it.
5. Six failure modes check: no PPT frame, no copied demo composition,
   concrete things with verbs, no dead background (world fills frame),
   no blue-purple AI gradient, one palette to last frame.
6. QA: stills per phrase vs shot table, frame-check vs v3 to prove
   different, deliver only after inspection.

## Style lock
画风： Persian-miniature layered city diorama — raised viewpoint, terraced
architecture, mineral flat colour with deep-brown outline, gold material
layer, star-tile pattern on surfaces, water channel as the living thread.
色板： #0E2A38 deep teal-night, #1B4F5A teal, #C9A227 gold, #E9D9B4
parchment, #7A7F85 stone grey, #1E7A4C living green (6 colours, no blue-purple)
角色： 无 (no people — architecture, water, light, land only)

## Shot table (镜头表)
| 时间段 | 画面里的物 | 它在做什么 | 镜头 | 屏上字 | 做法 |
|---|---|---|---|---|---|
| 0.2-3.2 | frozen layered stone city, dark windows, thin dawn line | dawn line widens on horizon | 缓推 over rooftops | ألم يأن | scenes/city.js |
| 3.2-7.3 | city terraces, windows, mist | windows ignite one by one, gold wash spreads, mist lifts | 缓推+rise | تخشع قلوبهم | scenes/city.js |
| 7.3-10.6 | light strokes, main street channel | light rains down, gold water channel fills and flows | 横移 down to channel | نزل من الحق | scenes/city.js |
| 10.6-16.0 | ancient ruined quarter, broken domes | sun shadows sweep fast, centuries pass, dust drifts | 横移 left + 拉远 | أوتوا الكتاب | scenes/city.js |
| 16.0-20.8 | whole city, ground plane | colour drains to stone, cracks spread across ground, windows die | 拉远 rise | فقست قلوبهم | scenes/city.js |
| 20.8-26.1 | grey city aerial, few lit windows | last lights flicker, frost settles | 停 (hold wide) | كثير منهم | scenes/city.js |
| 26.1-32.0 | rain, channel, terraces, canopies | rain falls, channel floods gold, green wave spreads, canopies grow | 缓推 following channel | يحيي الأرض | scenes/city.js |
| 32.0-37.1 | star-tile sky pattern, light paths | tile constellation assembles, paths connect sky to city | 横移 up | بينا الآيات | scenes/city.js |
| 37.1-42.3 | living city panorama, gold channel, sunrise | city breathes, water flows, light holds | 拉远 to panorama, 停 | تعقلون | scenes/city.js |

## Honesty note
huashu-art-motion as installed here = SKILL.md + references only; its
scripts/engine were excluded at install (73MB assets/voice-API). So the
tool generates the direction, style grammar and object vocabulary above;
Muse codes the renderer (Remotion SVG) executing that brief. Report this
split plainly, never claim the tool rendered it alone.

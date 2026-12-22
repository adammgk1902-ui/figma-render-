# Figma Style 2.0 — template

Topic-agnostic Remotion + React Three Fiber template for 9:16, 60 fps cinematic explainers. Full manual: `../SYSTEM.md`.

## Start
```bash
npm install
npx tsc --noEmit                       # must pass
npx remotion studio src/index.ts       # look at Main, Test-HeroObject, Test-Human, Test-Cutaway, Test-Seams, PoseLab
```

## Compositions
| Id | What |
|---|---|
| `Main` | the three example scenes stitched with a whip and a fly-through, demo captions, card, micro-labels, grade |
| `Test-HeroObject` | orbiting PBR gearbox reveal with a light sweep |
| `Test-Human` | CC0 rigged human back squat with a detailed PBR barbell, balance-solved torso, camera dolly |
| `Test-Cutaway` | clipping-plane cutaway into a layered motor with 3D-anchored callouts |
| `Test-Seams` | 1.2 s around every transition, back to back (render this on GitHub before the full film) |
| `PoseLab` | stand / walk / reach / seated push, one second each (pose QA) |

## Stills, renders, QA
```bash
npx remotion bundle src/index.ts --out-dir /tmp/b
node scripts/stills.mjs /tmp/b Test-Human qa/h 0.5 0.6 2.3 3.0      # look at them
node scripts/track.mjs /tmp/b Test-Human 120 180 track.json && python3 scripts/jitter.py track.json
bash render.sh Test-HeroObject 100-160 1                             # short local range
# full film: .github/workflows/render.yml on GitHub Actions (chunks 16), then:
bash mux.sh video_silent.mp4 audio/master.wav out/final.mp4 && bash qa.sh out/final.mp4 qa
```
ARM Linux: `export REMOTION_CHROME=/path/to/arm64/chrome-headless-shell` (e.g. `python3 -m playwright install chromium-headless-shell`).

## Audio
See `audio/README_AUDIO.md`: Charon (`GEMINI_API_KEY` env var, never in files) → Kokoro fallback → align → timeline → captions → SFX → master.

## Licences
Bodies: CC0 (Innerscene / MakeHuman), see `public/models/LICENSES.md`. Add every new asset there with URL, licence sentence and date.
Remotion has its own licence terms for companies (https://remotion.dev/license); check them for commercial teams.

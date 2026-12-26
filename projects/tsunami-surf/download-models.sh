#!/bin/sh
set -e
mkdir -p public/models
B=https://huggingface.co/datasets/allenai/objaverse/resolve/main
curl -sL $B/glbs/000-150/91185ba35ece4a3792bbda7a205c830a.glb -o public/models/surfboard.glb
curl -sL $B/glbs/000-078/259de41be0c7410e86b7e79be33d6b3a.glb -o public/models/jet.glb
curl -sL $B/glbs/000-152/de1ffd344c41481892511f7fd332c136.glb -o public/models/sports-car.glb
curl -sL $B/glbs/000-073/4328dea00e47497dbeac73c556121bc9.glb -o public/models/smartphone.glb
ls -lh public/models

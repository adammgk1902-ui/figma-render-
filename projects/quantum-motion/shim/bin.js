#!/usr/bin/env node
const {execSync}=require('child_process');
const fs=require('fs');
const args=process.argv.slice(2);
if(args[0]==='browser'){console.log('browser ok (blender route)');process.exit(0);}
if(args[0]!=='render'){console.log('shim: ignoring',args.join(' '));process.exit(0);}
const out=args[3];
const fr=args.find(a=>a.startsWith('--frames='));
const [a,b]=fr.split('=')[1].split('-').map(Number);
const start=a+1,end=b+1;
console.log(`BLENDER CHUNK frames ${start}-${end} -> ${out}`);
const run=c=>execSync(c,{stdio:'inherit',shell:'/bin/bash'});
run(`sudo apt-get install -y -qq libxi6 libxxf86vm1 libxfixes3 libxrender1 libxkbcommon0 libsm6 libgl1 libegl1 fonts-liberation python3-pil xz-utils >/dev/null 2>&1 || true`);
if(!fs.existsSync('/tmp/blender/blender')){
  run(`mkdir -p /tmp/blender && curl -fsSL https://ftp.nluug.nl/pub/graphics/blender/release/Blender5.3/blender-5.3.1-linux-x64.tar.xz | tar -xJ -C /tmp/blender --strip-components=1`);
}
run(`/tmp/blender/blender --version | head -1`);
run(`rm -rf /tmp/frames /tmp/frames_ov && mkdir -p /tmp/frames`);
run(`/tmp/blender/blender -b --factory-startup -noaudio --python-exit-code 1 -P pro/scenes/scene_motion.py -- --out /tmp/frames --start ${start} --end ${end} --samples 24 --pct 60 --engine cycles 2>&1 | tail -n 60; echo BLENDER_PIPESTATUS=${PIPESTATUS[0]}; ls -lh /tmp/frames; free -m`);
run(`ls /tmp/frames | wc -l && test $(ls /tmp/frames | wc -l) -ge ${end-start+1}`);
run(`python3 overlay_motion.py /tmp/frames /tmp/frames_ov`);
run(`ffmpeg -y -loglevel error -framerate 30 -start_number ${start} -i /tmp/frames_ov/%04d.png -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -r 30 ${out}`);
run(`ls -lh ${out}`);

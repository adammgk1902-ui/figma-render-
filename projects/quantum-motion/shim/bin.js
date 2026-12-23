#!/usr/bin/env node
const {spawnSync}=require('child_process');
const fs=require('fs');
const args=process.argv.slice(2);
if(args[0]==='browser'){console.log('browser ok (blender route)');process.exit(0);}
if(args[0]!=='render'){console.log('shim: ignoring',args.join(' '));process.exit(0);}
const out=args[3];
const fr=args.find(a=>a.startsWith('--frames='));
const [a,b]=fr.split('=')[1].split('-').map(Number);
const start=a+1,end=b+1;
console.log(`BLENDER CHUNK frames ${start}-${end} -> ${out}`);
function esc(s){return String(s).slice(-1800).replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A');}
function run(c,allowFail){
  const r=spawnSync(c,{shell:'/bin/bash',encoding:'utf8',maxBuffer:64*1024*1024});
  const txt=(r.stdout||'')+(r.stderr||'');
  console.log(txt.slice(-4000));
  if(r.status!==0){
    console.log(`::error::CMD FAIL (${r.status}) ${c.slice(0,160)} :: ${esc(txt)}`);
    if(!allowFail) process.exit(1);
    return false;
  }
  return true;
}
run(`sudo apt-get install -y -qq libxi6 libxxf86vm1 libxfixes3 libxrender1 libxkbcommon0 libsm6 libgl1 libegl1 libwayland-client0 libdecor-0-0 fonts-liberation python3-pil xz-utils >/dev/null 2>&1 || true`,true);
let BIN=null;
const urls=[
 'https://ftp.nluug.nl/pub/graphics/blender/release/Blender5.3/blender-5.3.1-linux-x64.tar.xz',
 'https://mirrors.ocf.berkeley.edu/blender/release/Blender5.3/blender-5.3.1-linux-x64.tar.xz',
 'https://download.blender.org/release/Blender4.2/blender-4.2.5-linux-x64.tar.xz'
];
for(const u of urls){
  if(run(`rm -rf /tmp/blender && mkdir -p /tmp/blender && curl -fsSL --retry 2 --connect-timeout 20 "${u}" | tar -xJ -C /tmp/blender --strip-components=1 && ls /tmp/blender/blender`,true)){
    run(`ldd /tmp/blender/blender | grep -i "not found" || echo LDD_OK`,true);
    if(run(`/tmp/blender/blender --version`,true)){BIN='/tmp/blender/blender';break;}
  }
}
if(!BIN){
  if(run(`sudo apt-get update -qq && sudo apt-get install -y -qq blender && blender --version`,true)) BIN='blender';
}
if(!BIN){console.log('::error::NO BLENDER AVAILABLE');process.exit(1);}
console.log('USING BLENDER',BIN);
run(`rm -rf /tmp/frames /tmp/frames_ov && mkdir -p /tmp/frames`);
run(`${BIN} -b --factory-startup -noaudio --python-exit-code 1 -P pro/scenes/scene_motion.py -- --out /tmp/frames --start ${start} --end ${end} --samples 24 --pct 60 --engine cycles 2>&1 | tail -n 60; echo PIPE=\${PIPESTATUS[0]}; ls -lh /tmp/frames; free -m`);
run(`ls /tmp/frames | wc -l && test $(ls /tmp/frames | wc -l) -ge ${end-start+1}`);
run(`python3 overlay_motion.py /tmp/frames /tmp/frames_ov`);
run(`ffmpeg -y -loglevel error -framerate 30 -start_number ${start} -i /tmp/frames_ov/%04d.png -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -r 30 ${out}`);
run(`ls -lh ${out}`);

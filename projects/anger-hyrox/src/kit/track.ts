// Motion QA hook: when the render is started with inputProps {"track": true}, scenes log the screen position of the
// things that must move smoothly (a hand, a bar, a rider, the camera target). scripts/track.mjs collects the logs and
// scripts/jitter.py reports the 2nd difference of screen position (px/frame^2): the number that exposes pops and shake.
import {getInputProps} from 'remotion';
let on: boolean | null = null;
export const trackPoint = (frame: number, name: string, x: number, y: number) => {
  if (on === null) on = !!(getInputProps() as any)?.track;
  if (on) console.log(`TRACK ${frame} ${name} ${x.toFixed(2)} ${y.toFixed(2)}`);
};

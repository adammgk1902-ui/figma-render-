import {Config} from '@remotion/cli/config';
// JPEG frames are faster than PNG and fine for h264. --gl=swangle is passed on the CLI (software WebGL, works headless on any CPU).
Config.setVideoImageFormat('jpeg');
Config.setChromiumOpenGlRenderer('swangle');
// Local ARM Linux only: point at a chrome-headless-shell that matches your CPU, e.g.
// Config.setBrowserExecutable(process.env.REMOTION_CHROME ?? null);
if (process.env.REMOTION_CHROME) Config.setBrowserExecutable(process.env.REMOTION_CHROME);

import {loadFont as inter} from '@remotion/google-fonts/Inter';
import {loadFont as mono} from '@remotion/google-fonts/JetBrainsMono';
import {loadFont as kufi} from '@remotion/google-fonts/NotoKufiArabic';
export const INTER = inter('normal', {weights: ['300', '400', '500', '600', '700', '800'], subsets: ['latin', 'latin-ext']}).fontFamily;
export const MONO = mono('normal', {weights: ['400', '500'], subsets: ['latin']}).fontFamily;
export const KUFI = kufi('normal', {weights: ['500', '700', '800'], subsets: ['arabic', 'latin']}).fontFamily;
export const EMOJI = 'sans-serif';

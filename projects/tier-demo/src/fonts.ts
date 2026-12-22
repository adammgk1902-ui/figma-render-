import {loadFont as inter} from '@remotion/google-fonts/Inter';
import {loadFont as mono} from '@remotion/google-fonts/JetBrainsMono';
import {loadFont as emoji} from '@remotion/google-fonts/NotoColorEmoji';
export const INTER = inter('normal', {weights: ['400', '500', '600', '700', '800'], subsets: ['latin', 'latin-ext']}).fontFamily;
export const MONO = mono('normal', {weights: ['400', '500'], subsets: ['latin']}).fontFamily;
export const EMOJI = emoji().fontFamily;

import { byId } from '../ui/dom.ts';
import { createPlayerView } from '../ui/player-view.ts';

createPlayerView(byId('media', HTMLAudioElement));

export type Action =
  | 'toggle'
  | 'back'
  | 'forward'
  | 'louder'
  | 'quieter'
  | 'mute'
  | 'previous'
  | 'next'
  | 'shuffle'
  | 'fullscreen'
  | 'help';

/** What kind of element has the keyboard focus. */
export type Focus = 'page' | 'text' | 'button' | 'slider';

interface Shortcut {
  action: Action;
  /** Values of KeyboardEvent.key, letters in lower case. */
  keys: string[];
  /** How the keys are shown in the help dialog. */
  label: string;
  description: string;
  /** Whether holding the key down repeats the action. */
  repeats?: boolean;
}

export const SHORTCUTS: Shortcut[] = [
  { action: 'toggle', keys: [' ', 'k'], label: 'Space or K', description: 'Play or pause' },
  { action: 'back', keys: ['arrowleft'], label: '←', description: 'Back 5 seconds', repeats: true },
  { action: 'forward', keys: ['arrowright'], label: '→', description: 'Forward 5 seconds', repeats: true },
  { action: 'louder', keys: ['arrowup'], label: '↑', description: 'Volume up', repeats: true },
  { action: 'quieter', keys: ['arrowdown'], label: '↓', description: 'Volume down', repeats: true },
  { action: 'mute', keys: ['m'], label: 'M', description: 'Mute or unmute' },
  { action: 'previous', keys: ['p'], label: 'P', description: 'Previous' },
  { action: 'next', keys: ['n'], label: 'N', description: 'Next' },
  { action: 'shuffle', keys: ['s'], label: 'S', description: 'Shuffle on or off' },
  { action: 'fullscreen', keys: ['f'], label: 'F', description: 'Full screen on or off' },
  { action: 'help', keys: ['?'], label: '?', description: 'Show this list' },
];

type KeyPress = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'repeat'>;

/** Returns the action for a key press, or null when the key belongs to the browser or the focused control. */
export function shortcutFor(press: KeyPress, focus: Focus): Action | null {
  if (press.ctrlKey || press.metaKey || press.altKey || focus === 'text') return null;
  if (focus === 'button' && press.key === ' ') return null;
  if (focus === 'slider' && press.key.startsWith('Arrow')) return null;

  const shortcut = SHORTCUTS.find(({ keys }) => keys.includes(press.key.toLowerCase()));
  if (!shortcut || (press.repeat && !shortcut.repeats)) return null;
  return shortcut.action;
}

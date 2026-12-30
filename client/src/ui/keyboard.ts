import { type Action, type Focus, SHORTCUTS, shortcutFor } from '../player/shortcuts.ts';
import { showMessage } from './dialog.ts';

function focusKind(element: Element | null): Focus {
  if (element instanceof HTMLInputElement) return element.type === 'range' ? 'slider' : 'text';
  if (element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) return 'text';
  if (element instanceof HTMLButtonElement || element instanceof HTMLAnchorElement) return 'button';
  return 'page';
}

/** Runs the matching handler when a shortcut is pressed anywhere on the page. */
export function bindShortcuts(handlers: Partial<Record<Action, () => void>>): void {
  document.addEventListener('keydown', (event) => {
    if (document.querySelector('dialog[open]')) return;
    const action = shortcutFor(event, focusKind(document.activeElement));
    const handler = action && handlers[action];
    if (!handler) return;
    event.preventDefault();
    handler();
  });

  // After a mouse click the control would keep the focus, and Space would press it
  // again instead of pausing. Keyboard users (detail 0) keep their place.
  document.addEventListener('click', (event) => {
    if (event.detail > 0 && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
}

export function showShortcuts(available: (action: Action) => boolean): void {
  const list = document.createElement('dl');
  list.className = 'shortcuts';
  for (const { action, label, description } of SHORTCUTS) {
    if (!available(action)) continue;
    const key = document.createElement('dt');
    key.textContent = label;
    const meaning = document.createElement('dd');
    meaning.textContent = description;
    list.append(key, meaning);
  }
  showMessage('Keyboard shortcuts', list);
}

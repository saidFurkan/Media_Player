/** Finds an element by id and checks its type, so a typo fails loudly at startup. */
export function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`Missing ${type.name} #${id}`);
  return element;
}

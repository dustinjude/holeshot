/** Makes a piece of the page: a property where there is one, an attribute where not, `on` for what it listens to, then whatever goes inside. */
export const make = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Record<string, unknown> = {}, ...inside: (Node | string)[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(more)) {
    if (k === 'on') for (const [n, f] of Object.entries(v as Record<string, EventListener>)) e.addEventListener(n, f);
    else if (k in e) (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, String(v));
  }
  e.append(...inside);
  return e;
};

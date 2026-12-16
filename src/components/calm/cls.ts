/**
 * A CSS selector for a CSS-module class. A class that `composes` another (see type.module.css) is exported
 * as two names, "own other"; `.${s.title}` would then read as a descendant selector and match nothing.
 * This takes the class's own name only.
 */
export const cls = (name: string | undefined) => `.${(name ?? '').split(' ')[0]}`

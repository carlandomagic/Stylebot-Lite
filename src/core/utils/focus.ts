/**
 * Whether the target is a text-entry control. A combobox counts even when
 * it shows its value as something else, since typing on it edits that value.
 */
export const isFieldTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    target.getAttribute('role') === 'combobox');

/**
 * Consumes an Escape pressed in a field for the innermost section handling it,
 * so the sections around it leave it alone.
 */
export const consumeFieldEscape = (event: KeyboardEvent): boolean => {
  if (event.defaultPrevented || !isFieldTarget(event.target)) {
    return false;
  }

  event.preventDefault();
  return true;
};

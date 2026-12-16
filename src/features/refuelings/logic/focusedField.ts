/** Form fields whose error text is kept in view while they have the focus. */
export type RevealField = "odometerKm" | "stationName";

/**
 * The field in focus after `field` gained or lost the focus. A late blur of a field that no
 * longer has the focus is ignored, so the order of blur and focus events does not matter.
 */
export function focusAfter(
  current: RevealField | null,
  field: RevealField,
  isFocused: boolean,
): RevealField | null {
  if (isFocused) return field;
  return current === field ? null : current;
}

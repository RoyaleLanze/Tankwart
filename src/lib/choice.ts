/** The option whose value equals `value`, or undefined: narrows a plain string from a UI control. */
export function findOptionValue<T extends string>(
  options: readonly { value: T }[],
  value: string,
): T | undefined {
  return options.find((option) => option.value === value)?.value;
}

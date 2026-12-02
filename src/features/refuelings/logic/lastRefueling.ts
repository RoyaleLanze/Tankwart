import { type ConsumptionInput, sortChronologically } from "./consumption";

/**
 * The most recent refueling of a vehicle (any input order), or undefined without refuelings.
 * Same chronological order as the history and the consumption: the later date wins, on the same
 * day the higher odometer reading (ADR 0012), and only for input the database would reject the id.
 */
export function lastRefueling<T extends ConsumptionInput>(
  refuelings: readonly T[],
): T | undefined {
  return sortChronologically(refuelings).at(-1);
}

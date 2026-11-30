// Facts about the database units (ADR 0012), shared by calculation, formatting, parsing and validation.

export const ML_PER_LITER = 1000;
/** Tenths of a cent per cent (prices per liter are stored in tenths of a cent). */
export const TENTH_CENTS_PER_CENT = 10;
export const CENTS_PER_EURO = 100;
/** Prices per liter come from Tankerkönig in euros, e.g. 1.749 € = 1749 tenths of a cent. */
export const TENTH_CENTS_PER_EURO = CENTS_PER_EURO * TENTH_CENTS_PER_CENT;
export const METERS_PER_KM = 1000;
/** ml × (1/10 ct per L) = 1/10000 ct, so this factor converts between volume, price and total. */
export const ML_TENTH_CENTS_PER_CENT = 10_000;
/** Largest value of a Postgres `integer` column; larger values would fail on insert. */
export const MAX_DB_INTEGER = 2_147_483_647;
/** Digits after the comma when an amount in euros or a price per liter is written as input text. */
export const EURO_FRACTION_DIGITS = 2;
export const PRICE_PER_LITER_FRACTION_DIGITS = 3;
/** Digits after the comma when the spending per km is shown (`formatCostPerKm`). */
export const COST_PER_KM_FRACTION_DIGITS = 3;
/** Digits after the comma when a volume is shown in liters (`formatLiters`). */
export const LITER_FRACTION_DIGITS = 1;
/** A volume is shown in steps of this many ml; a limit shown to the user must round up to it. */
export const SHOWN_LITER_STEP_ML = ML_PER_LITER / 10 ** LITER_FRACTION_DIGITS;

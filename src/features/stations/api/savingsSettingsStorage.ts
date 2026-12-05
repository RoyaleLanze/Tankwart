// The only place that reads and writes the savings settings (ADR 0010, ADR 0022). localStorage
// is global once src/lib/supabase.ts has installed it. One key for the device: the settings are
// a display choice, not personal data, so they stay when another account signs in.
import {
  DEFAULT_SAVINGS_SETTINGS,
  parseSavingsSettings,
  serializeSavingsSettings,
  type SavingsSettings,
} from "../logic/savingsSettings";

export const SAVINGS_SETTINGS_KEY = "savings-settings";

/** Never throws: a broken storage gives the defaults. */
export function loadSavingsSettings(): SavingsSettings {
  try {
    return parseSavingsSettings(localStorage.getItem(SAVINGS_SETTINGS_KEY));
  } catch (error) {
    console.warn("Savings settings could not be loaded", error);
    return DEFAULT_SAVINGS_SETTINGS;
  }
}

/** A failed write is only logged: the choice then holds until the app is closed. */
export function saveSavingsSettings(settings: SavingsSettings): void {
  try {
    localStorage.setItem(SAVINGS_SETTINGS_KEY, serializeSavingsSettings(settings));
  } catch (error) {
    console.warn("Savings settings could not be saved", error);
  }
}

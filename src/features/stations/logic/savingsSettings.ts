// The two settings of the savings calculation (#100, ADR 0022): the share of the tank and the
// switch "Umweg einrechnen". Pure: reading and writing the device storage is the api's job.

import {
  SAVINGS_TANK_SHARE_PERCENT,
  TANK_SHARE_OPTIONS_PERCENT,
  type TankSharePercent,
} from "./cheapestStation";
import type { DetourSetting } from "./stationCost";

export type SavingsSettings = { tankSharePercent: TankSharePercent; detourSetting: DetourSetting };

/** 80 % of the tank (M10), the detour counted. */
export const DEFAULT_SAVINGS_SETTINGS: SavingsSettings = {
  tankSharePercent: SAVINGS_TANK_SHARE_PERCENT,
  detourSetting: "on",
};

function isTankShare(value: unknown): value is TankSharePercent {
  return TANK_SHARE_OPTIONS_PERCENT.some((option) => option === value);
}

function isDetourSetting(value: unknown): value is DetourSetting {
  return value === "on" || value === "off";
}

/**
 * Never throws: nothing stored or broken JSON give the defaults, and a value that is not one of
 * the offered choices falls back to its default on its own, so one bad field keeps the other.
 */
export function parseSavingsSettings(raw: string | null): SavingsSettings {
  if (raw === null) return DEFAULT_SAVINGS_SETTINGS;
  try {
    const stored: unknown = JSON.parse(raw);
    const { tankSharePercent, detourSetting } = (
      typeof stored === "object" && stored !== null ? stored : {}
    ) as Partial<Record<keyof SavingsSettings, unknown>>;
    return {
      tankSharePercent: isTankShare(tankSharePercent)
        ? tankSharePercent
        : DEFAULT_SAVINGS_SETTINGS.tankSharePercent,
      detourSetting: isDetourSetting(detourSetting)
        ? detourSetting
        : DEFAULT_SAVINGS_SETTINGS.detourSetting,
    };
  } catch {
    return DEFAULT_SAVINGS_SETTINGS;
  }
}

export function serializeSavingsSettings(settings: SavingsSettings): string {
  return JSON.stringify(settings);
}

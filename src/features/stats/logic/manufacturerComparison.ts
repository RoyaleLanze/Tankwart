// Comparison of the 12-month average consumption with the manufacturer figure (home tile, #103).

/** Up to this difference (0,1 L/100 km) the average counts as the manufacturer figure. */
export const MANUFACTURER_EQUAL_TOLERANCE_ML = 100;

export type ManufacturerComparison = {
  /** "above": the vehicle uses more than the manufacturer states, "below": less. */
  kind: "above" | "below" | "equal";
  /** Absolute difference in whole ml per 100 km. */
  differenceMl: number;
};

/** Null without a usable average or manufacturer figure (missing, not finite, zero or negative), so the tile shows no line. */
export function compareWithManufacturer(
  averageMlPer100Km: number | null,
  manufacturerMlPer100Km: number | null,
): ManufacturerComparison | null {
  if (averageMlPer100Km === null || manufacturerMlPer100Km === null) return null;
  if (!Number.isFinite(averageMlPer100Km) || !Number.isFinite(manufacturerMlPer100Km)) return null;
  if (averageMlPer100Km <= 0 || manufacturerMlPer100Km <= 0) return null;

  // Whole ml first, so the tolerance border is not decided by floating point noise.
  const differenceMl = Math.round(Math.abs(averageMlPer100Km - manufacturerMlPer100Km));
  if (differenceMl <= MANUFACTURER_EQUAL_TOLERANCE_ML) return { kind: "equal", differenceMl };
  return {
    kind: averageMlPer100Km > manufacturerMlPer100Km ? "above" : "below",
    differenceMl,
  };
}

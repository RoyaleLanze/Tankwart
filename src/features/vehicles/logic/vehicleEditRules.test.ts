import { maxVolumeMl } from "@/features/refuelings/logic/rules";

import { vehicleEditErrors } from "./vehicleEditRules";

const vehicle = { initialOdometerKm: 84000, tankCapacityMl: 50000 };
const refueling = (odometerKm: number, volumeMl: number) => ({ odometerKm, volumeMl });

const odometerError = (limit: number) => ({
  code: "initialOdometerAboveRefueling",
  limit,
});
const tankError = (limit: number) => ({ code: "tankCapacityBelowRefueling", limit });

describe("vehicleEditErrors", () => {
  it("accepts any edit without refuelings", () => {
    expect(vehicleEditErrors({ initialOdometerKm: 999999, tankCapacityMl: 1 }, [])).toEqual({});
  });

  it("accepts values that fit all refuelings", () => {
    expect(vehicleEditErrors(vehicle, [refueling(84500, 40000)])).toEqual({});
  });

  describe("initial odometer", () => {
    it("accepts an odometer equal to the lowest refueling", () => {
      expect(vehicleEditErrors(vehicle, [refueling(84000, 40000)])).toEqual({});
    });

    it("rejects an odometer 1 km above the lowest refueling and names that refueling", () => {
      expect(vehicleEditErrors(vehicle, [refueling(83999, 40000)])).toEqual({
        initialOdometerKm: odometerError(83999),
      });
    });

    it("names the lowest of several refuelings, in any order", () => {
      const refuelings = [
        refueling(90000, 40000),
        refueling(83000, 40000),
        refueling(85000, 40000),
      ];
      expect(vehicleEditErrors(vehicle, refuelings).initialOdometerKm).toEqual(
        odometerError(83000),
      );
    });
  });

  describe("tank capacity", () => {
    it("accepts a refueling of exactly 110 %", () => {
      expect(vehicleEditErrors(vehicle, [refueling(84500, 55000)])).toEqual({});
    });

    it("rejects a refueling 1 ml above 110 %", () => {
      expect(vehicleEditErrors(vehicle, [refueling(84500, 55001)])).toEqual({
        tankCapacityLiters: tankError(50100),
      });
    });

    it("rounds the limit down for a tank that is not a round number", () => {
      // 50001 ml * 110 % = 55001.1 ml, so 55001 ml is the last accepted volume
      const tank = { initialOdometerKm: 84000, tankCapacityMl: 50001 };
      expect(vehicleEditErrors(tank, [refueling(84500, 55001)])).toEqual({});
      expect(vehicleEditErrors(tank, [refueling(84500, 55002)])).toEqual({
        tankCapacityLiters: tankError(50100),
      });
    });

    it("names the tank for the largest of several refuelings", () => {
      const refuelings = [
        refueling(84500, 30000),
        refueling(85000, 56000),
        refueling(85500, 20000),
      ];
      // 56000 ml / 110 % = 50909.09 ml: at least 50910 ml, shown rounded up as 51,0 L
      expect(vehicleEditErrors(vehicle, refuelings).tankCapacityLiters).toEqual(tankError(51000));
    });

    it("keeps a limit that is already a whole tenth of a liter", () => {
      // 55000 ml / 110 % = 50000 ml exactly
      const tank = { initialOdometerKm: 84000, tankCapacityMl: 49999 };
      expect(vehicleEditErrors(tank, [refueling(84500, 55000)]).tankCapacityLiters).toEqual(
        tankError(50000),
      );
    });

    // The shown limit is what the user types next, so it must pass the refueling rule.
    it.each([55001, 55010, 55109, 55110, 56000, 99999])(
      "names a limit that fits a refueling of %i ml",
      (volumeMl) => {
        const tank = { initialOdometerKm: 84000, tankCapacityMl: 1 };
        const limit = vehicleEditErrors(tank, [refueling(84500, volumeMl)]).tankCapacityLiters
          ?.limit;
        expect(limit).toBeDefined();
        expect(maxVolumeMl(limit ?? 0)).toBeGreaterThanOrEqual(volumeMl);
        // Never more than one shown step above the real minimum.
        expect(maxVolumeMl((limit ?? 0) - 100)).toBeLessThan(volumeMl);
      },
    );
  });

  it("reports both fields at once", () => {
    expect(vehicleEditErrors(vehicle, [refueling(80000, 60000)])).toEqual({
      initialOdometerKm: odometerError(80000),
      tankCapacityLiters: tankError(54600),
    });
  });
});

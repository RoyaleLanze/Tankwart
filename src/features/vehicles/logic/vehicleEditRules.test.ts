import { maxVolumeMl } from "@/features/refuelings/logic/rules";
import { MAX_DB_INTEGER } from "@/lib/units";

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

  describe("edge cases", () => {
    it("names the limits of different refuelings when the lowest km and the largest volume differ", () => {
      const refuelings = [
        refueling(83000, 20000),
        refueling(90000, 60000),
        refueling(85000, 30000),
      ];
      expect(vehicleEditErrors(vehicle, refuelings)).toEqual({
        initialOdometerKm: odometerError(83000),
        tankCapacityLiters: tankError(54600),
      });
    });

    it("names the shared km when two refuelings have the lowest odometer", () => {
      const refuelings = [refueling(83000, 40000), refueling(83000, 41000), refueling(90000, 1)];
      expect(vehicleEditErrors(vehicle, refuelings).initialOdometerKm).toEqual(
        odometerError(83000),
      );
    });

    it("rounds the limit one above an exact tenth boundary up to the next tenth", () => {
      // 55111 ml / 110 % = 50100.9 ml, so 50101 ml is needed and shown as 50,2 L
      const tank = { initialOdometerKm: 84000, tankCapacityMl: 1 };
      expect(vehicleEditErrors(tank, [refueling(84500, 55111)]).tankCapacityLiters).toEqual(
        tankError(50200),
      );
    });

    it("keeps the limit within the database integer for an extreme volume", () => {
      const tank = { initialOdometerKm: 84000, tankCapacityMl: 1 };
      const limit = vehicleEditErrors(tank, [refueling(84500, MAX_DB_INTEGER)]).tankCapacityLiters
        ?.limit;
      expect(limit).toBeLessThanOrEqual(MAX_DB_INTEGER);
      expect(maxVolumeMl(limit ?? 0)).toBeGreaterThanOrEqual(MAX_DB_INTEGER);
    });

    it("accepts a tank equal to the named limit", () => {
      const refuelings = [refueling(84500, 56000)];
      const limit = vehicleEditErrors(vehicle, refuelings).tankCapacityLiters?.limit ?? 0;
      expect(vehicleEditErrors({ ...vehicle, tankCapacityMl: limit }, refuelings)).toEqual({});
    });

    it("accepts an initial odometer of 0 with a refueling at 0 km", () => {
      expect(
        vehicleEditErrors({ initialOdometerKm: 0, tankCapacityMl: 50000 }, [refueling(0, 40000)]),
      ).toEqual({});
    });
  });

  it("reports both fields at once", () => {
    expect(vehicleEditErrors(vehicle, [refueling(80000, 60000)])).toEqual({
      initialOdometerKm: odometerError(80000),
      tankCapacityLiters: tankError(54600),
    });
  });
});

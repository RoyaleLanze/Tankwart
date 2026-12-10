import { act, renderHook } from "@testing-library/react-native";

import type { Vehicle } from "@/features/vehicles/types";

import type { SaveOutcome } from "../logic/saveOutcome";
import type { Refueling } from "../types";
import { useRefuelingForm, type RefuelingFormSource } from "./useRefuelingForm";

const INITIAL_KM = 50_000;

const vehicle: Vehicle = {
  id: "v1",
  name: "Golf",
  fuelType: "e10",
  initialOdometerKm: INITIAL_KM,
  tankCapacityMl: 50_000,
  makeModel: null,
  licensePlate: null,
  manufacturerConsumptionMlPer100Km: null,
  createdAt: "2026-01-01",
};

const refueling = (id: string, refueledOn: string, odometerKm: number): Refueling => ({
  id,
  vehicleId: "v1",
  refueledOn,
  odometerKm,
  volumeMl: 40_000,
  pricePerLiterTenthCents: 1749,
  totalCents: 6996,
  stationId: null,
  stationName: "Aral",
  stationAddress: null,
  isFullTank: true,
  previousMissed: false,
  note: null,
  createdAt: "",
  receiptPath: null,
});

const refuelings = [refueling("a", "2026-11-10", 51_000), refueling("b", "2026-11-20", 52_000)];

const source = (id: string, refueledOn: string): RefuelingFormSource => ({
  id,
  defaultValues: {
    refueledOn,
    volumeLiters: "",
    pricePerLiter: "",
    totalEuros: "",
    odometerKm: "",
    stationId: null,
    stationName: "",
    stationAddress: "",
    isFullTank: true,
    previousMissed: false,
    note: "",
  },
  save: async (): Promise<SaveOutcome> => ({ status: "saved" }),
});

describe("useRefuelingForm last-odometer hint", () => {
  it("follows the entered date", async () => {
    const { result } = await renderHook(() =>
      useRefuelingForm(vehicle, refuelings, source("new", "2026-12-01")),
    );
    expect(result.current.lastOdometer).toEqual({ km: 52_000, source: "refueling" });

    await act(async () => result.current.setValue("refueledOn", "2026-11-15"));
    expect(result.current.lastOdometer).toEqual({ km: 51_000, source: "refueling" });

    await act(async () => result.current.setValue("refueledOn", "2026-11-01"));
    expect(result.current.lastOdometer).toEqual({ km: INITIAL_KM, source: "initial" });
  });

  it("leaves the refueling being edited out, so its own reading is not the last one", async () => {
    const { result } = await renderHook(() =>
      useRefuelingForm(vehicle, refuelings, source("b", "2026-11-20")),
    );

    expect(result.current.lastOdometer).toEqual({ km: 51_000, source: "refueling" });
  });

  it("falls back to the initial odometer when the edited refueling is the only one", async () => {
    const { result } = await renderHook(() =>
      useRefuelingForm(vehicle, [refueling("a", "2026-11-10", 51_000)], source("a", "2026-11-10")),
    );

    expect(result.current.lastOdometer).toEqual({ km: INITIAL_KM, source: "initial" });
  });
});

import { act, renderHook, waitFor } from "@testing-library/react-native";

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

describe("useRefuelingForm submit", () => {
  async function renderFilledForm(save: RefuelingFormSource["save"]) {
    const { result } = await renderHook(() =>
      useRefuelingForm(vehicle, refuelings, { ...source("new", "2026-12-01"), save }),
    );
    await act(async () => {
      result.current.setValue("refueledOn", "2026-11-25");
      result.current.setValue("volumeLiters", "40");
      result.current.setValue("pricePerLiter", "1,749");
      result.current.setValue("totalEuros", "69,96");
      result.current.setValue("odometerKm", "52500");
      result.current.setValue("stationName", "Aral");
    });
    return result;
  }

  it("returns null for a second submit while the first one is still saving", async () => {
    let finishSave: (outcome: SaveOutcome) => void = () => undefined;
    const save = jest.fn(() => new Promise<SaveOutcome>((resolve) => (finishSave = resolve)));
    const result = await renderFilledForm(save);

    let first: Promise<unknown> = Promise.resolve();
    let second: unknown = "not run";
    try {
      await act(async () => {
        first = result.current.submit();
        second = await result.current.submit();
      });
      await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
      expect(second).toBeNull();
    } finally {
      await act(async () => {
        finishSave({ status: "saved" });
        await first;
      });
    }
    await expect(first).resolves.toBe("saved");
  });

  it("accepts a new submit once the first one has ended", async () => {
    const save = jest.fn(async (): Promise<SaveOutcome> => ({ status: "failed", message: "x" }));
    const result = await renderFilledForm(save);
    await act(async () => void (await result.current.submit()));
    await act(async () => void (await result.current.submit()));
    expect(save).toHaveBeenCalledTimes(2);
  });
});

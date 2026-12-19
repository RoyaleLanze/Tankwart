import { act, renderHook } from "@testing-library/react-native";

import type { Vehicle } from "@/features/vehicles/types";

import { defaultFormValues } from "../logic/formSchema";
import type { RefuelingFormValues } from "../logic/formValues";
import type { RefuelHereStation } from "../logic/prefill";
import { useNewRefuelingForm } from "./useNewRefuelingForm";

// Only the start values and the station link are under test: draft storage, saving, the
// nearest-station search and the recent stations are stand-ins.
const mockDraft = {
  restored: null as RefuelingFormValues | null,
  save: jest.fn(),
  clear: jest.fn(),
  finish: jest.fn(),
};
const mockSave = jest.fn();
let mockReceiptEdits = 0;
jest.mock("./useRefuelingDraft", () => ({ useRefuelingDraft: () => mockDraft }));
jest.mock("./useNewRefuelingSave", () => ({
  useNewRefuelingSave: () => ({
    save: mockSave,
    receipt: { hasPhoto: true, isOffline: false },
    receiptEdits: mockReceiptEdits,
  }),
}));
jest.mock("./useNearestStationField", () => ({
  useNearestStationField: () => ({ field: undefined, cancel: jest.fn() }),
}));
jest.mock("./useRecentStations", () => ({ useRecentStations: () => undefined }));
jest.mock("@/lib/today", () => ({ todayIsoDate: () => "2026-11-30" }));

const vehicle: Vehicle = {
  id: "v1",
  name: "Golf",
  fuelType: "e10",
  initialOdometerKm: 50_000,
  tankCapacityMl: 50_000,
  makeModel: null,
  licensePlate: null,
  manufacturerConsumptionMlPer100Km: null,
  createdAt: "2026-01-01",
};
const station: RefuelHereStation = {
  id: "st-1",
  name: "Aral",
  street: "Hauptstraße",
  houseNumber: "12",
  place: "Dortmund",
  pricesTenthCents: { e5: 1799, e10: 1749, diesel: null },
  fetchedAt: new Date("2026-11-30T09:52:00Z"),
};
const otherDraft: RefuelingFormValues = {
  ...defaultFormValues("2026-11-29"),
  stationId: "st-9",
  stationName: "Shell",
};

function withE10Price(tenthCents: number | null): RefuelHereStation {
  return { ...station, pricesTenthCents: { ...station.pricesTenthCents, e10: tenthCents } };
}

async function renderForm(chosen?: RefuelHereStation) {
  return (await renderHook(() => useNewRefuelingForm("u1", vehicle, [], chosen))).result;
}

// 40 L and 50.500 km are valid: the vehicle starts at 50.000 km, so the odometer increases.
async function fillValidAmounts(form: Awaited<ReturnType<typeof renderForm>>) {
  await act(() => {
    form.current.setValue("volumeLiters", "40");
    form.current.setValue("odometerKm", "50500");
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSave.mockReset();
  mockSave.mockResolvedValue({ status: "saved" });
  mockDraft.restored = null;
  mockReceiptEdits = 0;
});

describe("useNewRefuelingForm with a station (Refuel here)", () => {
  it("starts with station, address and the price of the vehicle's fuel", async () => {
    const form = await renderForm(station);

    expect(form.current.getValues()).toMatchObject({
      stationId: "st-1",
      stationName: "Aral",
      stationAddress: "Hauptstraße 12, Dortmund",
      pricePerLiter: "1,749",
    });
    expect(form.current.showRestored).toBe(false);
  });

  it("ignores a stored draft of another station and leaves it stored", async () => {
    mockDraft.restored = otherDraft;

    const form = await renderForm(station);

    expect(form.current.getValues()).toMatchObject({ stationId: "st-1", stationName: "Aral" });
    expect(form.current.showRestored).toBe(false);
    expect(mockDraft.clear).not.toHaveBeenCalled();
  });
});

describe("useNewRefuelingForm without a station", () => {
  it("restores the draft", async () => {
    mockDraft.restored = otherDraft;

    const form = await renderForm();

    expect(form.current.getValues()).toMatchObject({ stationId: "st-9", stationName: "Shell" });
    expect(form.current.showRestored).toBe(true);
  });
});

describe("useNewRefuelingForm prefilled station: name edit and price", () => {
  it("turns the station into free text when the user types another name", async () => {
    const form = await renderForm(station);

    await act(() => form.current.setValue("stationName", "Shell"));

    expect(form.current.getValues()).toMatchObject({ stationId: null, stationAddress: "" });
  });

  it("names the station of the prefilled price until the user changes it", async () => {
    const form = await renderForm(station);
    expect(form.current.priceOrigin).toMatchObject({ stationName: "Aral", priceText: "1,749" });

    await act(() => form.current.setValue("pricePerLiter", "1,759"));
    expect(form.current.priceOrigin).toBeNull();

    await act(() => form.current.setValue("pricePerLiter", "1,749"));
    expect(form.current.priceOrigin).toMatchObject({ stationName: "Aral" });
  });

  it("shows no origin for a cleared price and brings it back for the original text", async () => {
    const form = await renderForm(station);

    await act(() => form.current.setValue("pricePerLiter", ""));
    expect(form.current.priceOrigin).toBeNull();

    await act(() => form.current.setValue("pricePerLiter", "1,749"));
    expect(form.current.priceOrigin).toMatchObject({ stationName: "Aral" });
  });

  it("has no price origin if the station does not sell the fuel", async () => {
    expect((await renderForm(withE10Price(null))).current.priceOrigin).toBeNull();
  });

  it("has no price origin without a station", async () => {
    expect((await renderForm()).current.priceOrigin).toBeNull();
  });

  it("starts with an empty price if the station does not sell the fuel", async () => {
    const form = await renderForm(withE10Price(null));

    expect(form.current.getValues("pricePerLiter")).toBe("");
  });

  it("does not save a prefilled price above 4,00 EUR and reports it at the price field", async () => {
    const form = await renderForm(withE10Price(4001));
    await fillValidAmounts(form);

    await act(() => form.current.submit());

    expect(form.current.getValues("pricePerLiter")).toBe("4,001");
    expect(form.current.control.getFieldState("pricePerLiter").error?.message).toBe(
      "priceOutOfRange",
    );
    expect(mockSave).not.toHaveBeenCalled();
  });

  it("saves a prefilled price of exactly 4,00 EUR", async () => {
    const form = await renderForm(withE10Price(4000));
    await fillValidAmounts(form);

    await act(() => form.current.submit());

    expect(mockSave).toHaveBeenCalledWith(
      expect.objectContaining({ pricePerLiterTenthCents: 4000, stationId: "st-1" }),
    );
  });
});

describe("useNewRefuelingForm save error", () => {
  it("drops the error above the save button when the user changes the photo, e.g. replaces it", async () => {
    mockSave.mockResolvedValue({ status: "failed", message: "Foto entfernen" });
    const hook = await renderHook(() => useNewRefuelingForm("u1", vehicle, [], station));
    await fillValidAmounts(hook.result);
    await act(() => hook.result.current.submit());
    expect(hook.result.current.submitError).toBe("Foto entfernen");

    await hook.rerender({});
    expect(hook.result.current.submitError).toBe("Foto entfernen");

    mockReceiptEdits = 1;
    await hook.rerender({});
    expect(hook.result.current.submitError).toBeUndefined();
  });
});

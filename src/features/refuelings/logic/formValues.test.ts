import { MAX_DB_INTEGER } from "@/lib/units";

import type { RefuelingInput } from "../types";
import { createRefuelingFormSchema } from "./formSchema";
import { formValuesOf, pricePerLiterInputText, type RefuelingFormValues } from "./formValues";
import { withoutRefueling, type RefuelingContext } from "./rules";

const context: RefuelingContext = {
  today: () => "2026-11-25",
  tankCapacityMl: 80_000,
  initialOdometerKm: 80_000,
  otherRefuelings: [],
};

const stored: RefuelingInput = {
  refueledOn: "2026-11-20",
  volumeMl: 52_430,
  pricePerLiterTenthCents: 1749,
  totalCents: 9_170,
  odometerKm: 84_230,
  stationName: "Aral",
  stationId: "abc-123",
  stationAddress: "Hauptstr. 1, Stuttgart",
  isFullTank: false,
  previousMissed: true,
  note: "Regen",
};

/** Prefills the edit form with `row`, applies the user's `edit`, validates: saved data or form field -> code. */
function roundTrip(
  row: RefuelingInput,
  ctx: RefuelingContext = context,
  edit: Partial<RefuelingFormValues> = {},
) {
  const result = createRefuelingFormSchema(ctx).safeParse({ ...formValuesOf(row, ","), ...edit });
  return result.success
    ? { data: result.data, errors: {} }
    : {
        data: undefined,
        errors: Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message])),
      };
}

describe("formValuesOf", () => {
  it("writes the amounts as German input text without unit or grouping", () => {
    expect(formValuesOf(stored, ",")).toEqual({
      refueledOn: "2026-11-20",
      volumeLiters: "52,43",
      pricePerLiter: "1,749",
      totalEuros: "91,70",
      odometerKm: "84230",
      stationId: "abc-123",
      stationName: "Aral",
      stationAddress: "Hauptstr. 1, Stuttgart",
      isFullTank: false,
      previousMissed: true,
      note: "Regen",
    });
  });

  it("turns missing optional fields into empty text", () => {
    const values = formValuesOf(
      { ...stored, stationId: null, stationAddress: null, note: null },
      ",",
    );
    expect(values).toMatchObject({ stationId: null, stationAddress: "", note: "" });
  });

  it("writes whole liters without decimals, euros with two and the price with three", () => {
    const values = formValuesOf(
      {
        ...stored,
        volumeMl: 40_000,
        totalCents: 7_000,
        pricePerLiterTenthCents: 1_700,
      },
      ",",
    );
    expect(values).toMatchObject({
      volumeLiters: "40",
      totalEuros: "70,00",
      pricePerLiter: "1,700",
    });
  });

  it.each([
    [{ volumeMl: 1_500 }, { volumeLiters: "1,5" }],
    [{ totalCents: 7 }, { totalEuros: "0,07" }],
    [{ totalCents: 10_010 }, { totalEuros: "100,10" }],
    [{ pricePerLiterTenthCents: 1_050 }, { pricePerLiter: "1,050" }],
    [{ pricePerLiterTenthCents: 1_500 }, { pricePerLiter: "1,500" }],
  ])("pads %j only up to the minimum decimals", (row, text) => {
    expect(formValuesOf({ ...stored, ...row }, ",")).toMatchObject(text);
  });

  it("is undone by the form schema: unchanged values save as the stored ones", () => {
    expect(roundTrip(stored)).toEqual({ data: stored, errors: {} });
  });

  it("keeps null fields null on the way back", () => {
    const withNulls = { ...stored, stationId: null, stationAddress: null, note: null };
    expect(roundTrip(withNulls)).toEqual({ data: withNulls, errors: {} });
  });

  it.each([1, 3, 999, 52_001, 1_234_567])("round-trips %i ml exactly", (volumeMl) => {
    const bigTank = { ...context, tankCapacityMl: 2_000_000 };
    expect(roundTrip({ ...stored, volumeMl, totalCents: 1_000 }, bigTank).data?.volumeMl).toBe(
      volumeMl,
    );
  });

  it.each([
    [true, false],
    [true, true],
    [false, false],
    [false, true],
  ])("keeps full tank %s with previous missed %s", (isFullTank, previousMissed) => {
    const row = { ...stored, isFullTank, previousMissed };
    expect(roundTrip(row)).toEqual({ data: row, errors: {} });
  });
});

describe("editing with all three amounts filled", () => {
  const inconsistent = {
    ...stored,
    volumeMl: 10_000,
    pricePerLiterTenthCents: 1_500,
    totalCents: 99_999,
  };

  it("keeps a stored triple that does not multiply out, nothing is recomputed", () => {
    expect(roundTrip(inconsistent)).toEqual({ data: inconsistent, errors: {} });
  });

  it.each([
    [{ volumeLiters: "20" }, { volumeMl: 20_000 }],
    [{ pricePerLiter: "2,000" }, { pricePerLiterTenthCents: 2_000 }],
    [{ totalEuros: "5,00" }, { totalCents: 500 }],
  ])("changing %j changes only that amount", (edit, changed) => {
    expect(roundTrip(inconsistent, context, edit).data).toEqual({ ...inconsistent, ...changed });
  });

  it.each([
    [{ totalEuros: "" }, { totalCents: 9_170 }],
    [{ volumeLiters: "" }, { volumeMl: 52_430 }],
    [{ pricePerLiter: "" }, { pricePerLiterTenthCents: 1_749 }],
  ])("clearing %j recomputes it from the other two", (edit, expected) => {
    expect(roundTrip(stored, context, edit).data).toEqual({ ...stored, ...expected });
  });

  it("reports a recomputed amount that breaks a rule at its field with its own code", () => {
    const edit = { volumeLiters: "", totalEuros: "2000,00" };
    expect(roundTrip(stored, context, edit).errors).toEqual({
      volumeLiters: "computedAmountInvalid",
    });
  });
});

describe("pricePerLiterInputText", () => {
  it.each([
    [500, "0,500"],
    [999, "0,999"],
    [4_000, "4,000"],
    [4_001, "4,001"],
  ])("writes %d tenths of a cent as %s", (tenthCents, text) => {
    expect(pricePerLiterInputText(tenthCents, ",")).toBe(text);
  });

  it("uses the given decimal separator", () => {
    expect(pricePerLiterInputText(999, ".")).toBe("0.999");
  });
});

describe("limits when a stored refueling is saved again", () => {
  const withNeighbours = {
    otherRefuelings: [
      { refueledOn: "2026-11-10", odometerKm: 84_000 },
      { refueledOn: "2026-11-30", odometerKm: 85_000 },
    ],
  };
  const sameDay = (odometerKm: number) => ({
    otherRefuelings: [{ refueledOn: "2026-11-20", odometerKm }],
  });

  it.each<[string, Partial<RefuelingInput>, Partial<RefuelingContext>, Record<string, string>]>([
    ["price 0,50 EUR", { pricePerLiterTenthCents: 500 }, {}, {}],
    ["price 0,499 EUR", { pricePerLiterTenthCents: 499 }, {}, { pricePerLiter: "priceOutOfRange" }],
    ["price 4,00 EUR", { pricePerLiterTenthCents: 4_000 }, {}, {}],
    [
      "price 4,001 EUR",
      { pricePerLiterTenthCents: 4_001 },
      {},
      { pricePerLiter: "priceOutOfRange" },
    ],
    ["total 1 ct", { totalCents: 1 }, {}, {}],
    ["total 5 ct", { totalCents: 5 }, {}, {}],
    ["total 10 ct", { totalCents: 10 }, {}, {}],
    ["total 100 ct", { totalCents: 100 }, {}, {}],
    ["total 0 ct", { totalCents: 0 }, {}, { totalEuros: "totalNotPositive" }],
    ["volume 1 ml", { volumeMl: 1 }, {}, {}],
    ["volume 100 ml", { volumeMl: 100 }, {}, {}],
    ["volume 0 ml", { volumeMl: 0 }, {}, { volumeLiters: "volumeNotPositive" }],
    ["volume = tank", { volumeMl: 80_000 }, {}, {}],
    ["volume = tank x 1,1", { volumeMl: 88_000 }, {}, {}],
    ["volume above tank x 1,1", { volumeMl: 88_001 }, {}, { volumeLiters: "volumeAboveTank" }],
    ["total = MAX_DB_INTEGER", { totalCents: MAX_DB_INTEGER }, {}, {}],
    [
      "total above MAX_DB_INTEGER",
      { totalCents: MAX_DB_INTEGER + 1 },
      {},
      { totalEuros: "valueTooLarge" },
    ],
    ["km = MAX_DB_INTEGER", { odometerKm: MAX_DB_INTEGER }, {}, {}],
    [
      "km above MAX_DB_INTEGER",
      { odometerKm: MAX_DB_INTEGER + 1 },
      {},
      { odometerKm: "valueTooLarge" },
    ],
    ["km 0 with initial 0", { odometerKm: 0 }, { initialOdometerKm: 0 }, {}],
    ["date today", { refueledOn: "2026-11-25" }, {}, {}],
    ["date tomorrow", { refueledOn: "2026-11-26" }, {}, { refueledOn: "dateInFuture" }],
    [
      "tank shrunk below the volume (ADR 0012)",
      {},
      { tankCapacityMl: 40_000 },
      { volumeLiters: "volumeAboveTank" },
    ],
    [
      "initial km raised above the km (ADR 0012)",
      {},
      { initialOdometerKm: 90_000 },
      { odometerKm: "odometerBelowInitial" },
    ],
    ["km between its neighbours", {}, withNeighbours, {}],
    [
      "km equal to the earlier refueling",
      { odometerKm: 84_000 },
      withNeighbours,
      { odometerKm: "odometerNotAbovePrevious:84000:85000" },
    ],
    [
      "km equal to the later refueling",
      { odometerKm: 85_000 },
      withNeighbours,
      { odometerKm: "odometerNotBelowNext:84000:85000" },
    ],
    [
      "same day, same km as another",
      {},
      sameDay(84_230),
      { odometerKm: "odometerDuplicateSameDay" },
    ],
    ["same day, other km", {}, sameDay(84_231), {}],
  ])("%s", (_name, change, contextChange, errors) => {
    const row = { ...stored, ...change };
    const result = roundTrip(row, { ...context, ...contextChange });
    expect(result.errors).toEqual(errors);
    if (Object.keys(errors).length === 0) expect(result.data).toEqual(row);
  });

  it("lets the user fix a refueling made invalid by a vehicle change", () => {
    const smallTank = { ...context, tankCapacityMl: 40_000 };
    expect(roundTrip(stored, smallTank, { volumeLiters: "44", totalEuros: "" }).errors).toEqual({});
  });

  it("clashes with itself unless it is left out of the neighbours", () => {
    const self = { id: "r1", refueledOn: stored.refueledOn, odometerKm: stored.odometerKm };
    const clash = roundTrip(stored, { ...context, otherRefuelings: [self] });
    const fixed = roundTrip(stored, {
      ...context,
      otherRefuelings: withoutRefueling([self], "r1"),
    });
    expect(clash.errors).toEqual({ odometerKm: "odometerDuplicateSameDay" });
    expect(fixed.errors).toEqual({});
  });
});

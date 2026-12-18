import { act, renderHook } from "@testing-library/react-native";
import { useForm, type Resolver } from "react-hook-form";

import { suggestionHint } from "@/features/stations/messages";
import type { StationSuggestion } from "@/features/stations/logic/stationSuggestion";

import { defaultFormValues } from "../logic/formSchema";
import type { RefuelingFormValues } from "../logic/formValues";
import type { RefuelingInput } from "../types";
import { useNearestStationField } from "./useNearestStationField";

const mockSuggest = jest.fn();
jest.mock("@/features/stations/hooks/useStationSuggestion", () => ({
  useStationSuggestion: () => ({ suggest: mockSuggest, isSuggesting: false }),
}));

const resolver: Resolver<RefuelingFormValues, unknown, RefuelingInput> = async (values) => ({
  values: {},
  errors: values.stationName
    ? {}
    : { stationName: { type: "required", message: "Bitte die Tankstelle angeben." } },
});
const found: StationSuggestion = {
  kind: "found",
  fetchedAt: new Date("2026-11-30T10:00:00Z"),
  approximate: false,
  isPriceFresh: true,
  station: {
    id: "st-1",
    name: "Aral",
    brand: null,
    street: "Hauptstraße",
    houseNumber: "12",
    place: "Dortmund",
    isOpen: true,
    distanceMeters: 800,
    pricesTenthCents: { e5: 1799, e10: 1749, diesel: null },
  },
};
const noStation: StationSuggestion = { kind: "none" };
const denied: StationSuggestion = {
  kind: "location",
  problem: { kind: "denied", canAskAgain: true },
};

async function setup() {
  const hook = await renderHook(() => {
    const form = useForm<RefuelingFormValues, unknown, RefuelingInput>({
      resolver,
      defaultValues: defaultFormValues("2026-11-30"),
    });
    const nearest = useNearestStationField(form, "e10", { current: undefined });
    return { form, errors: form.formState.errors, ...nearest };
  });
  // Station empty after a failed submit; the price field has an error of its own.
  await act(async () => void (await hook.result.current.form.handleSubmit(jest.fn())()));
  await act(async () => hook.result.current.form.setError("pricePerLiter", { message: "x" }));
  return hook;
}
const errors = (hook: Awaited<ReturnType<typeof setup>>) => hook.result.current.errors;
function answer(suggestion: StationSuggestion) {
  mockSuggest.mockResolvedValueOnce(suggestion);
}

describe("useNearestStationField", () => {
  it.each([noStation, denied])(
    "clears the station error at once and shows why for %p",
    async (outcome) => {
      const hook = await setup();
      expect(errors(hook).stationName).toBeDefined();
      let resolve: (s: StationSuggestion) => void = () => undefined;
      mockSuggest.mockReturnValueOnce(new Promise((r) => (resolve = r)));
      await act(async () => hook.result.current.field.onSuggest());
      expect(errors(hook).stationName).toBeUndefined();
      await act(async () => resolve(outcome));
      expect(errors(hook).stationName).toBeUndefined();
      expect(hook.result.current.field.hint).toEqual(suggestionHint(outcome, "e10"));
      expect(errors(hook).pricePerLiter).toBeDefined();
    },
  );

  it("enters the station and clears the errors of station and price on a hit", async () => {
    const hook = await setup();
    answer(found);
    await act(async () => hook.result.current.field.onSuggest());
    expect(hook.result.current.form.getValues("stationName")).toBe("Aral");
    expect(errors(hook).stationName).toBeUndefined();
    expect(errors(hook).pricePerLiter).toBeUndefined();
    expect(hook.result.current.field.hint?.text).toContain("Aral");
  });

  it("ignores a late result after cancel", async () => {
    const hook = await setup();
    let resolve: (s: StationSuggestion) => void = () => undefined;
    mockSuggest.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    await act(async () => hook.result.current.field.onSuggest());
    await act(async () => hook.result.current.cancel());
    await act(async () => resolve(found));
    expect(hook.result.current.form.getValues("stationName")).toBe("");
    expect(hook.result.current.field.hint).toBeUndefined();
  });

  it("ignores a late result after the user typed the station, which validates it again", async () => {
    const hook = await setup();
    let resolve: (s: StationSuggestion) => void = () => undefined;
    mockSuggest.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    await act(async () => hook.result.current.field.onSuggest());
    expect(errors(hook).stationName).toBeUndefined();
    // What the field does on typing after a submit: set the value and validate it.
    const { setValue } = hook.result.current.form;
    await act(async () => setValue("stationName", "A", { shouldValidate: true }));
    await act(async () => setValue("stationName", "", { shouldValidate: true }));
    await act(async () => resolve(found));
    expect(errors(hook).stationName).toBeDefined();
    expect(hook.result.current.form.getValues("stationName")).toBe("");
    expect(hook.result.current.field.hint).toBeUndefined();
  });

  it("sets the station error again when submitting after a search without result", async () => {
    const hook = await setup();
    answer(noStation);
    await act(async () => hook.result.current.field.onSuggest());
    await act(async () => void (await hook.result.current.form.handleSubmit(jest.fn())()));
    expect(errors(hook).stationName).toBeDefined();
  });
});

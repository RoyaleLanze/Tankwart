import { renderHook } from "@testing-library/react-native";
import type { Control } from "react-hook-form";

import type { RefuelingFormValues } from "../logic/formValues";
import type { RefuelingInput } from "../types";
import { useOdometerErrorReveal } from "./useOdometerErrorReveal";

type FormState = { errors: { odometerKm?: { message: string } }; submitCount: number };

let mockFormState: FormState;
jest.mock("react-hook-form", () => ({ useFormState: () => mockFormState }));

const control = {} as Control<RefuelingFormValues, unknown, RefuelingInput>;
const ERROR: FormState["errors"] = { odometerKm: { message: "required" } };

function setup(initial: { isFocused: boolean; errors: FormState["errors"] }) {
  mockFormState = { errors: initial.errors, submitCount: 0 };
  const stop = jest.fn();
  const revealTarget = jest.fn(() => stop);
  const hook = renderHook(
    ({ isFocused }: { isFocused: boolean }) =>
      useOdometerErrorReveal(control, isFocused, revealTarget, "odometer"),
    { initialProps: { isFocused: initial.isFocused } },
  );
  return { hook, revealTarget, stop };
}

describe("useOdometerErrorReveal", () => {
  it("reveals the block when the field is focused and has an error", async () => {
    const { hook, revealTarget } = setup({ isFocused: true, errors: ERROR });
    await hook;

    expect(revealTarget).toHaveBeenCalledWith("odometer");
  });

  it("does nothing for a focused field without an error", async () => {
    const { hook, revealTarget } = setup({ isFocused: true, errors: {} });
    await hook;

    expect(revealTarget).not.toHaveBeenCalled();
  });

  it("does nothing for an error in a field that is not focused", async () => {
    const { hook, revealTarget } = setup({ isFocused: false, errors: ERROR });
    await hook;

    expect(revealTarget).not.toHaveBeenCalled();
  });

  it("starts when the field gets the focus", async () => {
    const { hook, revealTarget } = setup({ isFocused: false, errors: ERROR });
    const { rerender } = await hook;

    await rerender({ isFocused: true });

    expect(revealTarget).toHaveBeenCalledTimes(1);
  });

  it("stops when the focus moves to another field", async () => {
    const { hook, stop } = setup({ isFocused: true, errors: ERROR });
    const { rerender } = await hook;

    await rerender({ isFocused: false });

    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("stops when the error is fixed", async () => {
    const { hook, stop } = setup({ isFocused: true, errors: ERROR });
    const { rerender } = await hook;

    mockFormState = { errors: {}, submitCount: 0 };
    await rerender({ isFocused: true });

    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("reveals again after another save attempt", async () => {
    const { hook, revealTarget, stop } = setup({ isFocused: true, errors: ERROR });
    const { rerender } = await hook;

    mockFormState = { errors: ERROR, submitCount: 1 };
    await rerender({ isFocused: true });

    expect(stop).toHaveBeenCalledTimes(1);
    expect(revealTarget).toHaveBeenCalledTimes(2);
  });
});
